from django.db import migrations, models


def backfill_turmas_professores(apps, schema_editor):
    Turma = apps.get_model("catalog", "Turma")
    for turma in Turma.objects.exclude(professor_id__isnull=True).only("id", "professor_id"):
        turma.professores.add(turma.professor_id)


class Migration(migrations.Migration):

    dependencies = [
        ("catalog", "0005_materia_resumo_ia_materia_resumo_ia_atualizado_em"),
    ]

    operations = [
        migrations.AddField(
            model_name="turma",
            name="professores",
            field=models.ManyToManyField(
                blank=True,
                db_table="turmas_professores",
                related_name="turmas_docentes",
                to="catalog.professor",
            ),
        ),
        migrations.RunPython(backfill_turmas_professores, migrations.RunPython.noop),
    ]
