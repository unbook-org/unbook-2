from uuid import UUID

from ninja import Router

from apps.perfil.auth import BearerAuth, obter_usuario_por_token
from apps.review.schemas import (
    CriarAvaliacaoIn,
    CriarAvaliacaoOut,
    PanoramaMateriaOut,
    ReacaoOut,
    ReagirAvaliacaoIn,
    ResumoTurmaAvaliacoesOut,
)
from apps.review.services import (
    criar_ou_atualizar_avaliacao,
    obter_panorama_materia,
    obter_resumo_turma,
    reagir_avaliacao,
)

router = Router()
review_router = router


def _extrair_usuario_opcional(request):
    auth_header = request.headers.get("Authorization") or ""
    if not auth_header.startswith("Bearer "):
        return None
    token = auth_header[7:].strip()
    if not token:
        return None
    return obter_usuario_por_token(token)


@router.get("/health")
def health_check(request):
    return {"status": "ok", "module": "review"}


@router.get(
    "/turma",
    response=ResumoTurmaAvaliacoesOut,
    summary="Resumo real de avaliações da turma/matéria",
)
def get_resumo_turma(request, materia_id: UUID, professor_slug: str | None = None):
    user = _extrair_usuario_opcional(request)
    return obter_resumo_turma(
        materia_id=materia_id,
        professor_slug=professor_slug,
        user=user,
    )


@router.post(
    "/avaliacoes",
    response=CriarAvaliacaoOut,
    auth=BearerAuth(),
    summary="Envia ou atualiza avaliação e credita UnBookins",
)
def post_avaliacao(request, payload: CriarAvaliacaoIn):
    return criar_ou_atualizar_avaliacao(request.auth, payload)


@router.post(
    "/avaliacoes/{avaliacao_id}/reagir",
    response=ReacaoOut,
    auth=BearerAuth(),
    summary="Alterna like/dislike em uma avaliação",
)
def post_reagir_avaliacao(request, avaliacao_id: UUID, payload: ReagirAvaliacaoIn):
    return reagir_avaliacao(request.auth, avaliacao_id, payload.tipo)


@router.get(
    "/materia/{materia_id}/panorama",
    response=PanoramaMateriaOut,
    summary="Panorama agregado das avaliações de todas as turmas da matéria",
)
def get_panorama_materia(request, materia_id: UUID):
    return obter_panorama_materia(materia_id)
