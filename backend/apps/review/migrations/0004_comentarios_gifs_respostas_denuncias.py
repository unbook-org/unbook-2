import uuid

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("review", "0003_avaliacao_campos_reais"),
    ]

    operations = [
        migrations.AddField(
            model_name="avaliacao",
            name="gif_id",
            field=models.CharField(blank=True, default="", max_length=40),
        ),
        migrations.AddField(
            model_name="avaliacao",
            name="editado_em",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.CreateModel(
            name="RespostaAvaliacao",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("mencionado_autor", models.CharField(blank=True, default="", max_length=80)),
                ("hash_anonimo", models.CharField(db_index=True, max_length=64)),
                ("autor_exibicao", models.CharField(blank=True, default="", max_length=80)),
                ("curso_autor", models.CharField(blank=True, default="", max_length=120)),
                ("texto", models.TextField(blank=True, default="")),
                ("gif_id", models.CharField(blank=True, default="", max_length=40)),
                ("editado_em", models.DateTimeField(blank=True, null=True)),
                ("criado_em", models.DateTimeField(auto_now_add=True)),
                (
                    "avaliacao",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="respostas",
                        to="review.avaliacao",
                    ),
                ),
            ],
            options={
                "verbose_name": "Resposta de Avaliação",
                "verbose_name_plural": "Respostas de Avaliações",
                "db_table": "respostas_avaliacao",
                "ordering": ["criado_em"],
            },
        ),
        migrations.CreateModel(
            name="DenunciaComentario",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("hash_denunciante", models.CharField(db_index=True, max_length=64)),
                (
                    "motivo",
                    models.CharField(
                        choices=[
                            ("ofensivo", "Conteúdo ofensivo ou desrespeitoso"),
                            ("spam", "Spam ou propaganda"),
                            ("informacao_falsa", "Informação falsa sobre a turma"),
                            ("assedio", "Assédio ou ataque pessoal"),
                            ("outro", "Outro motivo"),
                        ],
                        max_length=30,
                    ),
                ),
                ("detalhe", models.TextField(blank=True, default="")),
                ("criado_em", models.DateTimeField(auto_now_add=True)),
                (
                    "avaliacao",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="denuncias",
                        to="review.avaliacao",
                    ),
                ),
                (
                    "resposta",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="denuncias",
                        to="review.respostaavaliacao",
                    ),
                ),
            ],
            options={
                "verbose_name": "Denúncia de Comentário",
                "verbose_name_plural": "Denúncias de Comentários",
                "db_table": "denuncias_comentario",
            },
        ),
        migrations.CreateModel(
            name="ReacaoResposta",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("hash_reator", models.CharField(db_index=True, max_length=64)),
                (
                    "tipo_reacao",
                    models.CharField(
                        choices=[
                            ("upvote", "Upvote"),
                            ("downvote", "Downvote"),
                            ("denuncia", "Denúncia"),
                        ],
                        default="upvote",
                        max_length=10,
                    ),
                ),
                (
                    "resposta",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="reacoes",
                        to="review.respostaavaliacao",
                    ),
                ),
            ],
            options={
                "db_table": "reacoes_resposta",
                "unique_together": {("resposta", "hash_reator")},
            },
        ),
    ]
