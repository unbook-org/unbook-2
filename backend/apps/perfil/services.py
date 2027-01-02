import re
import uuid

from django.contrib.auth import authenticate, get_user_model
from django.db import transaction

from apps.core.exceptions import UnBookException
from apps.perfil.auth import gerar_token
from perfil.models import CarteiraUsuario, ListaMateriasAluno, PerfilEstudante, TransacaoToken
from apps.perfil.schemas import (
    AtividadePerfilOut,
    AtualizarMateriaStatusIn,
    AtualizarMateriaStatusOut,
    AtualizarPerfilIn,
    AuthResponseOut,
    ContextoAcademicoOut,
    ContextoAvaliacaoOut,
    LoginIn,
    MateriaStatusAlunoOut,
    MinhaAvaliacaoOut,
    PerfilUsuarioOut,
    RegisterIn,
    TransacaoTokenOut,
)

EMAIL_REGEX = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
TOKENS_CADASTRO_INICIAL = 25


def _validar_email_institucional(email: str) -> str:
    limpo = (email or "").strip().lower()
    if not EMAIL_REGEX.match(limpo):
        raise UnBookException("Digite um endereço de e-mail válido.", status_code=400)
    if not (limpo.endswith("@aluno.unb.br") or limpo.endswith("@unb.br")):
        raise UnBookException("Use seu e-mail @aluno.unb.br ou @unb.br.", status_code=400)
    return limpo


def _garantir_perfil_e_carteira(user) -> tuple[PerfilEstudante, CarteiraUsuario]:
    perfil = PerfilEstudante.objects.filter(user=user).first()
    if perfil is None:
        apelido_base = (user.first_name or user.email.split("@")[0] or "Estudante").strip()
        perfil = PerfilEstudante.objects.create(
            user=user,
            usuario_id=uuid.uuid4(),
            apelido_anonimo=apelido_base[:60],
            sticker_avatar="capivara_alfa",
            semestre_ingresso="",
            curso_nome="",
        )

    carteira, criada = CarteiraUsuario.objects.get_or_create(
        usuario_id=perfil.usuario_id,
        defaults={
            "tokens_simulacao": TOKENS_CADASTRO_INICIAL,
            "bonus_calouro_resgatado": True,
        },
    )
    if criada:
        TransacaoToken.objects.create(
            carteira=carteira,
            quantidade=TOKENS_CADASTRO_INICIAL,
            operacao=TransacaoToken.OperacaoToken.BONUS_CALOURO,
            descricao="Bônus de boas-vindas UnBook 2.0",
        )
    return perfil, carteira


def _resolver_curso_graduacao(
    curso_codigo: str | None = None,
    curso_nome: str | None = None,
):
    from apps.catalog.services import resolver_curso_graduacao

    return resolver_curso_graduacao(codigo=curso_codigo, nome=curso_nome)


def _serializar_perfil(user, perfil: PerfilEstudante, carteira: CarteiraUsuario) -> PerfilUsuarioOut:
    from review.models import Avaliacao

    from apps.review.services import gerar_hash_estudante

    materias_count = ListaMateriasAluno.objects.filter(perfil_estudante=perfil).count()
    hash_anon = gerar_hash_estudante(perfil.usuario_id)
    avaliacoes_count = Avaliacao.objects.filter(hash_anonimo=hash_anon).count()
    curso_codigo = perfil.curso.codigo if perfil.curso_id else None
    if not curso_codigo and (perfil.curso_nome or "").strip():
        curso_resolvido = _resolver_curso_graduacao(curso_nome=perfil.curso_nome)
        curso_codigo = curso_resolvido.codigo if curso_resolvido else None
    return PerfilUsuarioOut(
        id=perfil.id,
        email=user.email,
        apelido_anonimo=perfil.apelido_anonimo,
        curso_nome=perfil.curso_nome or "",
        curso_codigo=curso_codigo,
        sticker_avatar=perfil.sticker_avatar or "capivara_alfa",
        semestre_ingresso=perfil.semestre_ingresso or "",
        exibir_curso_avaliacoes=bool(perfil.exibir_curso_avaliacoes),
        perfil_privado=bool(perfil.perfil_privado),
        unbookins=carteira.tokens_simulacao,
        ira_calculado=float(perfil.ira_calculado or 0),
        creditos_integralizados=perfil.creditos_integralizados or 0,
        materias_salvas_count=materias_count,
        avaliacoes_count=avaliacoes_count,
        atualizado_em=perfil.atualizado_em,
    )


