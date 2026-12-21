from ninja import Router

from apps.perfil.auth import BearerAuth
from apps.perfil.schemas import (
    AtividadePerfilOut,
    AtualizarPerfilIn,
    AuthResponseOut,
    LoginIn,
    LogoutOut,
    PerfilUsuarioOut,
    RegisterIn,
)
from apps.perfil.services import (
    atualizar_perfil_usuario,
    autenticar_estudante,
    obter_atividade_usuario,
    obter_perfil_usuario,
    registrar_estudante,
)

router = Router()
perfil_router = router


@router.get("/health")
def health_check(request):
    return {"status": "ok", "module": "perfil"}


@router.post("/auth/register", response=AuthResponseOut, summary="Criar conta de estudante")
def register(request, payload: RegisterIn):
    return registrar_estudante(payload)


@router.post("/auth/login", response=AuthResponseOut, summary="Autenticar estudante")
def login(request, payload: LoginIn):
    return autenticar_estudante(payload)


@router.post("/auth/logout", response=LogoutOut, summary="Encerrar sessão")
def logout(request):
    return LogoutOut(ok=True)


@router.get("/me", response=PerfilUsuarioOut, auth=BearerAuth(), summary="Dados do perfil logado")
def get_me(request):
    return obter_perfil_usuario(request.auth)


@router.patch("/me", response=PerfilUsuarioOut, auth=BearerAuth(), summary="Atualizar perfil logado")
def patch_me(request, payload: AtualizarPerfilIn):
    return atualizar_perfil_usuario(request.auth, payload)


@router.get("/me/atividade", response=AtividadePerfilOut, auth=BearerAuth(), summary="Extrato de UnBookins e avaliações do estudante")
def get_me_atividade(request):
    return obter_atividade_usuario(request.auth)
