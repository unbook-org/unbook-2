from django.db import migrations, models


def _remover_unique_codigo_se_existir(apps, schema_editor):
    conn = schema_editor.connection
    with conn.cursor() as cursor:
        constraints = conn.introspection.get_constraints(cursor, "materias")

    unique_codigo = [
        nome
        for nome, info in constraints.items()
        if info.get("unique") and info.get("columns") == ["codigo_materia"]
    ]

    if unique_codigo:
        if conn.vendor == "postgresql":
            for nome in unique_codigo:
                schema_editor.execute(f'ALTER TABLE materias DROP CONSTRAINT IF EXISTS "{nome}"')
        else:
            Materia = apps.get_model("catalog", "Materia")
            old_field = models.CharField(db_index=True, max_length=20, unique=True)
            old_field.set_attributes_from_name("codigo_materia")
            new_field = models.CharField(db_index=True, max_length=20)
            new_field.set_attributes_from_name("codigo_materia")
            schema_editor.alter_field(Materia, old_field, new_field)

    if conn.vendor == "postgresql":
        schema_editor.execute(
            "CREATE INDEX IF NOT EXISTS materias_codigo_materia_idx ON materias (codigo_materia)"
        )


class Migration(migrations.Migration):

    dependencies = [
        ("catalog", "0006_turma_professores"),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[
                migrations.RunPython(
                    _remover_unique_codigo_se_existir,
                    migrations.RunPython.noop,
                ),
            ],
            state_operations=[
                migrations.AlterField(
                    model_name="materia",
                    name="codigo_materia",
                    field=models.CharField(db_index=True, max_length=20),
                ),
            ],
        ),
        migrations.AddConstraint(
            model_name="materia",
            constraint=models.UniqueConstraint(
                fields=("codigo_materia", "nivel_de_ensino"),
                name="materias_codigo_nivel_uniq",
            ),
        ),
    ]
