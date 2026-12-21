from django.contrib.auth import get_user_model
from django.core.signing import BadSignature, SignatureExpired, TimestampSigner
from ninja.security import HttpBearer

SIGNER = TimestampSigner(salt="unbook-auth-token-v1")
TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 30  # 30 dias


def gerar_token(user_id: int) -> str:
    """Gera um token Bearer assinado com expiração para o usuário autenticado."""
    return SIGNER.sign(str(user_id))


def obter_usuario_por_token(token: str, max_age: int = TOKEN_MAX_AGE_SECONDS):
    """Valida assinatura e expiração do token e devolve o User correspondente."""
    User = get_user_model()
    try:
        user_id_str = SIGNER.unsign(token, max_age=max_age)
        user_id = int(user_id_str)
    except (BadSignature, SignatureExpired, ValueError):
        return None
    return User.objects.filter(pk=user_id, is_active=True).first()


class BearerAuth(HttpBearer):
    """Autenticação Bearer para endpoints protegidos da API UnBook."""

    def authenticate(self, request, token: str):
        return obter_usuario_por_token(token)
