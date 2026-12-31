import uuid
from django.db import models


class TagPadronizada(models.Model):
    class CategoriaTag(models.TextChoices):
        POSITIVA = "positiva", "Positiva"
        NEGATIVA = "negativa", "Negativa"
        NEUTRA = "neutra", "Neutra"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    nome = models.CharField(max_length=60, unique=True)  # Ex: Cobra Presença, Prova Justa, Slides Ruins
    categoria = models.CharField(
        max_length=10,
        choices=CategoriaTag.choices,
        default=CategoriaTag.NEUTRA
    )

    class Meta:
        db_table = "tags_padronizadas"
        verbose_name = "Tag Padronizada"
        verbose_name_plural = "Tags Padronizadas"

    def __str__(self):
        return f"{self.nome} ({self.categoria})"


class Avaliacao(models.Model):
    class StatusModeracao(models.TextChoices):
        PUBLICADA = "publicada", "Publicada"
        EM_REVISAO = "em_revisao", "Em Revisão"
        DENUNCIADA = "denunciada", "Denunciada"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    materia = models.ForeignKey(
        "catalog.Materia",
        on_delete=models.CASCADE,
        related_name="avaliacoes"
    )
    professor = models.ForeignKey(
        "catalog.Professor",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="avaliacoes"
    )
    turma = models.ForeignKey(
        "catalog.Turma",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="avaliacoes"
    )
    semestre_cursado = models.CharField(
        max_length=10,
        blank=True,
        null=True,
        db_index=True,
        help_text="Semestre em que a disciplina foi cursada (ex: 2026.2). Mantém rastreabilidade mesmo se a turma for arquivada.",
    )
    # Hash HMAC-SHA256 gerado no backend com salt secreto (garante Zero-Knowledge)
    hash_anonimo = models.CharField(max_length=64, db_index=True)
    nota_didatica = models.PositiveSmallIntegerField(help_text="Escala de 1 a 5")
    nota_dificuldade = models.PositiveSmallIntegerField(help_text="Escala de 1 a 5")
    mencao_obtida = models.CharField(max_length=5, blank=True, null=True)
    status_aprovacao = models.CharField(
        max_length=15,
        default="passei",
        help_text="passei | reprovei | tranquei"
    )
    emoji_vibe = models.CharField(max_length=10, default="😎")  # 🥱, 🤯, 😎, 😡, 🧐
    cobra_presenca = models.BooleanField(null=True, blank=True)
    avaliacao_justa = models.BooleanField(null=True, blank=True)
    possui_monitoria = models.BooleanField(null=True, blank=True)
    material_online = models.BooleanField(null=True, blank=True)
    chamada_status = models.CharField(max_length=20, blank=True, default="nao_sei")
    palavra_percepcao = models.CharField(max_length=60, blank=True, default="")
    autor_exibicao = models.CharField(max_length=80, blank=True, default="")
    curso_autor = models.CharField(max_length=120, blank=True, default="")
    comentario = models.TextField(blank=True, null=True)
    gif_id = models.CharField(max_length=40, blank=True, default="")
    editado_em = models.DateTimeField(null=True, blank=True)
    status_moderacao = models.CharField(
        max_length=15,
        choices=StatusModeracao.choices,
        default=StatusModeracao.PUBLICADA
    )
    tags = models.ManyToManyField(
        TagPadronizada,
        through="AvaliacaoTagPivot",
        related_name="avaliacoes"
    )
    criado_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "avaliacoes"
        unique_together = ("hash_anonimo", "materia", "professor")
        verbose_name = "Avaliação"
        verbose_name_plural = "Avaliações"
        indexes = [
            models.Index(
                fields=["materia", "status_moderacao", "-criado_em"],
                name="aval_mat_status_data_idx",
            ),
            models.Index(
                fields=["professor", "status_moderacao", "-criado_em"],
                name="aval_prof_status_data_idx",
            ),
        ]

    def __str__(self):
        return f"Avaliação de {self.professor.nome_completo} em {self.materia.codigo_materia}"


class AvaliacaoTagPivot(models.Model):
    avaliacao = models.ForeignKey(Avaliacao, on_delete=models.CASCADE)
    tag = models.ForeignKey(TagPadronizada, on_delete=models.CASCADE)

    class Meta:
        db_table = "avaliacoes_tags_pivot"
        unique_together = ("avaliacao", "tag")

    def __str__(self):
        return f"{self.avaliacao_id} - {self.tag.nome}"


class ReacaoAvaliacao(models.Model):
    class TipoReacao(models.TextChoices):
        UPVOTE = "upvote", "Upvote"
        DOWNVOTE = "downvote", "Downvote"
        DENUNCIA = "denuncia", "Denúncia"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    avaliacao = models.ForeignKey(
        Avaliacao,
        on_delete=models.CASCADE,
        related_name="reacoes"
    )
    hash_reator = models.CharField(max_length=64, db_index=True)
    tipo_reacao = models.CharField(
        max_length=10,
        choices=TipoReacao.choices,
        default=TipoReacao.UPVOTE
    )

    class Meta:
        db_table = "reacoes_avaliacao"
        unique_together = ("avaliacao", "hash_reator")

    def __str__(self):
        return f"{self.tipo_reacao} em {self.avaliacao_id}"


