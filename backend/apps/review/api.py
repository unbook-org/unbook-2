from uuid import UUID

from django.http import HttpResponse
from ninja import Router

from apps.perfil.auth import BearerAuth, obter_usuario_por_token
from apps.review.schemas import (
    AvaliacaoComentarioOut,
    CriarAvaliacaoIn,
    CriarAvaliacaoOut,
    CriarComentarioIn,
    CriarRespostaIn,
    DenunciaOut,
    DenunciarComentarioIn,
    EditarComentarioIn,
    OkOut,
    PanoramaMateriaOut,
    ReacaoOut,
    ReagirAvaliacaoIn,
    RespostaComentarioOut,
    ResumoTurmaAvaliacoesOut,
)
from apps.review.services import (
    criar_comentario_turma,
    criar_ou_atualizar_avaliacao,
    criar_resposta_avaliacao,
    deletar_comentario_avaliacao,
    deletar_resposta_avaliacao,
    denunciar_avaliacao,
    denunciar_resposta_avaliacao,
    editar_comentario_avaliacao,
    editar_resposta_avaliacao,
    obter_panorama_materia,
    obter_resumo_turma,
    reagir_avaliacao,
    reagir_resposta_avaliacao,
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
def get_resumo_turma(
    request,
    response: HttpResponse,
    materia_id: UUID,
    professor_slug: str | None = None,
):
    user = _extrair_usuario_opcional(request)
    response["Cache-Control"] = (
        "private, no-store"
        if user is not None
        else "public, max-age=60, stale-while-revalidate=60"
    )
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
    "/comentarios",
    response=AvaliacaoComentarioOut,
    auth=BearerAuth(),
    summary="Publica um novo comentário livre na turma (permite múltiplos comentários)",
)
def post_comentario(request, payload: CriarComentarioIn):
    return criar_comentario_turma(request.auth, payload)


@router.patch(
    "/avaliacoes/{avaliacao_id}/comentario",
    response=AvaliacaoComentarioOut,
    auth=BearerAuth(),
    summary="Edita o comentário e/ou GIF da própria avaliação",
)
def patch_comentario(request, avaliacao_id: UUID, payload: EditarComentarioIn):
    return editar_comentario_avaliacao(request.auth, avaliacao_id, payload)


@router.delete(
    "/avaliacoes/{avaliacao_id}/comentario",
    response=OkOut,
    auth=BearerAuth(),
    summary="Remove apenas o texto/GIF do próprio comentário (mantém votos e UnBookins)",
)
def delete_comentario(request, avaliacao_id: UUID):
    return deletar_comentario_avaliacao(request.auth, avaliacao_id)


@router.post(
    "/avaliacoes/{avaliacao_id}/reagir",
    response=ReacaoOut,
    auth=BearerAuth(),
    summary="Alterna like/dislike em uma avaliação",
)
def post_reagir_avaliacao(request, avaliacao_id: UUID, payload: ReagirAvaliacaoIn):
    return reagir_avaliacao(request.auth, avaliacao_id, payload.tipo)


@router.post(
    "/avaliacoes/{avaliacao_id}/denunciar",
    response=DenunciaOut,
    auth=BearerAuth(),
    summary="Registra denúncia com motivo em um comentário",
)
def post_denunciar_avaliacao(
    request, avaliacao_id: UUID, payload: DenunciarComentarioIn
):
    return denunciar_avaliacao(request.auth, avaliacao_id, payload)


@router.post(
    "/avaliacoes/{avaliacao_id}/respostas",
    response=RespostaComentarioOut,
    auth=BearerAuth(),
    summary="Cria resposta (1 nível agrupado) mencionando o autor",
)
def post_criar_resposta(request, avaliacao_id: UUID, payload: CriarRespostaIn):
    return criar_resposta_avaliacao(request.auth, avaliacao_id, payload)


@router.patch(
    "/respostas/{resposta_id}",
    response=RespostaComentarioOut,
    auth=BearerAuth(),
    summary="Edita uma resposta própria",
)
def patch_resposta(request, resposta_id: UUID, payload: EditarComentarioIn):
    return editar_resposta_avaliacao(request.auth, resposta_id, payload)


@router.delete(
    "/respostas/{resposta_id}",
    response=OkOut,
    auth=BearerAuth(),
    summary="Exclui uma resposta própria",
)
def delete_resposta(request, resposta_id: UUID):
    return deletar_resposta_avaliacao(request.auth, resposta_id)


@router.post(
    "/respostas/{resposta_id}/reagir",
    response=ReacaoOut,
    auth=BearerAuth(),
    summary="Alterna like/dislike em uma resposta",
)
def post_reagir_resposta(request, resposta_id: UUID, payload: ReagirAvaliacaoIn):
    return reagir_resposta_avaliacao(request.auth, resposta_id, payload.tipo)


@router.post(
    "/respostas/{resposta_id}/denunciar",
    response=DenunciaOut,
    auth=BearerAuth(),
    summary="Registra denúncia com motivo em uma resposta",
)
def post_denunciar_resposta(
    request, resposta_id: UUID, payload: DenunciarComentarioIn
):
    return denunciar_resposta_avaliacao(request.auth, resposta_id, payload)


@router.get(
    "/materia/{materia_id}/panorama",
    response=PanoramaMateriaOut,
    summary="Panorama agregado das avaliações de todas as turmas da matéria",
)
def get_panorama_materia(request, response: HttpResponse, materia_id: UUID):
    response["Cache-Control"] = "public, max-age=120, stale-while-revalidate=60"
    return obter_panorama_materia(materia_id)