def registrar_estudante(payload: RegisterIn) -> AuthResponseOut:
    User = get_user_model()
    nome = (payload.nome or "").strip()
    if len(nome) < 2:
        raise UnBookException("Informe seu nome ou apelido (mín. 2 letras).", status_code=400)

    email = _validar_email_institucional(payload.email)
    senha = payload.senha or ""
    if len(senha) < 6:
        raise UnBookException("A senha deve ter pelo menos 6 caracteres.", status_code=400)

    if User.objects.filter(email__iexact=email).exists() or User.objects.filter(
        username__iexact=email
    ).exists():
        raise UnBookException("Já existe uma conta cadastrada com este e-mail.", status_code=409)

    curso_obj = _resolver_curso_graduacao(
        curso_codigo=payload.curso_codigo,
        curso_nome=payload.curso_nome,
    )
    curso_nome = (payload.curso_nome or "").strip()[:120]
    if curso_obj and not curso_nome:
        curso_nome = curso_obj.nome[:120]
    semestre_ingresso = (payload.semestre_ingresso or "").strip()[:10]

    with transaction.atomic():
        user = User.objects.create_user(
            username=email,
            email=email,
            password=senha,
            first_name=nome[:150],
        )
        perfil = PerfilEstudante.objects.create(
            user=user,
            usuario_id=uuid.uuid4(),
            apelido_anonimo=nome[:60],
            curso=curso_obj,
            curso_nome=curso_nome,
            sticker_avatar="capivara_alfa",
            semestre_ingresso=semestre_ingresso,
        )
        carteira = CarteiraUsuario.objects.create(
            usuario_id=perfil.usuario_id,
            tokens_simulacao=TOKENS_CADASTRO_INICIAL,
            bonus_calouro_resgatado=True,
        )
        TransacaoToken.objects.create(
            carteira=carteira,
            quantidade=TOKENS_CADASTRO_INICIAL,
            operacao=TransacaoToken.OperacaoToken.BONUS_CALOURO,
            descricao="Bônus de boas-vindas UnBook 2.0",
        )

    token = gerar_token(user.pk)
    return AuthResponseOut(token=token, usuario=_serializar_perfil(user, perfil, carteira))


def autenticar_estudante(payload: LoginIn) -> AuthResponseOut:
    email = _validar_email_institucional(payload.email)
    senha = payload.senha or ""
    if not senha:
        raise UnBookException("Informe sua senha.", status_code=400)

    user = authenticate(username=email, password=senha)
    if user is None:
        raise UnBookException("E-mail ou senha incorretos.", status_code=401)

    perfil, carteira = _garantir_perfil_e_carteira(user)
    token = gerar_token(user.pk)
    return AuthResponseOut(token=token, usuario=_serializar_perfil(user, perfil, carteira))


def obter_perfil_usuario(user) -> PerfilUsuarioOut:
    perfil, carteira = _garantir_perfil_e_carteira(user)
    return _serializar_perfil(user, perfil, carteira)


