from django.core.management.base import BaseCommand

from apps.catalog.cache_utils import invalidate_catalog_cache


class Command(BaseCommand):
    help = "Invalida o cache do catálogo (útil após execuções do scraper/loader)."

    def handle(self, *args, **options):
        new_version = invalidate_catalog_cache()
        self.stdout.write(
            self.style.SUCCESS(
                f"Cache do catálogo invalidado com sucesso (nova versão: v{new_version})."
            )
        )
