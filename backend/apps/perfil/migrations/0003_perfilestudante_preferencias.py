from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("perfil", "0002_perfilestudante_curso_nome_perfilestudante_user_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="perfilestudante",
            name="exibir_curso_avaliacoes",
            field=models.BooleanField(default=True),
        ),
        migrations.AddField(
            model_name="perfilestudante",
            name="perfil_privado",
            field=models.BooleanField(default=False),
        ),
    ]