def atualizar_perfil_usuario(user, payload: AtualizarPerfilIn) -> PerfilUsuarioOut:
    perfil, carteira = _garantir_perfil_e_carteira(user)
    campos_atualizar: list[str] = []

    if payload.apelido_anonimo is not None:
        apelido = payload.apelido_anonimo.strip()
        if len(apelido) < 2:
            raise UnBookException("O apelido deve ter pelo menos 2 caracteres.", status_code=400)
        perfil.apelido_anonimo = apelido[:60]
        campos_atualizar.append("apelido_anonimo")

    if payload.curso_codigo is not None or payload.curso_nome is not None:
        codigo_in = (payload.curso_codigo or "").strip() if payload.curso_codigo is not None else None
        nome_in = payload.curso_nome.strip()[:120] if payload.curso_nome is not None else None
        if codigo_in == "" and (nome_in is None or nome_in == ""):
            perfil.curso = None
            perfil.curso_nome = ""
            campos_atualizar.extend(["curso", "curso_nome"])
        else:
            curso_obj = _resolver_curso_graduacao(
                curso_codigo=codigo_in or None,
                curso_nome=nome_in or None,
            )
            if curso_obj is not None:
                perfil.curso = curso_obj
                perfil.curso_nome = (nome_in or curso_obj.nome)[:120]
                campos_atualizar.extend(["curso", "curso_nome"])
            elif nome_in is not None:
                perfil.curso = None
                perfil.curso_nome = nome_in
                campos_atualizar.extend(["curso", "curso_nome"])

    if payload.semestre_ingresso is not None:
        perfil.semestre_ingresso = payload.semestre_ingresso.strip()[:10]
        campos_atualizar.append("semestre_ingresso")

    if payload.sticker_avatar is not None:
        avatar = payload.sticker_avatar.strip()[:50]
        if avatar:
            perfil.sticker_avatar = avatar
            campos_atualizar.append("sticker_avatar")

    if payload.exibir_curso_avaliacoes is not None:
        perfil.exibir_curso_avaliacoes = bool(payload.exibir_curso_avaliacoes)
        campos_atualizar.append("exibir_curso_avaliacoes")

    if payload.perfil_privado is not None:
        perfil.perfil_privado = bool(payload.perfil_privado)
        campos_atualizar.append("perfil_privado")

    if campos_atualizar:
        perfil.save(update_fields=[*campos_atualizar, "atualizado_em"])

    return _serializar_perfil(user, perfil, carteira)


def obter_atividade_usuario(user) -> AtividadePerfilOut:
    from review.models import Avaliacao

    from apps.review.services import gerar_hash_estudante

    perfil, carteira = _garantir_perfil_e_carteira(user)
    transacoes_qs = TransacaoToken.objects.filter(carteira=carteira).order_by("-criada_em")[:30]
    transacoes = [
        TransacaoTokenOut(
            id=t.id,
            quantidade=t.quantidade,
            operacao=t.operacao,
            descricao=t.descricao or "Movimentação de UnBookins",
            criada_em=t.criada_em,
        )
        for t in transacoes_qs
    ]

    hash_anon = gerar_hash_estudante(perfil.usuario_id)
    avaliacoes_qs = (
        Avaliacao.objects.filter(hash_anonimo=hash_anon)
        .select_related("materia", "professor")
        .order_by("-criado_em")
    )
    avaliacoes = [
        MinhaAvaliacaoOut(
            id=a.id,
            materia_id=a.materia_id,
            turma_id=a.turma_id,
            codigo_materia=a.materia.codigo_materia,
            materia_nome=a.materia.nome,
            nivel_de_ensino=a.materia.nivel_de_ensino,
            professor_nome=a.professor.nome_completo if a.professor else None,
            professor_slug=a.professor.slug if a.professor else None,
            semestre_cursado=a.semestre_cursado,
            nota_didatica=a.nota_didatica,
            status_aprovacao=a.status_aprovacao,
            emoji_vibe=a.emoji_vibe,
            palavra_percepcao=a.palavra_percepcao or "",
            comentario=a.comentario,
            criado_em=a.criado_em,
        )
        for a in avaliacoes_qs
    ]

    return AtividadePerfilOut(
        unbookins=carteira.tokens_simulacao,
        transacoes=transacoes,
        avaliacoes=avaliacoes,
    )