class ComentarioTurma(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    materia = models.ForeignKey(
        "catalog.Materia",
        on_delete=models.CASCADE,
        related_name="comentarios_turma",
    )
    professor = models.ForeignKey(
        "catalog.Professor",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="comentarios_turma",
    )
    turma = models.ForeignKey(
        "catalog.Turma",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="comentarios_turma",
    )
    semestre_cursado = models.CharField(max_length=10, blank=True, default="")
    hash_anonimo = models.CharField(max_length=64, db_index=True)
    autor_exibicao = models.CharField(max_length=80, blank=True, default="")
    curso_autor = models.CharField(max_length=120, blank=True, default="")
    texto = models.TextField(blank=True, default="")
    gif_id = models.CharField(max_length=40, blank=True, default="")
    editado_em = models.DateTimeField(null=True, blank=True)
    status_moderacao = models.CharField(
        max_length=15,
        choices=Avaliacao.StatusModeracao.choices,
        default=Avaliacao.StatusModeracao.PUBLICADA,
    )
    criado_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "comentarios_turma"
        ordering = ["-criado_em"]
        verbose_name = "Comentário de Turma"
        verbose_name_plural = "Comentários de Turmas"

    def __str__(self):
        return f"Comentário em {self.materia.codigo_materia} por {self.autor_exibicao}"


class ReacaoComentario(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    comentario = models.ForeignKey(
        ComentarioTurma,
        on_delete=models.CASCADE,
        related_name="reacoes",
    )
    hash_reator = models.CharField(max_length=64, db_index=True)
    tipo_reacao = models.CharField(
        max_length=10,
        choices=ReacaoAvaliacao.TipoReacao.choices,
        default=ReacaoAvaliacao.TipoReacao.UPVOTE,
    )

    class Meta:
        db_table = "reacoes_comentario"
        unique_together = ("comentario", "hash_reator")

    def __str__(self):
        return f"{self.tipo_reacao} em comentário {self.comentario_id}"


class RespostaAvaliacao(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    avaliacao = models.ForeignKey(
        Avaliacao,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="respostas",
    )
    comentario = models.ForeignKey(
        ComentarioTurma,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="respostas",
    )
    mencionado_autor = models.CharField(max_length=80, blank=True, default="")
    hash_anonimo = models.CharField(max_length=64, db_index=True)
    autor_exibicao = models.CharField(max_length=80, blank=True, default="")
    curso_autor = models.CharField(max_length=120, blank=True, default="")
    texto = models.TextField(blank=True, default="")
    gif_id = models.CharField(max_length=40, blank=True, default="")
    editado_em = models.DateTimeField(null=True, blank=True)
    criado_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "respostas_avaliacao"
        ordering = ["criado_em"]
        verbose_name = "Resposta de Avaliação"
        verbose_name_plural = "Respostas de Avaliações"

    def __str__(self):
        return f"Resposta em {self.avaliacao_id} por {self.autor_exibicao}"


class ReacaoResposta(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    resposta = models.ForeignKey(
        RespostaAvaliacao,
        on_delete=models.CASCADE,
        related_name="reacoes",
    )
    hash_reator = models.CharField(max_length=64, db_index=True)
    tipo_reacao = models.CharField(
        max_length=10,
        choices=ReacaoAvaliacao.TipoReacao.choices,
        default=ReacaoAvaliacao.TipoReacao.UPVOTE,
    )

    class Meta:
        db_table = "reacoes_resposta"
        unique_together = ("resposta", "hash_reator")

    def __str__(self):
        return f"{self.tipo_reacao} em resposta {self.resposta_id}"


class DenunciaComentario(models.Model):
    class MotivoDenuncia(models.TextChoices):
        OFENSIVO = "ofensivo", "Conteúdo ofensivo ou desrespeitoso"
        SPAM = "spam", "Spam ou propaganda"
        INFORMACAO_FALSA = "informacao_falsa", "Informação falsa sobre a turma"
        ASSEDIO = "assedio", "Assédio ou ataque pessoal"
        OUTRO = "outro", "Outro motivo"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    avaliacao = models.ForeignKey(
        Avaliacao,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="denuncias",
    )
    comentario = models.ForeignKey(
        ComentarioTurma,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="denuncias",
    )
    resposta = models.ForeignKey(
        RespostaAvaliacao,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="denuncias",
    )
    hash_denunciante = models.CharField(max_length=64, db_index=True)
    motivo = models.CharField(max_length=30, choices=MotivoDenuncia.choices)
    detalhe = models.TextField(blank=True, default="")
    criado_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "denuncias_comentario"
        verbose_name = "Denúncia de Comentário"
        verbose_name_plural = "Denúncias de Comentários"

    def __str__(self):
        alvo = self.avaliacao_id or self.resposta_id
        return f"Denúncia ({self.motivo}) em {alvo}"


class ResumoIADocente(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    professor = models.OneToOneField(
        "catalog.Professor",
        on_delete=models.CASCADE,
        related_name="resumo_ia"
    )
    resumo_executivo = models.TextField(help_text="Síntese de comentários gerada pelo modelo de IA")
    badges = models.JSONField(default=list, help_text="Ex: ['Provas Coerentes', 'Listas Valem Nota']")
    selo_padge = models.CharField(max_length=50, blank=True, null=True)  # Ex: PADGE: SONO, PADGE: PAU PURO
    atualizado_em = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "resumos_ia_docente"
        verbose_name = "Resumo de IA do Docente"
        verbose_name_plural = "Resumos de IA dos Docentes"

    def __str__(self):
        return f"Resumo IA: {self.professor.nome_completo}"


class NuvemPalavras(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    professor = models.ForeignKey(
        "catalog.Professor",
        on_delete=models.CASCADE,
        related_name="palavras_frequentes"
    )
    palavra = models.CharField(max_length=50)
    frequencia = models.PositiveIntegerField(default=1)

    class Meta:
        db_table = "nuvens_palavras"
        unique_together = ("professor", "palavra")
        verbose_name = "Nuvem de Palavras"
        verbose_name_plural = "Nuvens de Palavras"

    def __str__(self):
        return f"{self.palavra} ({self.frequencia}x) - {self.professor.nome_completo}"