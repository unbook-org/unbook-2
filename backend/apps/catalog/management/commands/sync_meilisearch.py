from __future__ import annotations

from django.core.management.base import BaseCommand
from django.db.models import Count

from catalog.meilisearch_client import configure_indexes, index_documents_batch
from catalog.models import Materia, Professor

BATCH_SIZE = 1000


class Command(BaseCommand):
    help = "Indexa todas as matérias e professores do PostgreSQL no Meilisearch."

    def handle(self, *args, **options):
        self.stdout.write("Configurando índices do Meilisearch (materias e professores)...")
        configure_indexes()

        # 1. Indexar matérias
        materias_qs = (
            Materia.objects.select_related("departamento")
            .annotate(total_turmas=Count("turmas"))
            .order_by("codigo_materia")
        )
        batch: list[dict] = []
        total_mat = 0
        for m in materias_qs.iterator(chunk_size=BATCH_SIZE):
            batch.append(
                {
                    "id": str(m.id),
                    "codigo_materia": m.codigo_materia,
                    "nome": m.nome,
                    "creditos": m.creditos,
                    "nivel_de_ensino": m.nivel_de_ensino,
                    "departamento_id": str(m.departamento_id) if m.departamento_id else None,
                    "departamento_codigo": m.departamento.codigo if m.departamento else None,
                    "departamento_nome": m.departamento.nome if m.departamento else None,
                    "total_turmas": m.total_turmas,
                }
            )
            if len(batch) >= BATCH_SIZE:
                index_documents_batch("materias", batch)
                total_mat += len(batch)
                batch.clear()
        if batch:
            index_documents_batch("materias", batch)
            total_mat += len(batch)

        self.stdout.write(self.style.SUCCESS(f"Matérias enviadas ao Meilisearch: {total_mat}"))

        # 2. Indexar professores
        profs_qs = Professor.objects.select_related("departamento").order_by("nome_completo")
        batch_prof: list[dict] = []
        total_prof = 0
        for p in profs_qs.iterator(chunk_size=BATCH_SIZE):
            batch_prof.append(
                {
                    "id": str(p.id),
                    "nome_completo": p.nome_completo,
                    "slug": p.slug,
                    "url_foto": p.url_foto,
                    "titulo_academico": p.titulo_academico,
                    "departamento_id": str(p.departamento_id) if p.departamento_id else None,
                    "departamento_codigo": p.departamento.codigo if p.departamento else None,
                    "departamento_nome": p.departamento.nome if p.departamento else None,
                }
            )
            if len(batch_prof) >= BATCH_SIZE:
                index_documents_batch("professores", batch_prof)
                total_prof += len(batch_prof)
                batch_prof.clear()
        if batch_prof:
            index_documents_batch("professores", batch_prof)
            total_prof += len(batch_prof)

        self.stdout.write(self.style.SUCCESS(f"Professores enviados ao Meilisearch: {total_prof}"))
