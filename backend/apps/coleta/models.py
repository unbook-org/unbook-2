"""Opiniões coletadas fora da plataforma. Nenhuma coluna identifica quem escreveu.

`__str__` mostra só ID e status: o Django Admin grava essa representação no histórico.
"""

import uuid

from django.db import models
from django.db.models import F, Q
from django.utils import timezone

# Igual a data-pipeline/src/contratos/mensagens.py; o teste de paridade compara.
NAMESPACE_COLETA = uuid.uuid5(uuid.NAMESPACE_URL, "unbook:coleta")


class _Base(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    class Meta:
        abstract = True

    def __str__(self):
        return f"{type(self).__name__} {self.pk}"


def _um_alvo() -> Q:
    """Exatamente um entre matéria e professor."""
    return Q(materia__isnull=False, professor__isnull=True) | Q(
        materia__isnull=True, professor__isnull=False
    )


class Fonte(models.Model):
    id = models.UUIDField(primary_key=True, editable=False)
    plataforma = models.CharField(max_length=20)
    identificador = models.CharField(max_length=200)
    metodo = models.CharField(max_length=30)
    autorizado_por = models.CharField(max_length=150, blank=True, null=True)
    autorizado_em = models.DateField(blank=True, null=True)
    autorizacao_referencia = models.CharField(max_length=200, blank=True, null=True)
    retencao_texto_dias = models.PositiveIntegerField(blank=True, null=True)
    retencao_derivados_dias = models.PositiveIntegerField(blank=True, null=True)
    chave_impressao = models.CharField(max_length=16, blank=True, null=True, editable=False)
    ativa = models.BooleanField(default=False)
    criada_em = models.DateTimeField(default=timezone.now)
    expurgada_em = models.DateTimeField(blank=True, null=True)

    class Meta:
        db_table = "coleta_fontes"
        constraints = [
            models.UniqueConstraint(
                fields=["plataforma", "identificador"], name="fonte_plataforma_identificador"
            ),
            models.CheckConstraint(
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
            models.CheckConstraint(
                condition=Q(retencao_derivados_dias__gte=F("retencao_texto_dias")),
                name="retencao_coerente",
            ),
        ]

    def save(self, *args, **kwargs):
        if not self.id:
            self.id = uuid.uuid5(NAMESPACE_COLETA, f"{self.plataforma}:{self.identificador}")
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Fonte {self.plataforma}:{self.identificador}"


class Execucao(_Base):
    fonte = models.ForeignKey(Fonte, on_delete=models.CASCADE, related_name="execucoes")
    inicio = models.DateTimeField(default=timezone.now)
    batimento_em = models.DateTimeField(blank=True, null=True)
    fim = models.DateTimeField(blank=True, null=True)
    status = models.CharField(max_length=15, default="em_andamento")
    contagens = models.JSONField(default=dict)
    cursor = models.JSONField(blank=True, null=True)
    erro_codigo = models.CharField(max_length=60, blank=True, null=True)

    class Meta:
        db_table = "coleta_execucoes"
        constraints = [
            models.UniqueConstraint(
                fields=["fonte"],
                condition=Q(status="em_andamento"),
                name="uma_execucao_por_fonte",
            )
        ]


class Mensagem(_Base):
    fonte = models.ForeignKey(Fonte, on_delete=models.CASCADE, related_name="mensagens")
    execucao = models.ForeignKey(Execucao, on_delete=models.SET_NULL, blank=True, null=True)
    pai = models.ForeignKey("self", on_delete=models.SET_NULL, blank=True, null=True)
    id_externo_hash = models.CharField(max_length=64)
    autor_hash = models.CharField(max_length=64, blank=True, null=True)
    texto_limpo = models.TextField(blank=True, null=True)
    conteudo_hash = models.CharField(max_length=64)
    metadados = models.JSONField(default=dict)
    publicado_em = models.DateTimeField(blank=True, null=True)
    precisao_data = models.CharField(max_length=12, default="desconhecida")
    requer_atencao = models.BooleanField(default=False)
    coletado_em = models.DateTimeField(default=timezone.now)
    texto_expira_em = models.DateTimeField()
    derivados_expiram_em = models.DateTimeField()

    class Meta:
        db_table = "coleta_mensagens"
        constraints = [
            models.UniqueConstraint(
                fields=["fonte", "id_externo_hash"], name="mensagem_unica_por_fonte"
            )
        ]
        indexes = [
            models.Index(fields=["fonte", "conteudo_hash"], name="mensagem_conteudo_idx"),
            models.Index(fields=["fonte", "autor_hash"], name="mensagem_autor_idx"),
            models.Index(fields=["texto_expira_em"], name="mensagem_texto_expira_idx"),
            models.Index(fields=["derivados_expiram_em"], name="mensagem_derivados_idx"),
        ]


class Supressao(_Base):
    fonte = models.ForeignKey(Fonte, on_delete=models.CASCADE, related_name="supressoes")
    id_externo_hash = models.CharField(max_length=64)
    motivo = models.CharField(max_length=20)
    criada_em = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = "coleta_supressoes"
        constraints = [
            models.UniqueConstraint(
                fields=["fonte", "id_externo_hash"], name="supressao_unica_por_fonte"
            )
        ]


class Opiniao(_Base):
    mensagem = models.ForeignKey(Mensagem, on_delete=models.CASCADE, related_name="opinioes")
    ordem = models.PositiveSmallIntegerField(default=0)
    origem = models.CharField(max_length=12)
    materia_mencionada = models.CharField(max_length=200, blank=True, null=True)
    professor_mencionado = models.CharField(max_length=200, blank=True, null=True)
    materia = models.ForeignKey("catalog.Materia", on_delete=models.PROTECT, blank=True, null=True)
    professor = models.ForeignKey(
        "catalog.Professor", on_delete=models.PROTECT, blank=True, null=True
    )
    turma = models.ForeignKey("catalog.Turma", on_delete=models.SET_NULL, blank=True, null=True)
    semestre = models.CharField(max_length=10, blank=True, null=True)
    relato_em_primeira_mao = models.BooleanField(blank=True, null=True)
    contem_acusacao_grave = models.BooleanField(default=False)
    confianca = models.DecimalField(max_digits=4, decimal_places=3, blank=True, null=True)
    status_vinculo = models.CharField(max_length=12, default="pendente")
    metodo_vinculo = models.CharField(max_length=20, blank=True, null=True)
    status_moderacao = models.CharField(max_length=12, default="em_revisao")
    modelo = models.CharField(max_length=100, blank=True, null=True)
    versao_prompt = models.CharField(max_length=50, blank=True, null=True)
    criada_em = models.DateTimeField(default=timezone.now)
    moderada_em = models.DateTimeField(blank=True, null=True)

    class Meta:
        db_table = "opinioes_extraidas"
        constraints = [
            models.UniqueConstraint(fields=["mensagem", "ordem"], name="opiniao_ordem_unica"),
            models.CheckConstraint(
                condition=~Q(status_moderacao="aprovada")
                | (
                    Q(status_vinculo="resolvido")
                    & (Q(materia__isnull=False) | Q(professor__isnull=False))
                ),
                name="aprovada_exige_vinculo",
            ),
            models.CheckConstraint(
                condition=~Q(status_moderacao="aprovada", contem_acusacao_grave=True),
                name="grave_nunca_aprovada",
            ),
            models.CheckConstraint(
                condition=~Q(origem="llm")
                | Q(modelo__isnull=False, versao_prompt__isnull=False),
                name="llm_exige_versao",
            ),
        ]
        indexes = [
            models.Index(
                fields=["materia", "professor", "status_moderacao"], name="opiniao_par_idx"
            )
        ]

    def __str__(self):
        return f"Opiniao {self.pk} ({self.status_moderacao})"


class Candidato(_Base):
    opiniao = models.ForeignKey(Opiniao, on_delete=models.CASCADE, related_name="candidatos")
    materia = models.ForeignKey("catalog.Materia", on_delete=models.CASCADE, blank=True, null=True)
    professor = models.ForeignKey(
        "catalog.Professor", on_delete=models.CASCADE, blank=True, null=True
    )
    pontuacao = models.DecimalField(max_digits=5, decimal_places=4)
    metodo = models.CharField(max_length=20)

    class Meta:
        db_table = "opinioes_candidatos"
        constraints = [
            models.CheckConstraint(condition=_um_alvo(), name="candidato_um_alvo"),
            models.UniqueConstraint(
                fields=["opiniao", "materia"],
                condition=Q(materia__isnull=False),
                name="candidato_materia_unico",
            ),
            models.UniqueConstraint(
                fields=["opiniao", "professor"],
                condition=Q(professor__isnull=False),
                name="candidato_professor_unico",
            ),
        ]


class Apelido(_Base):
    apelido_normalizado = models.CharField(max_length=100)
    materia = models.ForeignKey("catalog.Materia", on_delete=models.CASCADE, blank=True, null=True)
    professor = models.ForeignKey(
        "catalog.Professor", on_delete=models.CASCADE, blank=True, null=True
    )
    origem = models.CharField(max_length=20)

    class Meta:
        db_table = "catalogo_apelidos"
        constraints = [
            models.CheckConstraint(condition=_um_alvo(), name="apelido_um_alvo"),
            models.UniqueConstraint(
                fields=["apelido_normalizado", "materia"],
                condition=Q(materia__isnull=False),
                name="apelido_materia_unico",
            ),
            models.UniqueConstraint(
                fields=["apelido_normalizado", "professor"],
                condition=Q(professor__isnull=False),
                name="apelido_professor_unico",
            ),
        ]
