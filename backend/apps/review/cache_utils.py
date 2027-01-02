"""Utilitários de cache versionado e invalidação para o módulo de avaliações."""
from django.core.cache import cache

from apps.catalog.cache_utils import (
    invalidate_materia_cache,
    invalidate_professor_cache,
)

DEFAULT_VERSION = 1


def _review_turma_version_key(materia_id) -> str:
    return f"review:turma_ver:{materia_id}"


def get_review_turma_version(materia_id) -> int:
    """Retorna a versão atual de cache dos resumos de avaliações de uma matéria."""
    version = cache.get(_review_turma_version_key(materia_id))
    if version is None:
        return DEFAULT_VERSION
    return int(version)


def make_review_turma_cache_key(materia_id, professor_slug: str | None) -> str:
    """Monta chave de cache versionada por matéria e docente."""
    ver = get_review_turma_version(materia_id)
    slug_part = (professor_slug or "").strip().lower() or "_all"
    return f"review:turma:v{ver}:{materia_id}:{slug_part}"


def make_panorama_cache_key(materia_id) -> str:
    """Monta chave de cache do panorama agregado de uma matéria."""
    return f"review:panorama:{materia_id}"


def invalidate_review_caches(
    materia_id,
    materia_codigo: str | None = None,
    professor=None,
) -> None:
    """Invalida caches de avaliações, panorama e catálogo afetados por uma mutação."""
    ver_key = _review_turma_version_key(materia_id)
    try:
        cache.incr(ver_key)
    except ValueError:
        cache.set(ver_key, DEFAULT_VERSION + 1, timeout=None)

    cache.delete(make_panorama_cache_key(materia_id))

    if materia_codigo:
        invalidate_materia_cache(materia_codigo)
    if professor is not None:
        invalidate_professor_cache(professor)
