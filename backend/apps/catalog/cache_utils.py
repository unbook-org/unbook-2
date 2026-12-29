"""Utilitários de cache versionado para o módulo de catálogo."""
from django.core.cache import cache

CATALOG_CACHE_VERSION_KEY = "catalog:cache_version"
DEFAULT_VERSION = 1


def get_cache_version() -> int:
    """Retorna a versão atual do cache do catálogo."""
    version = cache.get(CATALOG_CACHE_VERSION_KEY)
    if version is None:
        cache.set(CATALOG_CACHE_VERSION_KEY, DEFAULT_VERSION, timeout=None)
        return DEFAULT_VERSION
    return int(version)


def make_catalog_cache_key(prefix: str, *parts: str) -> str:
    """Monta uma chave de cache versionada para invalidação em bloco."""
    version = get_cache_version()
    suffix = ":".join(str(p).strip().lower() for p in parts if p is not None and str(p).strip())
    if suffix:
        return f"catalog:v{version}:{prefix}:{suffix}"
    return f"catalog:v{version}:{prefix}"


def invalidate_catalog_cache() -> int:
    """Incrementa a versão do cache do catálogo, invalidando chaves antigas."""
    try:
        return cache.incr(CATALOG_CACHE_VERSION_KEY)
    except ValueError:
        cache.set(CATALOG_CACHE_VERSION_KEY, DEFAULT_VERSION + 1, timeout=None)
        return DEFAULT_VERSION + 1
