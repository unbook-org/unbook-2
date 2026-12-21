from collections import defaultdict
from django.core.management.base import BaseCommand
from django.db import connection, transaction

from catalog.models import Materia, Turma

GRADUACAO = "GRADUAÇÃO"


def _normalizar_codigo(codigo: str | None) -> str:
    return (codigo or "").strip().upper()


def _normalizar_nivel(nivel: str | None) -> str:
    return (nivel or "").strip() or GRADUACAO


def _db_id(val) -> str:
    if connection.vendor == "sqlite" and hasattr(val, "hex"):
        return val.hex
    return str(val)


class Command(BaseCommand):
    help = (
        "Corrige turmas vinculadas a matérias duplicadas com nível errado "
        "(ex.: LATO SENSU -> GRADUAÇÃO), preenche nivel_de_ensino vazio e "
        "mescla duplicatas do mesmo (codigo_materia, nivel_de_ensino)."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--apply",
            action="store_true",
            help="Aplica as alterações no banco. Sem esta flag, roda em modo dry-run.",
        )

    def handle(self, *args, **options):
        apply_changes = bool(options.get("apply"))
        tabelas = set(connection.introspection.table_names())

        stats = {
            "grupos_duplicados_mesmo_nivel": 0,
            "materias_mescladas": 0,
            "niveis_vazios_preenchidos": 0,
            "materias_nao_grad_corrigidas": 0,
            "turmas_movidas": 0,
            "turmas_mescladas_colisao": 0,
            "avaliacoes_reapontadas": 0,
        }

        with transaction.atomic():
            self._fase_a_mesclar_duplicatas_mesmo_nivel(tabelas, stats)
            self._fase_b_preencher_niveis_vazios(stats)
            self._fase_c_mover_turmas_para_graduacao(tabelas, stats)

            if not apply_changes:
                transaction.set_rollback(True)

        modo = "APLICADO" if apply_changes else "DRY-RUN (rollback)"
        self.stdout.write(self.style.SUCCESS(f"\n=== Resumo fix_turmas_materia_nivel [{modo}] ==="))
        self.stdout.write(
            f"  Grupos duplicados (mesmo código + nível): {stats['grupos_duplicados_mesmo_nivel']}"
        )
        self.stdout.write(f"  Matérias mescladas/removidas:             {stats['materias_mescladas']}")
        self.stdout.write(
            f"  Níveis vazios preenchidos -> GRADUAÇÃO:   {stats['niveis_vazios_preenchidos']}"
        )
        self.stdout.write(
            f"  Matérias não-graduação corrigidas:        {stats['materias_nao_grad_corrigidas']}"
        )
        self.stdout.write(f"  Turmas movidas:                           {stats['turmas_movidas']}")
        self.stdout.write(
            f"  Turmas mescladas (colisão semestre/cód):  {stats['turmas_mescladas_colisao']}"
        )
        self.stdout.write(f"  Avaliações reapontadas:                   {stats['avaliacoes_reapontadas']}")
        if not apply_changes:
            self.stdout.write(
                self.style.WARNING(
                    "Nenhuma alteração foi persistida. Execute novamente com --apply para aplicar."
                )
            )

    def _contar_turmas_por_materia(self) -> dict:
        contagens = defaultdict(int)
        for materia_id in Turma.objects.values_list("materia_id", flat=True):
            contagens[materia_id] += 1
        return contagens

    def _fase_a_mesclar_duplicatas_mesmo_nivel(self, tabelas: set[str], stats: dict) -> None:
        contagens = self._contar_turmas_por_materia()
        grupos = defaultdict(list)

        for materia in Materia.objects.all():
            chave = (_normalizar_codigo(materia.codigo_materia), _normalizar_nivel(materia.nivel_de_ensino))
            grupos[chave].append(materia)

        for (codigo, nivel), lista in sorted(grupos.items()):
            if len(lista) <= 1:
                continue
            stats["grupos_duplicados_mesmo_nivel"] += 1
            lista.sort(
                key=lambda m: (
                    0 if (m.nivel_de_ensino or "").strip() == GRADUACAO else 1,
                    -contagens.get(m.id, 0),
                    0 if (m.ementa or "").strip() else 1,
                    str(m.id),
                )
            )
            canonica = lista[0]
            for descartada in lista[1:]:
                self.stdout.write(
                    f"[Fase A] Mesclando {codigo} ({nivel}): {descartada.id} -> {canonica.id}"
                )
                self._mover_ou_mesclar_turmas(descartada, canonica, tabelas, stats)
                self._reapontar_fks_materia(descartada, canonica, tabelas, stats)
                with connection.cursor() as cursor:
                    if "requisitos_materia" in tabelas:
                        cursor.execute(
                            "DELETE FROM requisitos_materia WHERE materia_id = %s OR materia_requisito_id = %s",
                            [_db_id(descartada.id), _db_id(descartada.id)],
                        )
                    cursor.execute("DELETE FROM materias WHERE id = %s", [_db_id(descartada.id)])
                stats["materias_mescladas"] += 1

    def _fase_b_preencher_niveis_vazios(self, stats: dict) -> None:
        vazias = [
            m.id
            for m in Materia.objects.all().only("id", "nivel_de_ensino")
            if not (m.nivel_de_ensino or "").strip()
        ]
        if vazias:
            stats["niveis_vazios_preenchidos"] = Materia.objects.filter(id__in=vazias).update(
                nivel_de_ensino=GRADUACAO
            )

    def _fase_c_mover_turmas_para_graduacao(self, tabelas: set[str], stats: dict) -> None:
        grad_por_codigo: dict[str, Materia] = {}
        for m in Materia.objects.filter(nivel_de_ensino=GRADUACAO):
            cod = _normalizar_codigo(m.codigo_materia)
            grad_por_codigo.setdefault(cod, m)

        candidatas = (
            Materia.objects.exclude(nivel_de_ensino=GRADUACAO)
            .filter(turmas__isnull=False)
            .distinct()
            .order_by("codigo_materia")
        )
        for origem in candidatas:
            cod = _normalizar_codigo(origem.codigo_materia)
            destino = grad_por_codigo.get(cod)
            if not destino:
                continue
            self.stdout.write(
                f"[Fase C] {cod}: '{origem.nivel_de_ensino}' ({origem.nome}) -> 'GRADUAÇÃO' ({destino.nome})"
            )
            self._mover_ou_mesclar_turmas(origem, destino, tabelas, stats)
            stats["materias_nao_grad_corrigidas"] += 1

    def _mover_ou_mesclar_turmas(
        self, origem: Materia, destino: Materia, tabelas: set[str], stats: dict
    ) -> None:
        turmas_origem = list(origem.turmas.prefetch_related("professores").all())
        for turma in turmas_origem:
            turma_dest = Turma.objects.filter(
                materia=destino,
                semestre=turma.semestre,
                codigo_turma=turma.codigo_turma,
            ).first()

            if turma_dest is None:
                turma.materia = destino
                turma.save(update_fields=["materia"])
                stats["turmas_movidas"] += 1
                self._reapontar_avaliacoes_da_turma(turma.id, turma.id, destino.id, tabelas, stats)
            else:
                profs_origem = list(turma.professores.all())
                if profs_origem:
                    turma_dest.professores.add(*profs_origem)
                if turma_dest.professor_id is None and turma.professor_id is not None:
                    turma_dest.professor_id = turma.professor_id
                    turma_dest.save(update_fields=["professor"])

                self._reapontar_avaliacoes_da_turma(
                    turma.id, turma_dest.id, destino.id, tabelas, stats
                )
                self._reapontar_itens_grade_da_turma(turma.id, turma_dest.id, tabelas)
                self._reapontar_horarios_da_turma(turma.id, turma_dest.id, tabelas)
                with connection.cursor() as cursor:
                    if "turmas_professores" in tabelas:
                        cursor.execute(
                            "DELETE FROM turmas_professores WHERE turma_id = %s",
                            [_db_id(turma.id)],
                        )
                    cursor.execute("DELETE FROM turmas WHERE id = %s", [_db_id(turma.id)])
                stats["turmas_mescladas_colisao"] += 1

    def _reapontar_fks_materia(
        self, origem: Materia, destino: Materia, tabelas: set[str], stats: dict
    ) -> None:
        orig_id = _db_id(origem.id)
        dest_id = _db_id(destino.id)
        with connection.cursor() as cursor:
            if "avaliacoes" in tabelas:
                cursor.execute(
                    """
                    DELETE FROM avaliacoes
                    WHERE materia_id = %s
                      AND EXISTS (
                        SELECT 1 FROM avaliacoes AS b
                        WHERE b.materia_id = %s
                          AND b.hash_anonimo = avaliacoes.hash_anonimo
                          AND ((b.professor_id = avaliacoes.professor_id) OR (b.professor_id IS NULL AND avaliacoes.professor_id IS NULL))
                      )
                    """,
                    [orig_id, dest_id],
                )
                cursor.execute(
                    "UPDATE avaliacoes SET materia_id = %s WHERE materia_id = %s",
                    [dest_id, orig_id],
                )
                stats["avaliacoes_reapontadas"] += cursor.rowcount

            if "listas_materias_aluno" in tabelas:
                cursor.execute(
                    """
                    DELETE FROM listas_materias_aluno
                    WHERE materia_id = %s
                      AND EXISTS (
                        SELECT 1 FROM listas_materias_aluno AS d
                        WHERE d.materia_id = %s
                          AND d.perfil_estudante_id = listas_materias_aluno.perfil_estudante_id
                      )
                    """,
                    [orig_id, dest_id],
                )
                cursor.execute(
                    "UPDATE listas_materias_aluno SET materia_id = %s WHERE materia_id = %s",
                    [dest_id, orig_id],
                )

            if "matrizes_curriculares" in tabelas:
                cursor.execute(
                    """
                    DELETE FROM matrizes_curriculares
                    WHERE materia_id = %s
                      AND EXISTS (
                        SELECT 1 FROM matrizes_curriculares AS d
                        WHERE d.materia_id = %s
                          AND d.curso_id = matrizes_curriculares.curso_id
                      )
                    """,
                    [orig_id, dest_id],
                )
                cursor.execute(
                    "UPDATE matrizes_curriculares SET materia_id = %s WHERE materia_id = %s",
                    [dest_id, orig_id],
                )

    def _reapontar_avaliacoes_da_turma(
        self, turma_origem_id, turma_dest_id, materia_dest_id, tabelas: set[str], stats: dict
    ) -> None:
        if "avaliacoes" not in tabelas:
            return
        t_orig = _db_id(turma_origem_id)
        t_dest = _db_id(turma_dest_id)
        m_dest = _db_id(materia_dest_id)
        with connection.cursor() as cursor:
            if turma_origem_id != turma_dest_id:
                cursor.execute(
                    """
                    DELETE FROM avaliacoes
                    WHERE turma_id = %s
                      AND EXISTS (
                        SELECT 1 FROM avaliacoes AS b
                        WHERE b.materia_id = %s
                          AND b.id <> avaliacoes.id
                          AND b.hash_anonimo = avaliacoes.hash_anonimo
                          AND ((b.professor_id = avaliacoes.professor_id) OR (b.professor_id IS NULL AND avaliacoes.professor_id IS NULL))
                      )
                    """,
                    [t_orig, m_dest],
                )
                cursor.execute(
                    "UPDATE avaliacoes SET turma_id = %s, materia_id = %s WHERE turma_id = %s",
                    [t_dest, m_dest, t_orig],
                )
            else:
                cursor.execute(
                    """
                    DELETE FROM avaliacoes
                    WHERE turma_id = %s
                      AND materia_id <> %s
                      AND EXISTS (
                        SELECT 1 FROM avaliacoes AS b
                        WHERE b.materia_id = %s
                          AND b.id <> avaliacoes.id
                          AND b.hash_anonimo = avaliacoes.hash_anonimo
                          AND ((b.professor_id = avaliacoes.professor_id) OR (b.professor_id IS NULL AND avaliacoes.professor_id IS NULL))
                      )
                    """,
                    [t_orig, m_dest, m_dest],
                )
                cursor.execute(
                    "UPDATE avaliacoes SET materia_id = %s WHERE turma_id = %s AND materia_id <> %s",
                    [m_dest, t_orig, m_dest],
                )
            stats["avaliacoes_reapontadas"] += cursor.rowcount

    def _reapontar_itens_grade_da_turma(
        self, turma_origem_id, turma_dest_id, tabelas: set[str]
    ) -> None:
        if "itens_grade" not in tabelas:
            return
        t_orig = _db_id(turma_origem_id)
        t_dest = _db_id(turma_dest_id)
        with connection.cursor() as cursor:
            cursor.execute(
                """
                DELETE FROM itens_grade
                WHERE turma_id = %s
                  AND EXISTS (
                    SELECT 1 FROM itens_grade AS d
                    WHERE d.turma_id = %s
                      AND d.rascunho_grade_id = itens_grade.rascunho_grade_id
                  )
                """,
                [t_orig, t_dest],
            )
            cursor.execute(
                "UPDATE itens_grade SET turma_id = %s WHERE turma_id = %s",
                [t_dest, t_orig],
            )

    def _reapontar_horarios_da_turma(
        self, turma_origem_id, turma_dest_id, tabelas: set[str]
    ) -> None:
        if "horarios_turma" not in tabelas:
            return
        with connection.cursor() as cursor:
            cursor.execute(
                "DELETE FROM horarios_turma WHERE turma_id = %s",
                [_db_id(turma_origem_id)],
            )
