import os
import time
from typing import List

from django.core.management.base import BaseCommand, CommandError
from django.db.models import Q
from django.utils import timezone
from google import genai
from google.genai import types
from pydantic import BaseModel, Field

from catalog.models import Materia  # ajuste o import para o nome do seu app


class ResumoIAOutput(BaseModel):
    resumo_claro: str = Field(
        description=(
            "Explicação clara e direta em português (2 parágrafos curtos, de aluno para aluno) "
            "traduzindo a ementa oficial do SIGAA para o que realmente se aprende e aplica na matéria."
        )
    )
    topicos_chave: List[str] = Field(
        description="Lista de 4 a 7 tópicos principais da ementa (termos curtos, máx. 35 caracteres cada).",
        min_length=3,
        max_length=7,
    )
    o_que_esperar: str = Field(
        description=(
            "Perfil da disciplina baseado na ementa e carga horária (ex: foco teórico/matemático, "
            "laboratório prático, leitura e seminários, projetos de programação)."
        )
    )
    dicas_preparo: str = Field(
        description=(
            "Conselhos práticos de como se preparar e ir bem na disciplina (conteúdos de base para revisar "
            "antes e hábitos de estudo recomendados), sem inventar regras de avaliação ou número de provas."
        )
    )


SYSTEM_INSTRUCTION = """
Você é um monitor acadêmico experiente da Universidade de Brasília (UnB) ajudando estudantes a entenderem
as disciplinas antes da matrícula.

Regras obrigatórias:
1. Baseie-se exclusivamente no nome da disciplina, departamento, créditos/carga horária, pré-requisitos e ementa oficial fornecidos.
2. Nunca invente critérios de avaliação específicos (ex: "são 3 provas e 1 seminário" ou "não cobra presença"), pois isso varia por professor.
3. Escreva em português do Brasil claro, direto, acolhedor e sem enrolação.
4. No campo `topicos_chave`, extraia apenas conceitos técnicos centrais da ementa em etiquetas curtas.
""".strip()


class Command(BaseCommand):
    help = "Enriquece as ementas das matérias do catálogo usando Gemini com saída estruturada."

    def add_arguments(self, parser):
        parser.add_argument(
            "--limite",
            type=int,
            default=20,
            help="Quantidade máxima de matérias a processar nesta execução (padrão: 20).",
        )
        parser.add_argument(
            "--depto",
            type=str,
            default="",
            help="Filtrar por código de departamento (ex: CIC, MAT, IFD).",
        )
        parser.add_argument(
            "--codigo",
            type=str,
            default="",
            help="Processar uma matéria específica pelo código (ex: CIC0004).",
        )
        parser.add_argument(
            "--force",
            action="store_true",
            help="Regera o resumo mesmo para matérias que já possuem resumo_ia preenchido.",
        )
        parser.add_argument(
            "--delay",
            type=float,
            default=0.5,
            help="Intervalo em segundos entre requisições para evitar rate limit (padrão: 0.5s).",
        )

    def handle(self, *args, **options):
        api_key = os.environ.get("GEMINI_API_KEY")
        if not api_key:
            raise CommandError("Variável de ambiente GEMINI_API_KEY não configurada.")
        modelo = os.environ.get("GEMINI_MODEL")
        if not modelo:
            raise CommandError(
                "Variável de ambiente GEMINI_MODEL não configurada. "
                "Escolha um modelo disponível na documentação oficial do Gemini."
            )

        client = genai.Client(api_key=api_key)

        qs = (
            Materia.objects.select_related("departamento", "departamento__campus")
            .exclude(Q(ementa__isnull=True) | Q(ementa__exact=""))
            .order_by("codigo_materia")
        )

        if options["codigo"]:
            qs = qs.filter(codigo_materia__iexact=options["codigo"].strip())
        else:
            if options["depto"]:
                qs = qs.filter(departamento__codigo__iexact=options["depto"].strip())
            if not options["force"]:
                qs = qs.filter(resumo_ia__isnull=True)

        materias = list(qs[: options["limite"]])
        total = len(materias)

        if total == 0:
            self.stdout.write(self.style.WARNING("Nenhuma matéria pendente encontrada para enriquecer."))
            return

        self.stdout.write(self.style.NOTICE(f"Iniciando enriquecimento de {total} matéria(s)..."))

        sucesso = 0
        falhas = 0

        for idx, materia in enumerate(materias, start=1):
            prompt = self._montar_prompt(materia)
            try:
                response = client.models.generate_content(
                    model=modelo,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=SYSTEM_INSTRUCTION,
                        response_mime_type="application/json",
                        response_schema=ResumoIAOutput,
                        temperature=0.3,
                    ),
                )

                dados_estruturados = ResumoIAOutput.model_validate_json(response.text)
                materia.resumo_ia = dados_estruturados.model_dump()
                materia.resumo_ia_atualizado_em = timezone.now()
                materia.save(update_fields=["resumo_ia", "resumo_ia_atualizado_em"])

                sucesso += 1
                self.stdout.write(
                    self.style.SUCCESS(
                        f"[{idx}/{total}] {materia.codigo_materia} - {materia.nome} OK"
                    )
                )
            except Exception as exc:
                falhas += 1
                self.stderr.write(
                    self.style.ERROR(
                        f"[{idx}/{total}] Erro em {materia.codigo_materia}: {exc}"
                    )
                )

            if idx < total and options["delay"] > 0:
                time.sleep(options["delay"])

        self.stdout.write(
            self.style.SUCCESS(f"Concluído! Sucesso: {sucesso} | Falhas: {falhas}")
        )

    def _montar_prompt(self, materia: Materia) -> str:
        depto = f"{materia.departamento.codigo} - {materia.departamento.nome}"
        campus = materia.departamento.campus.sigla if materia.departamento.campus else "UnB"
        pre_req = materia.pre_requisito if materia.pre_requisito else "Nenhum informado"

        return (
            f"Disciplina: [{materia.codigo_materia}] {materia.nome}\n"
            f"Departamento / Campus: {depto} ({campus})\n"
            f"Créditos / Carga Horária: {materia.creditos} créditos ({materia.carga_horaria}h)\n"
            f"Pré-requisitos registrados: {pre_req}\n"
            f"Ementa oficial (SIGAA):\n{materia.ementa.strip()}"
        )