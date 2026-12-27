import uuid

import django.db.models.deletion
import django.utils.timezone
from django.db import migrations, models
from django.db.models import F, Q


def _id():
    return (
        "id",
        models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False),
    )


def _catalogo(modelo, on_delete):
    return models.ForeignKey(
        blank=True, null=True, on_delete=on_delete, to=f"catalog.{modelo}"
    )


def _um_alvo():
    return Q(materia__isnull=False, professor__isnull=True) | Q(
        materia__isnull=True, professor__isnull=False
    )


class Migration(migrations.Migration):
    initial = True

    dependencies = [("catalog", "0007_materia_unique_codigo_nivel")]

    operations = [
        migrations.CreateModel(
            name="Fonte",
            fields=[
                ("id", models.UUIDField(editable=False, primary_key=True, serialize=False)),
                ("plataforma", models.CharField(max_length=20)),
                ("identificador", models.CharField(max_length=200)),
                ("metodo", models.CharField(max_length=30)),
                ("autorizado_por", models.CharField(blank=True, max_length=150, null=True)),
                ("autorizado_em", models.DateField(blank=True, null=True)),
                ("autorizacao_referencia", models.CharField(blank=True, max_length=200, null=True)),
                ("retencao_texto_dias", models.PositiveIntegerField(blank=True, null=True)),
                ("retencao_derivados_dias", models.PositiveIntegerField(blank=True, null=True)),
                (
                    "chave_impressao",
                    models.CharField(blank=True, editable=False, max_length=16, null=True),
                ),
                ("ativa", models.BooleanField(default=False)),
                ("criada_em", models.DateTimeField(default=django.utils.timezone.now)),
                ("expurgada_em", models.DateTimeField(blank=True, null=True)),
            ],
            options={"db_table": "coleta_fontes"},
        ),
        migrations.CreateModel(
            name="Execucao",
            fields=[
                _id(),
                ("inicio", models.DateTimeField(default=django.utils.timezone.now)),
                ("batimento_em", models.DateTimeField(blank=True, null=True)),
                ("fim", models.DateTimeField(blank=True, null=True)),
                ("status", models.CharField(default="em_andamento", max_length=15)),
                ("contagens", models.JSONField(default=dict)),
                ("cursor", models.JSONField(blank=True, null=True)),
                ("erro_codigo", models.CharField(blank=True, max_length=60, null=True)),
                (
                    "fonte",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="execucoes",
                        to="coleta.fonte",
                    ),
                ),
            ],
            options={"db_table": "coleta_execucoes"},
        ),
        migrations.CreateModel(
            name="Mensagem",
            fields=[
                _id(),
                ("id_externo_hash", models.CharField(max_length=64)),
                ("autor_hash", models.CharField(blank=True, max_length=64, null=True)),
                ("texto_limpo", models.TextField(blank=True, null=True)),
                ("conteudo_hash", models.CharField(max_length=64)),
                ("metadados", models.JSONField(default=dict)),
                ("publicado_em", models.DateTimeField(blank=True, null=True)),
                ("precisao_data", models.CharField(default="desconhecida", max_length=12)),
                ("requer_atencao", models.BooleanField(default=False)),
                ("coletado_em", models.DateTimeField(default=django.utils.timezone.now)),
                ("texto_expira_em", models.DateTimeField()),
                ("derivados_expiram_em", models.DateTimeField()),
                (
                    "execucao",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        to="coleta.execucao",
                    ),
                ),
                (
                    "fonte",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="mensagens",
                        to="coleta.fonte",
                    ),
                ),
                (
                    "pai",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        to="coleta.mensagem",
                    ),
                ),
            ],
            options={"db_table": "coleta_mensagens"},
        ),
        migrations.CreateModel(
            name="Supressao",
            fields=[
                _id(),
                ("id_externo_hash", models.CharField(max_length=64)),
                ("motivo", models.CharField(max_length=20)),
                ("criada_em", models.DateTimeField(default=django.utils.timezone.now)),
                (
                    "fonte",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="supressoes",
                        to="coleta.fonte",
                    ),
                ),
            ],
            options={"db_table": "coleta_supressoes"},
        ),
        migrations.CreateModel(
            name="Opiniao",
            fields=[
                _id(),
                ("ordem", models.PositiveSmallIntegerField(default=0)),
                ("origem", models.CharField(max_length=12)),
                ("materia_mencionada", models.CharField(blank=True, max_length=200, null=True)),
                ("professor_mencionado", models.CharField(blank=True, max_length=200, null=True)),
                ("semestre", models.CharField(blank=True, max_length=10, null=True)),
                ("relato_em_primeira_mao", models.BooleanField(blank=True, null=True)),
                ("contem_acusacao_grave", models.BooleanField(default=False)),
                (
                    "confianca",
                    models.DecimalField(blank=True, decimal_places=3, max_digits=4, null=True),
                ),
                ("status_vinculo", models.CharField(default="pendente", max_length=12)),
                ("metodo_vinculo", models.CharField(blank=True, max_length=20, null=True)),
                ("status_moderacao", models.CharField(default="em_revisao", max_length=12)),
                ("modelo", models.CharField(blank=True, max_length=100, null=True)),
                ("versao_prompt", models.CharField(blank=True, max_length=50, null=True)),
                ("criada_em", models.DateTimeField(default=django.utils.timezone.now)),
                ("moderada_em", models.DateTimeField(blank=True, null=True)),
                (
                    "mensagem",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="opinioes",
                        to="coleta.mensagem",
                    ),
                ),
                ("materia", _catalogo("materia", django.db.models.deletion.PROTECT)),
                ("professor", _catalogo("professor", django.db.models.deletion.PROTECT)),
                ("turma", _catalogo("turma", django.db.models.deletion.SET_NULL)),
            ],
            options={"db_table": "opinioes_extraidas"},
        ),
        migrations.CreateModel(
            name="Candidato",
            fields=[
                _id(),
                ("pontuacao", models.DecimalField(decimal_places=4, max_digits=5)),
                ("metodo", models.CharField(max_length=20)),
                (
                    "opiniao",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="candidatos",
                        to="coleta.opiniao",
                    ),
                ),
                ("materia", _catalogo("materia", django.db.models.deletion.CASCADE)),
                ("professor", _catalogo("professor", django.db.models.deletion.CASCADE)),
            ],
            options={"db_table": "opinioes_candidatos"},
        ),
        migrations.CreateModel(
            name="Apelido",
            fields=[
                _id(),
                ("apelido_normalizado", models.CharField(max_length=100)),
                ("origem", models.CharField(max_length=20)),
                ("materia", _catalogo("materia", django.db.models.deletion.CASCADE)),
                ("professor", _catalogo("professor", django.db.models.deletion.CASCADE)),
            ],
            options={"db_table": "catalogo_apelidos"},
        ),
        migrations.AddConstraint(
            model_name="fonte",
            constraint=models.UniqueConstraint(
                fields=("plataforma", "identificador"), name="fonte_plataforma_identificador"
            ),
        ),
        migrations.AddConstraint(
            model_name="fonte",
            constraint=models.CheckConstraint(
                condition=Q(ativa=False)
                | Q(
                    autorizado_por__isnull=False,
                    autorizado_em__isnull=False,
                    autorizacao_referencia__isnull=False,
                    retencao_texto_dias__isnull=False,
                    retencao_derivados_dias__isnull=False,
                ),
                name="fonte_ativa_exige_cadastro",
            ),
        ),
        migrations.AddConstraint(
            model_name="fonte",
            constraint=models.CheckConstraint(
                condition=Q(retencao_derivados_dias__gte=F("retencao_texto_dias")),
                name="retencao_coerente",
            ),
        ),
        migrations.AddConstraint(
            model_name="execucao",
            constraint=models.UniqueConstraint(
                condition=Q(status="em_andamento"),
                fields=("fonte",),
                name="uma_execucao_por_fonte",
            ),
        ),
        migrations.AddIndex(
            model_name="mensagem",
            index=models.Index(fields=["fonte", "conteudo_hash"], name="mensagem_conteudo_idx"),
        ),
        migrations.AddIndex(
            model_name="mensagem",
            index=models.Index(fields=["fonte", "autor_hash"], name="mensagem_autor_idx"),
        ),
        migrations.AddIndex(
            model_name="mensagem",
            index=models.Index(fields=["texto_expira_em"], name="mensagem_texto_expira_idx"),
        ),
        migrations.AddIndex(
            model_name="mensagem",
            index=models.Index(fields=["derivados_expiram_em"], name="mensagem_derivados_idx"),
        ),
        migrations.AddConstraint(
            model_name="mensagem",
            constraint=models.UniqueConstraint(
                fields=("fonte", "id_externo_hash"), name="mensagem_unica_por_fonte"
            ),
        ),
        migrations.AddConstraint(
            model_name="supressao",
            constraint=models.UniqueConstraint(
                fields=("fonte", "id_externo_hash"), name="supressao_unica_por_fonte"
            ),
        ),
        migrations.AddIndex(
            model_name="opiniao",
            index=models.Index(
                fields=["materia", "professor", "status_moderacao"], name="opiniao_par_idx"
            ),
        ),
        migrations.AddConstraint(
            model_name="opiniao",
            constraint=models.UniqueConstraint(
                fields=("mensagem", "ordem"), name="opiniao_ordem_unica"
            ),
        ),
        migrations.AddConstraint(
            model_name="opiniao",
            constraint=models.CheckConstraint(
                condition=~Q(status_moderacao="aprovada")
                | (
                    Q(status_vinculo="resolvido")
                    & (Q(materia__isnull=False) | Q(professor__isnull=False))
                ),
                name="aprovada_exige_vinculo",
            ),
        ),
        migrations.AddConstraint(
            model_name="opiniao",
            constraint=models.CheckConstraint(
                condition=~Q(status_moderacao="aprovada", contem_acusacao_grave=True),
                name="grave_nunca_aprovada",
            ),
        ),
        migrations.AddConstraint(
            model_name="opiniao",
            constraint=models.CheckConstraint(
                condition=~Q(origem="llm")
                | Q(modelo__isnull=False, versao_prompt__isnull=False),
                name="llm_exige_versao",
            ),
        ),
        migrations.AddConstraint(
            model_name="candidato",
            constraint=models.CheckConstraint(condition=_um_alvo(), name="candidato_um_alvo"),
        ),
        migrations.AddConstraint(
            model_name="candidato",
            constraint=models.UniqueConstraint(
                condition=Q(materia__isnull=False),
                fields=("opiniao", "materia"),
                name="candidato_materia_unico",
            ),
        ),
        migrations.AddConstraint(
            model_name="candidato",
            constraint=models.UniqueConstraint(
                condition=Q(professor__isnull=False),
                fields=("opiniao", "professor"),
                name="candidato_professor_unico",
            ),
        ),
        migrations.AddConstraint(
            model_name="apelido",
            constraint=models.CheckConstraint(condition=_um_alvo(), name="apelido_um_alvo"),
        ),
        migrations.AddConstraint(
            model_name="apelido",
            constraint=models.UniqueConstraint(
                condition=Q(materia__isnull=False),
                fields=("apelido_normalizado", "materia"),
                name="apelido_materia_unico",
            ),
        ),
        migrations.AddConstraint(
            model_name="apelido",
            constraint=models.UniqueConstraint(
                condition=Q(professor__isnull=False),
                fields=("apelido_normalizado", "professor"),
                name="apelido_professor_unico",
            ),
        ),
    ]
