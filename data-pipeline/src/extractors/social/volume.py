"""Alerta de queda anormal no volume coletado. O arquivo de referência guarda só contagens."""

import json

from src.utils.logger import get_logger
from src.utils.paths import SOCIAL_VOLUME_FILE

logger = get_logger("squad.social.volume")

FRACAO_MINIMA = 0.5


def _ler_referencias() -> dict[str, int]:
    try:
        dados = json.loads(SOCIAL_VOLUME_FILE.read_text(encoding="utf-8"))
        return {str(k): int(v) for k, v in dados.items()}
    except FileNotFoundError:
        return {}
    except (ValueError, TypeError, AttributeError):
        logger.warning(f"Referência de volume ilegível, será recriada: {SOCIAL_VOLUME_FILE}")
        return {}


def alertar_volume(total: int, scrolls: int) -> bool:
    """Compara com a última coleta normal de mesmo número de rolagens.

    Alerta se não houver posts ou se vierem menos que a metade da referência.
    Num alerta a referência é mantida, para a quebra continuar aparecendo.
    """
    referencias = _ler_referencias()
    anterior = referencias.get(str(scrolls))
    if total == 0 or (anterior and total < anterior * FRACAO_MINIMA):
        logger.warning(
            f"ALERTA: volume anormal: {total} posts (referência: {anterior}). "
            f"Verifique os seletores; se a queda for real, apague {SOCIAL_VOLUME_FILE}."
        )
        return True
    referencias[str(scrolls)] = total
    SOCIAL_VOLUME_FILE.parent.mkdir(parents=True, exist_ok=True)
    SOCIAL_VOLUME_FILE.write_text(json.dumps(referencias), encoding="utf-8")
    return False