def obter_contexto_academico_usuario(user) -> ContextoAcademicoOut:
    from catalog.models import CursoGraduacao, MatrizCurricular
    from review.models import Avaliacao

    from apps.review.services import gerar_hash_estudante

    perfil, _ = _garantir_perfil_e_carteira(user)
    hash_anon = gerar_hash_estudante(perfil.usuario_id)

    avaliacoes_qs = (
        Avaliacao.objects.filter(hash_anonimo=hash_anon)
        .select_related("materia", "professor")
        .order_by("-criado_em")
    )
    avaliacoes = [
        ContextoAvaliacaoOut(
            id=a.id,
            codigo_materia=a.materia.codigo_materia.upper(),
            professor_slug=a.professor.slug if a.professor else None,
            turma_id=a.turma_id,
            status_aprovacao=a.status_aprovacao,
            nota_didatica=a.nota_didatica,
            emoji_vibe=a.emoji_vibe,
            semestre_cursado=a.semestre_cursado,
        )
        for a in avaliacoes_qs
    ]

    materias_qs = ListaMateriasAluno.objects.filter(
        perfil_estudante=perfil
    ).select_related("materia")
    materias_status = [
        MateriaStatusAlunoOut(
            codigo_materia=item.materia.codigo_materia.upper(),
            status=item.status,
            mencao_obtida=item.mencao_obtida,
        )
        for item in materias_qs
    ]

    curso_obj = perfil.curso
    if curso_obj is None and (perfil.curso_nome or "").strip():
        curso_obj = _resolver_curso_graduacao(curso_nome=perfil.curso_nome)

    naturezas_curso: dict[str, str] = {}
    if curso_obj is not None:
        naturezas_curso = {
            codigo.upper(): natureza
            for codigo, natureza in MatrizCurricular.objects.filter(
                curso=curso_obj
            ).values_list("materia__codigo_materia", "natureza")
        }

    return ContextoAcademicoOut(
        curso_nome=perfil.curso_nome or "",
        curso_codigo=curso_obj.codigo if curso_obj is not None else None,
        avaliacoes=avaliacoes,
        materias_status=materias_status,
        naturezas_curso=naturezas_curso,
    )


def atualizar_status_materia_usuario(
    user, payload: AtualizarMateriaStatusIn
) -> AtualizarMateriaStatusOut:
    from catalog.models import Materia

    perfil, _ = _garantir_perfil_e_carteira(user)
    codigo = (payload.codigo_materia or "").strip().upper()
    if not codigo:
        raise UnBookException("Informe o código da disciplina.", status_code=400)

    status = (payload.status or "").strip().lower()
    if status not in {"concluida", "cursando", "planejada", "remover"}:
        raise UnBookException("Status inválido para a disciplina.", status_code=400)

    if status == "remover":
        ListaMateriasAluno.objects.filter(
            perfil_estudante=perfil,
            materia__codigo_materia__iexact=codigo,
        ).delete()
        return AtualizarMateriaStatusOut(
            codigo_materia=codigo,
            status=None,
            mencao_obtida=None,
        )

    candidatas = list(Materia.objects.filter(codigo_materia__iexact=codigo))
    if not candidatas:
        raise UnBookException(f"Disciplina {codigo} não encontrada.", status_code=404)

    materia = candidatas[0]
    for cand in candidatas:
        nivel = (cand.nivel_de_ensino or "").strip().upper()
        if "GRADUA" in nivel or not nivel:
            materia = cand
            break

    registro, _ = ListaMateriasAluno.objects.update_or_create(
        perfil_estudante=perfil,
        materia=materia,
        defaults={
            "status": status,
            "mencao_obtida": (payload.mencao_obtida or None),
        },
    )
    return AtualizarMateriaStatusOut(
        codigo_materia=materia.codigo_materia.upper(),
        status=registro.status,
        mencao_obtida=registro.mencao_obtida,
    )
