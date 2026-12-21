import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("catalog", "0007_materia_unique_codigo_nivel"),
        ("review", "0002_avaliacao_semestre_cursado"),
    ]

    operations = [
        migrations.AlterField(
            model_name="avaliacao",
            name="professor",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name="avaliacoes",
                to="catalog.professor",
            ),
        ),
        migrations.AlterField(
            model_name="avaliacao",
            name="cobra_presenca",
            field=models.BooleanField(blank=True, null=True),
        ),
        migrations.AlterField(
            model_name="avaliacao",
            name="avaliacao_justa",
            field=models.BooleanField(blank=True, null=True),
        ),
        migrations.AlterField(
            model_name="avaliacao",
            name="possui_monitoria",
            field=models.BooleanField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="avaliacao",
            name="material_online",
            field=models.BooleanField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="avaliacao",
            name="chamada_status",
            field=models.CharField(blank=True, default="nao_sei", max_length=20),
        ),
        migrations.AddField(
            model_name="avaliacao",
            name="palavra_percepcao",
            field=models.CharField(blank=True, default="", max_length=60),
        ),
        migrations.AddField(
            model_name="avaliacao",
            name="autor_exibicao",
            field=models.CharField(blank=True, default="", max_length=80),
        ),
        migrations.AddField(
            model_name="avaliacao",
            name="curso_autor",
            field=models.CharField(blank=True, default="", max_length=120),
        ),
    ]
