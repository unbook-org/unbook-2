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


def _entity_version_key(entity_type: str, entity_key: str) -> str:
    return f"catalog:entity_ver:{entity_type}:{entity_key.strip().lower()}"


def get_entity_cache_version(entity_type: str, entity_key: str) -> int:
    """Retorna a versão atual de cache de uma entidade específica do catálogo."""
    key = _entity_version_key(entity_type, entity_key)
    version = cache.get(key)
    if version is None:
        return DEFAULT_VERSION
    return int(version)


def bump_entity_cache_version(entity_type: str, entity_key: str) -> int:
    """Incrementa a versão de cache de uma entidade específica."""
    key = _entity_version_key(entity_type, entity_key)
    try:
        return cache.incr(key)
    except ValueError:
        cache.set(key, DEFAULT_VERSION + 1, timeout=None)
        return DEFAULT_VERSION + 1


def invalidate_materia_cache(codigo_materia: str) -> None:
    """Invalida o cache de detalhes de uma matéria pelo código."""
    if codigo_materia and str(codigo_materia).strip():
        bump_entity_cache_version("materia", str(codigo_materia))


def invalidate_professor_cache(professor) -> None:
    """Invalida o cache de perfil de um professor por todos os identificadores possíveis."""
    if professor is None:
        return
    for ident in (
        getattr(professor, "slug", None),
        str(getattr(professor, "id", "") or ""),
        getattr(professor, "siape", None),
    ):
        if ident and str(ident).strip():
            bump_entity_cache_version("professor", str(ident))
