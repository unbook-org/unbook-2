from collections import Counter, defaultdict
import hashlib
import hmac
from uuid import UUID

from catalog.models import Materia, Professor, Turma
from django.conf import settings
from django.core.cache import cache
from django.db import transaction
from django.utils import timezone
from perfil.models import CarteiraUsuario, PerfilEstudante, TransacaoToken
from review.models import (
    Avaliacao,
    ComentarioTurma,
    DenunciaComentario,
    ReacaoAvaliacao,
    ReacaoComentario,
    ReacaoResposta,
    RespostaAvaliacao,
)

from apps.core.exceptions import NotFoundException, UnBookException
from apps.review.cache_utils import (
    invalidate_review_caches,
    make_panorama_cache_key,
    make_review_turma_cache_key,
)
from apps.review.schemas import (
    AvaliacaoComentarioOut,
    CriarAvaliacaoIn,
    CriarAvaliacaoOut,
    CriarComentarioIn,
    CriarRespostaIn,
    DenunciaOut,
    DenunciarComentarioIn,
    DesfechoSemestreOut,
    EditarComentarioIn,
    EstatisticasResultadoOut,
    IndicadorMetodologiaOut,
    OkOut,
    PanoramaMateriaOut,
    ReacaoOut,
    RespostaComentarioOut,
    ResumoTurmaAvaliacoesOut,
)

EMOJIS_SUPORTADOS = ("😎", "🙂", "🤔", "🫠", "🥱", "😠")
RESULTADOS_VALIDOS = ("passei", "tranquei", "reprovei")
CHAMADAS_VALIDAS = ("nao", "desconsidera", "sim", "nao_sei")
GIFS_PERMITIDOS = {
    "",
    "byuntear",
    "dancing",
    "gato_palmas",
    "john_travolta",
    "nick_wilde",
    "spongebob",
}
MOTIVOS_DENUNCIA_VALIDOS = {m.value for m in DenunciaComentario.MotivoDenuncia}

DIFICULDADE_POR_EMOJI = {
    "😠": 5,
    "🫠": 4,
    "🤔": 3,
    "🥱": 2,
    "🙂": 2,
    "😎": 2,
}

UNBOOKINS_AVALIACAO = 10
UNBOOKINS_BONUS_COMENTARIO = 5


def gerar_hash_estudante(usuario_id) -> str:
    return hmac.new(
        settings.SECRET_KEY.encode("utf-8"),
        str(usuario_id).encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def _obter_hash_usuario(user) -> str | None:
    if not user or not getattr(user, "is_authenticated", False):
        return None
    cache_key = f"review:user_hash:{user.pk}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached
    perfil = PerfilEstudante.objects.filter(user=user).only("usuario_id").first()
    if perfil is None:
        return None
    hashed = gerar_hash_estudante(perfil.usuario_id)
    cache.set(cache_key, hashed, timeout=3600)
    return hashed


def _materia_id_da_resposta(resp: RespostaAvaliacao):
    if resp.avaliacao_id and resp.avaliacao is not None:
        return resp.avaliacao.materia_id
    if resp.comentario_id and resp.comentario is not None:
        return resp.comentario.materia_id
    return None


def _normalizar_gif_id(gif_id: str | None) -> str:
    limpo = (gif_id or "").strip().lower()
    if limpo not in GIFS_PERMITIDOS:
        raise UnBookException("Figurinha GIF inválida.", status_code=400)
    return limpo


def _validar_motivo_denuncia(motivo: str) -> str:
    limpo = (motivo or "").strip().lower()
    if limpo not in MOTIVOS_DENUNCIA_VALIDOS:
        raise UnBookException("Motivo de denúncia inválido.", status_code=400)
    return limpo


def _identidade_publica(perfil: PerfilEstudante, hash_anonimo: str) -> tuple[str, str]:
    autor = (
        f"Anônimo #{hash_anonimo[:4].upper()}"
        if perfil.perfil_privado
        else perfil.apelido_anonimo
    )
    curso = (
        perfil.curso_nome.strip()[:120]
        if (perfil.exibir_curso_avaliacoes and (perfil.curso_nome or "").strip())
        else ""
    )
    return autor[:80], curso


def _montar_reacoes_snapshot(reacoes) -> tuple[int, int, dict[str, str]]:
    likes = 0
    dislikes = 0
    por_hash: dict[str, str] = {}
    for r in reacoes:
        if r.tipo_reacao == ReacaoAvaliacao.TipoReacao.UPVOTE:
            likes += 1
            por_hash[r.hash_reator] = "like"
        elif r.tipo_reacao == ReacaoAvaliacao.TipoReacao.DOWNVOTE:
            dislikes += 1
            por_hash[r.hash_reator] = "dislike"
    return likes, dislikes, por_hash


def _montar_snapshot_resposta(resp: RespostaAvaliacao) -> dict:
    likes, dislikes, reacoes_por_hash = _montar_reacoes_snapshot(resp.reacoes.all())
    denunciantes = [d.hash_denunciante for d in resp.denuncias.all()]
    autor = (resp.autor_exibicao or "").strip() or f"Anônimo #{resp.hash_anonimo[:4].upper()}"
    return {
        "id": str(resp.id),
        "avaliacao_id": str(resp.avaliacao_id or resp.comentario_id),
        "autor": autor,
        "curso": (resp.curso_autor or "").strip() or "Estudante UnB",
        "mencionado_autor": (resp.mencionado_autor or "").strip() or None,
        "texto": (resp.texto or "").strip(),
        "gif_id": (resp.gif_id or "").strip() or None,
        "likes": likes,
        "dislikes": dislikes,
        "editado": bool(resp.editado_em),
        "timestamp": int(resp.criado_em.timestamp() * 1000),
        "_hash_anonimo": resp.hash_anonimo,
        "_reacoes_por_hash": reacoes_por_hash,
        "_denunciantes": denunciantes,
    }


def _hidratar_resposta(snap: dict, hash_usuario: str | None) -> RespostaComentarioOut:
    return RespostaComentarioOut(
        id=snap["id"],
        avaliacao_id=snap["avaliacao_id"],
        autor=snap["autor"],
        curso=snap["curso"],
        mencionado_autor=snap["mencionado_autor"],
        texto=snap["texto"],
        gif_id=snap["gif_id"],
        likes=snap["likes"],
        dislikes=snap["dislikes"],
        minha_reacao=(
            snap["_reacoes_por_hash"].get(hash_usuario) if hash_usuario else None
        ),
        eh_meu=bool(hash_usuario and snap["_hash_anonimo"] == hash_usuario),
        editado=snap["editado"],
        denunciado_por_mim=bool(
            hash_usuario and hash_usuario in snap["_denunciantes"]
        ),
        timestamp=snap["timestamp"],
    )


def _montar_snapshot_comentario_avaliacao(av: Avaliacao) -> dict:
    likes, dislikes, reacoes_por_hash = _montar_reacoes_snapshot(av.reacoes.all())
    denunciantes = [d.hash_denunciante for d in av.denuncias.all()]
    respostas = [_montar_snapshot_resposta(resp) for resp in av.respostas.all()]
    palavra = (av.palavra_percepcao or "").lstrip("#").strip()
    autor = (av.autor_exibicao or "").strip() or f"Anônimo #{av.hash_anonimo[:4].upper()}"
    sem = (av.semestre_cursado or "2026.2").strip()
    return {
        "id": str(av.id),
        "autor": autor,
        "curso": (av.curso_autor or "").strip() or "Estudante UnB",
        "semestre": sem,
        "nota": float(av.nota_didatica or 0),
        "palavra_chave": palavra or None,
        "texto": (av.comentario or "").strip(),
        "gif_id": (av.gif_id or "").strip() or None,
        "likes": likes,
        "dislikes": dislikes,
        "editado": bool(av.editado_em),
        "respostas": respostas,
        "timestamp": int(av.criado_em.timestamp() * 1000),
        "_hash_anonimo": av.hash_anonimo,
        "_reacoes_por_hash": reacoes_por_hash,
        "_denunciantes": denunciantes,
    }


def _montar_snapshot_comentario_turma(com: ComentarioTurma) -> dict:
    likes, dislikes, reacoes_por_hash = _montar_reacoes_snapshot(com.reacoes.all())
    denunciantes = [d.hash_denunciante for d in com.denuncias.all()]
    respostas = [_montar_snapshot_resposta(resp) for resp in com.respostas.all()]
    autor = (com.autor_exibicao or "").strip() or f"Anônimo #{com.hash_anonimo[:4].upper()}"
    return {
        "id": str(com.id),
        "autor": autor,
        "curso": (com.curso_autor or "").strip() or "Estudante UnB",
        "semestre": (com.semestre_cursado or "").strip(),
        "nota": 0.0,
        "palavra_chave": None,
        "texto": (com.texto or "").strip(),
        "gif_id": (com.gif_id or "").strip() or None,
        "likes": likes,
        "dislikes": dislikes,
        "editado": bool(com.editado_em),
        "respostas": respostas,
        "timestamp": int(com.criado_em.timestamp() * 1000),
        "_hash_anonimo": com.hash_anonimo,
        "_reacoes_por_hash": reacoes_por_hash,
        "_denunciantes": denunciantes,
    }


def _hidratar_comentario(snap: dict, hash_usuario: str | None) -> AvaliacaoComentarioOut:
    return AvaliacaoComentarioOut(
        id=snap["id"],
        autor=snap["autor"],
        curso=snap["curso"],
        semestre=snap["semestre"],
        nota=snap["nota"],
        palavra_chave=snap["palavra_chave"],
        texto=snap["texto"],
        gif_id=snap["gif_id"],
        likes=snap["likes"],
        dislikes=snap["dislikes"],
        minha_reacao=(
            snap["_reacoes_por_hash"].get(hash_usuario) if hash_usuario else None
        ),
        eh_meu=bool(hash_usuario and snap["_hash_anonimo"] == hash_usuario),
        editado=snap["editado"],
        denunciado_por_mim=bool(
            hash_usuario and hash_usuario in snap["_denunciantes"]
        ),
        respostas=[
            _hidratar_resposta(r, hash_usuario) for r in snap["respostas"]
        ],
        timestamp=snap["timestamp"],
    )


def _hidratar_resumo_turma(
    snapshot: dict, hash_usuario: str | None
) -> ResumoTurmaAvaliacoesOut:
    return ResumoTurmaAvaliacoesOut(
        total_avaliacoes=snapshot["total_avaliacoes"],
        emoji_principal=snapshot["emoji_principal"],
        emoji_contagens=dict(snapshot["emoji_contagens"]),
        resultados=EstatisticasResultadoOut(**snapshot["resultados"]),
        desfechos_por_semestre=[
            DesfechoSemestreOut(**d) for d in snapshot["desfechos_por_semestre"]
        ],
        indicadores=[
            IndicadorMetodologiaOut(**ind) for ind in snapshot["indicadores"]
        ],
        palavras_chave=list(snapshot["palavras_chave"]),
        comentarios=[
            _hidratar_comentario(c, hash_usuario) for c in snapshot["comentarios"]
        ],
        ja_avaliou=bool(
            hash_usuario and hash_usuario in snapshot["_avaliadores_hashes"]
        ),
    )


def _serializar_resposta(
    resp: RespostaAvaliacao, hash_usuario: str | None
) -> RespostaComentarioOut:
    return _hidratar_resposta(_montar_snapshot_resposta(resp), hash_usuario)


def _serializar_comentario_avaliacao(
    av: Avaliacao, hash_usuario: str | None
) -> AvaliacaoComentarioOut:
    return _hidratar_comentario(_montar_snapshot_comentario_avaliacao(av), hash_usuario)


def _serializar_comentario_turma(
    com: ComentarioTurma, hash_usuario: str | None
) -> AvaliacaoComentarioOut:
    return _hidratar_comentario(_montar_snapshot_comentario_turma(com), hash_usuario)


def _label_dificuldade(media: float) -> str:
    if media >= 4.2:
        return "Muito Alta"
    if media >= 3.2:
        return "Alta"
    if media >= 2.2:
        return "Média"
    return "Baixa"


def _indicadores_base(
    provas_sim: int = 0,
    provas_nao: int = 0,
    material_sim: int = 0,
    material_nao: int = 0,
    chamada_sim: int = 0,
    chamada_desc: int = 0,
    chamada_nao: int = 0,
    monitoria_sim: int = 0,
    monitoria_nao: int = 0,
) -> list[IndicadorMetodologiaOut]:
    return [
        IndicadorMetodologiaOut(
            id="provasCondizentes",
            pergunta="A cobrança nas provas foi condizente com a aula?",
            subtitulo="Alinhamento entre conteúdo e avaliação",
            sim=float(provas_sim),
            nao=float(provas_nao),
        ),
        IndicadorMetodologiaOut(
            id="materialOnline",
            pergunta="Disponibiliza material no Aprender3 ou SIGAA?",
            subtitulo="Slides, listas e bibliografia digital",
            sim=float(material_sim),
            nao=float(material_nao),
        ),
        IndicadorMetodologiaOut(
            id="chamada",
            pergunta="Realiza chamada obrigatória em sala?",
            subtitulo="Controle de presença pelo docente",
            sim=float(chamada_sim),
            nao=float(chamada_nao),
            desconsidera=float(chamada_desc),
        ),
        IndicadorMetodologiaOut(
            id="monitoria",
            pergunta="Tem monitoria ativa para a disciplina?",
            subtitulo="Apoio para dúvidas e listas",
            sim=float(monitoria_sim),
            nao=float(monitoria_nao),
        ),
    ]


def _construir_snapshot_resumo_turma(
    materia_id: UUID,
    professor_slug: str | None = None,
) -> dict:
    qs = (
        Avaliacao.objects.filter(
            materia_id=materia_id,
            status_moderacao=Avaliacao.StatusModeracao.PUBLICADA,
        )
        .prefetch_related("reacoes", "denuncias", "respostas__reacoes", "respostas__denuncias")
        .order_by("-criado_em")
    )
    if professor_slug and professor_slug.strip():
        qs = qs.filter(professor__slug=professor_slug.strip())

    avaliacoes = list(qs)

    emoji_contagens = {e: 0 for e in EMOJIS_SUPORTADOS}
    resultados = {"passei": 0, "tranquei": 0, "reprovei": 0}
    por_semestre: dict[str, dict[str, int]] = defaultdict(
        lambda: {"passei": 0, "tranquei": 0, "reprovei": 0}
    )
    palavras_counter: Counter[str] = Counter()

    provas_sim = provas_nao = 0
    material_sim = material_nao = 0
    chamada_sim = chamada_desc = chamada_nao = 0
    monitoria_sim = monitoria_nao = 0

    avaliadores_hashes: list[str] = []
    comentarios: list[dict] = []

    for av in avaliacoes:
        if av.hash_anonimo:
            avaliadores_hashes.append(av.hash_anonimo)

        emoji = av.emoji_vibe if av.emoji_vibe in emoji_contagens else "😎"
        emoji_contagens[emoji] += 1

        status = av.status_aprovacao if av.status_aprovacao in resultados else "passei"
        resultados[status] += 1

        sem = (av.semestre_cursado or "2026.2").strip()
        por_semestre[sem][status] += 1

        if av.avaliacao_justa is True:
            provas_sim += 1
        elif av.avaliacao_justa is False:
            provas_nao += 1

        if av.material_online is True:
            material_sim += 1
        elif av.material_online is False:
            material_nao += 1

        if av.chamada_status == "sim" or (av.chamada_status == "nao_sei" and av.cobra_presenca is True):
            chamada_sim += 1
        elif av.chamada_status == "desconsidera":
            chamada_desc += 1
        elif av.chamada_status == "nao" or (av.chamada_status == "nao_sei" and av.cobra_presenca is False):
            chamada_nao += 1

        if av.possui_monitoria is True:
            monitoria_sim += 1
        elif av.possui_monitoria is False:
            monitoria_nao += 1

        palavra = (av.palavra_percepcao or "").lstrip("#").strip()
        if palavra:
            palavras_counter[palavra] += 1

        texto = (av.comentario or "").strip()
        gif_id = (av.gif_id or "").strip()
        if texto or gif_id:
            comentarios.append(_montar_snapshot_comentario_avaliacao(av))

    qs_comentarios_livres = (
        ComentarioTurma.objects.filter(
            materia_id=materia_id,
            status_moderacao=Avaliacao.StatusModeracao.PUBLICADA,
        )
        .prefetch_related("reacoes", "denuncias", "respostas__reacoes", "respostas__denuncias")
        .order_by("-criado_em")
    )
    if professor_slug and professor_slug.strip():
        qs_comentarios_livres = qs_comentarios_livres.filter(
            professor__slug=professor_slug.strip()
        )

    for com in qs_comentarios_livres:
        if (com.texto or "").strip() or (com.gif_id or "").strip():
            comentarios.append(_montar_snapshot_comentario_turma(com))

    comentarios.sort(key=lambda c: c["timestamp"], reverse=True)

    total = len(avaliacoes)
    emoji_principal = (
        max(EMOJIS_SUPORTADOS, key=lambda e: emoji_contagens[e]) if total > 0 else "😎"
    )
    desfechos = [
        {
            "semestre": sem,
            "passei": vals["passei"],
            "tranquei": vals["tranquei"],
            "reprovei": vals["reprovei"],
        }
        for sem, vals in sorted(por_semestre.items())
    ]
    indicadores = [
        ind.model_dump()
        for ind in _indicadores_base(
            provas_sim=provas_sim,
            provas_nao=provas_nao,
            material_sim=material_sim,
            material_nao=material_nao,
            chamada_sim=chamada_sim,
            chamada_desc=chamada_desc,
            chamada_nao=chamada_nao,
            monitoria_sim=monitoria_sim,
            monitoria_nao=monitoria_nao,
        )
    ]

    return {
        "total_avaliacoes": total,
        "emoji_principal": emoji_principal,
        "emoji_contagens": emoji_contagens,
        "resultados": resultados,
        "desfechos_por_semestre": desfechos,
        "indicadores": indicadores,
        "palavras_chave": [p for p, _ in palavras_counter.most_common(8)],
        "comentarios": comentarios,
        "_avaliadores_hashes": list(set(avaliadores_hashes)),
    }


def obter_resumo_turma(
    materia_id: UUID,
    professor_slug: str | None = None,
    user=None,
) -> ResumoTurmaAvaliacoesOut:
    cache_key = make_review_turma_cache_key(materia_id, professor_slug)
    snapshot = cache.get(cache_key)
    if snapshot is None:
        snapshot = _construir_snapshot_resumo_turma(materia_id, professor_slug)
        cache.set(cache_key, snapshot, timeout=300)
    hash_usuario = _obter_hash_usuario(user)
    return _hidratar_resumo_turma(snapshot, hash_usuario)


def criar_ou_atualizar_avaliacao(user, payload: CriarAvaliacaoIn) -> CriarAvaliacaoOut:
    from apps.perfil.services import _garantir_perfil_e_carteira

    materia = Materia.objects.filter(id=payload.materia_id).first()
    if materia is None:
        raise NotFoundException("Matéria não encontrada.")

    turma = None
    if payload.turma_id:
        turma = Turma.objects.filter(id=payload.turma_id, materia=materia).first()

    professor = None
    if payload.professor_slug and payload.professor_slug.strip():
        professor = Professor.objects.filter(slug=payload.professor_slug.strip()).first()
    if professor is None and turma is not None:
        professor = (
            turma.professor
            if turma.professor_id is not None
            else turma.professores.first()
        )

    resultado = (payload.resultado or "passei").strip().lower()
    if resultado not in RESULTADOS_VALIDOS:
        resultado = "passei"

    emoji = (payload.emoji or "😎").strip()
    if emoji not in EMOJIS_SUPORTADOS:
        emoji = "😎"

    chamada = (payload.chamada or "nao_sei").strip().lower()
    if chamada not in CHAMADAS_VALIDAS:
        chamada = "nao_sei"

    cobra_presenca = (
        (chamada == "sim") if chamada in ("sim", "nao", "desconsidera") else None
    )
    nota_didatica = max(1, min(5, int(round(payload.nota))))
    if payload.dificuldade is not None:
        nota_dificuldade = max(1, min(5, int(payload.dificuldade)))
    else:
        nota_dificuldade = DIFICULDADE_POR_EMOJI.get(emoji, 3)

    comentario_limpo = (payload.comentario or "").strip()
    gif_id = _normalizar_gif_id(payload.gif_id)
    palavra_limpa = (payload.palavra_percepcao or "").lstrip("#").strip()[:60]
    semestre = (payload.semestre or "2026.2").strip()[:10]

    with transaction.atomic():
        perfil, carteira = _garantir_perfil_e_carteira(user)
        carteira = CarteiraUsuario.objects.select_for_update().get(pk=carteira.pk)
        hash_anonimo = gerar_hash_estudante(perfil.usuario_id)
        autor_exibicao, curso_autor = _identidade_publica(perfil, hash_anonimo)

        existente = Avaliacao.objects.filter(
            hash_anonimo=hash_anonimo,
            materia=materia,
            professor=professor,
        ).first()

        ganho = 0
        mensagem = "Avaliação atualizada com sucesso!"
        atualizada = False

        if existente is None:
            avaliacao = Avaliacao.objects.create(
                materia=materia,
                professor=professor,
                turma=turma,
                semestre_cursado=semestre,
                hash_anonimo=hash_anonimo,
                nota_didatica=nota_didatica,
                nota_dificuldade=nota_dificuldade,
                status_aprovacao=resultado,
                emoji_vibe=emoji,
                cobra_presenca=cobra_presenca,
                avaliacao_justa=payload.provas_condizentes,
                possui_monitoria=payload.monitoria,
                material_online=payload.material_online,
                chamada_status=chamada,
                palavra_percepcao=palavra_limpa,
                autor_exibicao=autor_exibicao,
                curso_autor=curso_autor,
                comentario=comentario_limpo or None,
                gif_id=gif_id,
                status_moderacao=Avaliacao.StatusModeracao.PUBLICADA,
            )
            tem_comentario = len(comentario_limpo) >= 10
            ganho = UNBOOKINS_AVALIACAO + (UNBOOKINS_BONUS_COMENTARIO if tem_comentario else 0)
            carteira.tokens_simulacao += ganho
            carteira.save(update_fields=["tokens_simulacao", "atualizado_em"])

            desc = (
                f"Avaliação + comentário em {materia.codigo_materia}"
                if tem_comentario
                else f"Avaliação em {materia.codigo_materia}"
            )
            TransacaoToken.objects.create(
                carteira=carteira,
                quantidade=ganho,
                operacao=TransacaoToken.OperacaoToken.CREDITO,
                descricao=desc,
            )
            mensagem = (
                f"Você ganhou +{ganho} U$ pela avaliação com comentário!"
                if tem_comentario
                else f"Você ganhou +{ganho} U$ pela avaliação enviada!"
            )
        else:
            atualizada = True
            tinha_texto_ou_gif = bool((existente.comentario or "").strip() or (existente.gif_id or "").strip())
            tinha_comentario = len((existente.comentario or "").strip()) >= 10
            agora_tem_comentario = len(comentario_limpo) >= 10

            if turma is not None:
                existente.turma = turma
            if not payload.apenas_comentario:
                existente.semestre_cursado = semestre
                existente.nota_didatica = nota_didatica
                existente.nota_dificuldade = nota_dificuldade
                existente.status_aprovacao = resultado
                existente.emoji_vibe = emoji
                existente.cobra_presenca = cobra_presenca
                if payload.provas_condizentes is not None:
                    existente.avaliacao_justa = payload.provas_condizentes
                if payload.monitoria is not None:
                    existente.possui_monitoria = payload.monitoria
                if payload.material_online is not None:
                    existente.material_online = payload.material_online
                if chamada != "nao_sei":
                    existente.chamada_status = chamada
                if palavra_limpa:
                    existente.palavra_percepcao = palavra_limpa
            existente.autor_exibicao = autor_exibicao
            existente.curso_autor = curso_autor

            mudou_conteudo = False
            if comentario_limpo and comentario_limpo != (existente.comentario or "").strip():
                existente.comentario = comentario_limpo
                mudou_conteudo = True
            if payload.gif_id is not None and gif_id != (existente.gif_id or ""):
                existente.gif_id = gif_id
                mudou_conteudo = True
            if tinha_texto_ou_gif and mudou_conteudo:
                existente.editado_em = timezone.now()

            existente.save()
            avaliacao = existente

            if not tinha_comentario and agora_tem_comentario:
                ganho = UNBOOKINS_BONUS_COMENTARIO
                carteira.tokens_simulacao += ganho
                carteira.save(update_fields=["tokens_simulacao", "atualizado_em"])
                TransacaoToken.objects.create(
                    carteira=carteira,
                    quantidade=ganho,
                    operacao=TransacaoToken.OperacaoToken.CREDITO,
                    descricao=f"Bônus de comentário em {materia.codigo_materia}",
                )
                mensagem = f"Você ganhou +{ganho} U$ pelo comentário adicionado!"

        saldo = carteira.tokens_simulacao

    invalidate_review_caches(
        materia.id,
        materia_codigo=materia.codigo_materia,
        professor=professor,
    )
    resumo = obter_resumo_turma(
        materia_id=materia.id,
        professor_slug=professor.slug if professor else payload.professor_slug,
        user=user,
    )
    return CriarAvaliacaoOut(
        id=avaliacao.id,
        atualizada=atualizada,
        unbookins_ganhos=ganho,
        saldo_unbookins=saldo,
        mensagem_recompensa=mensagem,
        resumo_turma=resumo,
    )


def criar_comentario_turma(
    user, payload: CriarComentarioIn
) -> AvaliacaoComentarioOut:
    from apps.perfil.services import _garantir_perfil_e_carteira

    materia = Materia.objects.filter(id=payload.materia_id).first()
    if materia is None:
        raise NotFoundException("Matéria não encontrada.")

    turma = None
    if payload.turma_id:
        turma = Turma.objects.filter(id=payload.turma_id, materia=materia).first()

    professor = None
    if payload.professor_slug and payload.professor_slug.strip():
        professor = Professor.objects.filter(slug=payload.professor_slug.strip()).first()
    if professor is None and turma is not None:
        professor = (
            turma.professor
            if turma.professor_id is not None
            else turma.professores.first()
        )

    texto = (payload.texto or "").strip()
    gif_id = _normalizar_gif_id(payload.gif_id)
    if not texto and not gif_id:
        raise UnBookException("Escreva um comentário ou escolha um GIF.", status_code=400)

    perfil, _ = _garantir_perfil_e_carteira(user)
    hash_anonimo = gerar_hash_estudante(perfil.usuario_id)
    autor_exibicao, curso_autor = _identidade_publica(perfil, hash_anonimo)

    com = ComentarioTurma.objects.create(
        materia=materia,
        professor=professor,
        turma=turma,
        semestre_cursado=(payload.semestre or "").strip()[:10],
        hash_anonimo=hash_anonimo,
        autor_exibicao=autor_exibicao,
        curso_autor=curso_autor,
        texto=texto,
        gif_id=gif_id,
        status_moderacao=Avaliacao.StatusModeracao.PUBLICADA,
    )
    invalidate_review_caches(materia.id)
    com = (
        ComentarioTurma.objects.filter(id=com.id)
        .prefetch_related("reacoes", "denuncias", "respostas__reacoes", "respostas__denuncias")
        .first()
    )
    return _serializar_comentario_turma(com, hash_anonimo)


def editar_comentario_avaliacao(
    user, avaliacao_id: UUID, payload: EditarComentarioIn
) -> AvaliacaoComentarioOut:
    from apps.perfil.services import _garantir_perfil_e_carteira

    perfil, _ = _garantir_perfil_e_carteira(user)
    hash_usuario = gerar_hash_estudante(perfil.usuario_id)

    comentario_livre = (
        ComentarioTurma.objects.filter(id=avaliacao_id)
        .prefetch_related("reacoes", "denuncias", "respostas__reacoes", "respostas__denuncias")
        .first()
    )
    if comentario_livre is not None:
        if comentario_livre.hash_anonimo != hash_usuario:
            raise UnBookException("Você só pode editar seu próprio comentário.", status_code=403)
        novo_texto = (
            (payload.texto or "").strip()
            if payload.texto is not None
            else (comentario_livre.texto or "").strip()
        )
        novo_gif = (
            _normalizar_gif_id(payload.gif_id)
            if payload.gif_id is not None
            else (comentario_livre.gif_id or "").strip()
        )
        if not novo_texto and not novo_gif:
            raise UnBookException("Escreva um comentário ou escolha um GIF.", status_code=400)
        comentario_livre.texto = novo_texto
        comentario_livre.gif_id = novo_gif
        comentario_livre.editado_em = timezone.now()
        comentario_livre.save(update_fields=["texto", "gif_id", "editado_em"])
        invalidate_review_caches(comentario_livre.materia_id)
        return _serializar_comentario_turma(comentario_livre, hash_usuario)

    avaliacao = (
        Avaliacao.objects.filter(id=avaliacao_id)
        .prefetch_related("reacoes", "denuncias", "respostas__reacoes", "respostas__denuncias")
        .first()
    )
    if avaliacao is None:
        raise NotFoundException("Comentário não encontrado.")

    if avaliacao.hash_anonimo != hash_usuario:
        raise UnBookException("Você só pode editar seu próprio comentário.", status_code=403)

    novo_texto = (
        (payload.texto or "").strip()
        if payload.texto is not None
        else (avaliacao.comentario or "").strip()
    )
    novo_gif = (
        _normalizar_gif_id(payload.gif_id)
        if payload.gif_id is not None
        else (avaliacao.gif_id or "").strip()
    )
    if not novo_texto and not novo_gif:
        raise UnBookException("Escreva um comentário ou escolha um GIF.", status_code=400)

    avaliacao.comentario = novo_texto or None
    avaliacao.gif_id = novo_gif
    avaliacao.editado_em = timezone.now()
    avaliacao.save(update_fields=["comentario", "gif_id", "editado_em"])
    invalidate_review_caches(avaliacao.materia_id)
    return _serializar_comentario_avaliacao(avaliacao, hash_usuario)


def deletar_comentario_avaliacao(user, avaliacao_id: UUID) -> OkOut:
    """Apaga comentário livre por completo ou limpa apenas texto/GIF de uma avaliação completa."""
    from apps.perfil.services import _garantir_perfil_e_carteira

    perfil, _ = _garantir_perfil_e_carteira(user)
    hash_usuario = gerar_hash_estudante(perfil.usuario_id)

    comentario_livre = ComentarioTurma.objects.filter(id=avaliacao_id).first()
    if comentario_livre is not None:
        if comentario_livre.hash_anonimo != hash_usuario:
            raise UnBookException("Você só pode excluir seu próprio comentário.", status_code=403)
        materia_id = comentario_livre.materia_id
        comentario_livre.delete()
        invalidate_review_caches(materia_id)
        return OkOut(ok=True)

    avaliacao = Avaliacao.objects.filter(id=avaliacao_id).first()
    if avaliacao is None:
        raise NotFoundException("Comentário não encontrado.")

    if avaliacao.hash_anonimo != hash_usuario:
        raise UnBookException("Você só pode excluir seu próprio comentário.", status_code=403)

    avaliacao.comentario = None
    avaliacao.gif_id = ""
    avaliacao.editado_em = None
    avaliacao.save(update_fields=["comentario", "gif_id", "editado_em"])
    invalidate_review_caches(avaliacao.materia_id)
    return OkOut(ok=True)


def reagir_avaliacao(user, avaliacao_id: UUID, tipo: str) -> ReacaoOut:
    from apps.perfil.services import _garantir_perfil_e_carteira

    mapa_tipo = {
        "like": ReacaoAvaliacao.TipoReacao.UPVOTE,
        "upvote": ReacaoAvaliacao.TipoReacao.UPVOTE,
        "dislike": ReacaoAvaliacao.TipoReacao.DOWNVOTE,
        "downvote": ReacaoAvaliacao.TipoReacao.DOWNVOTE,
    }
    tipo_normalizado = mapa_tipo.get((tipo or "").strip().lower())
    if tipo_normalizado is None:
        raise UnBookException("Tipo de reação inválido.", status_code=400)

    perfil, _ = _garantir_perfil_e_carteira(user)
    hash_reator = gerar_hash_estudante(perfil.usuario_id)

    comentario_livre = ComentarioTurma.objects.filter(id=avaliacao_id).first()
    if comentario_livre is not None:
        existente = ReacaoComentario.objects.filter(
            comentario=comentario_livre, hash_reator=hash_reator
        ).first()
        if existente is not None:
            if existente.tipo_reacao == tipo_normalizado:
                existente.delete()
            else:
                existente.tipo_reacao = tipo_normalizado
                existente.save(update_fields=["tipo_reacao"])
        else:
            ReacaoComentario.objects.create(
                comentario=comentario_livre,
                hash_reator=hash_reator,
                tipo_reacao=tipo_normalizado,
            )
        invalidate_review_caches(comentario_livre.materia_id)
        reacoes = list(ReacaoComentario.objects.filter(comentario=comentario_livre))
        likes = sum(1 for r in reacoes if r.tipo_reacao == ReacaoAvaliacao.TipoReacao.UPVOTE)
        dislikes = sum(1 for r in reacoes if r.tipo_reacao == ReacaoAvaliacao.TipoReacao.DOWNVOTE)
        minha = None
        for r in reacoes:
            if r.hash_reator == hash_reator:
                minha = "like" if r.tipo_reacao == ReacaoAvaliacao.TipoReacao.UPVOTE else "dislike"
                break
        return ReacaoOut(likes=likes, dislikes=dislikes, minha_reacao=minha)

    avaliacao = Avaliacao.objects.filter(id=avaliacao_id).first()
    if avaliacao is None:
        raise NotFoundException("Comentário não encontrado.")

    existente = ReacaoAvaliacao.objects.filter(
        avaliacao=avaliacao, hash_reator=hash_reator
    ).first()
    if existente is not None:
        if existente.tipo_reacao == tipo_normalizado:
            existente.delete()
        else:
            existente.tipo_reacao = tipo_normalizado
            existente.save(update_fields=["tipo_reacao"])
    else:
        ReacaoAvaliacao.objects.create(
            avaliacao=avaliacao,
            hash_reator=hash_reator,
            tipo_reacao=tipo_normalizado,
        )

    invalidate_review_caches(avaliacao.materia_id)
    reacoes = list(ReacaoAvaliacao.objects.filter(avaliacao=avaliacao))
    likes = sum(1 for r in reacoes if r.tipo_reacao == ReacaoAvaliacao.TipoReacao.UPVOTE)
    dislikes = sum(1 for r in reacoes if r.tipo_reacao == ReacaoAvaliacao.TipoReacao.DOWNVOTE)
    minha = None
    for r in reacoes:
        if r.hash_reator == hash_reator:
            minha = "like" if r.tipo_reacao == ReacaoAvaliacao.TipoReacao.UPVOTE else "dislike"
            break
    return ReacaoOut(likes=likes, dislikes=dislikes, minha_reacao=minha)


def denunciar_avaliacao(
    user, avaliacao_id: UUID, payload: DenunciarComentarioIn
) -> DenunciaOut:
    from apps.perfil.services import _garantir_perfil_e_carteira

    motivo = _validar_motivo_denuncia(payload.motivo)
    detalhe = (payload.detalhe or "").strip()[:500]

    perfil, _ = _garantir_perfil_e_carteira(user)
    hash_denunciante = gerar_hash_estudante(perfil.usuario_id)

    comentario_livre = ComentarioTurma.objects.filter(id=avaliacao_id).first()
    if comentario_livre is not None:
        if comentario_livre.hash_anonimo == hash_denunciante:
            raise UnBookException("Você não pode denunciar seu próprio comentário.", status_code=400)
        DenunciaComentario.objects.update_or_create(
            avaliacao=None,
            comentario=comentario_livre,
            resposta=None,
            hash_denunciante=hash_denunciante,
            defaults={"motivo": motivo, "detalhe": detalhe},
        )
        invalidate_review_caches(comentario_livre.materia_id)
        return DenunciaOut(ok=True, denunciado_por_mim=True)

    avaliacao = Avaliacao.objects.filter(id=avaliacao_id).first()
    if avaliacao is None:
        raise NotFoundException("Comentário não encontrado.")

    if avaliacao.hash_anonimo == hash_denunciante:
        raise UnBookException("Você não pode denunciar seu próprio comentário.", status_code=400)

    DenunciaComentario.objects.update_or_create(
        avaliacao=avaliacao,
        comentario=None,
        resposta=None,
        hash_denunciante=hash_denunciante,
        defaults={"motivo": motivo, "detalhe": detalhe},
    )
    invalidate_review_caches(avaliacao.materia_id)
    return DenunciaOut(ok=True, denunciado_por_mim=True)


def criar_resposta_avaliacao(
    user, avaliacao_id: UUID, payload: CriarRespostaIn
) -> RespostaComentarioOut:
    from apps.perfil.services import _garantir_perfil_e_carteira

    comentario_livre = ComentarioTurma.objects.filter(id=avaliacao_id).first()
    avaliacao = None if comentario_livre is not None else Avaliacao.objects.filter(id=avaliacao_id).first()
    if comentario_livre is None and avaliacao is None:
        raise NotFoundException("Comentário não encontrado.")

    texto = (payload.texto or "").strip()
    gif_id = _normalizar_gif_id(payload.gif_id)
    if not texto and not gif_id:
        raise UnBookException("Escreva uma resposta ou escolha um GIF.", status_code=400)

    mencionado = (payload.mencionado_autor or "").lstrip("@").strip()[:80]
    perfil, _ = _garantir_perfil_e_carteira(user)
    hash_anonimo = gerar_hash_estudante(perfil.usuario_id)
    autor_exibicao, curso_autor = _identidade_publica(perfil, hash_anonimo)

    resp = RespostaAvaliacao.objects.create(
        avaliacao=avaliacao,
        comentario=comentario_livre,
        mencionado_autor=mencionado,
        hash_anonimo=hash_anonimo,
        autor_exibicao=autor_exibicao,
        curso_autor=curso_autor,
        texto=texto,
        gif_id=gif_id,
    )
    invalidate_review_caches(
        comentario_livre.materia_id if comentario_livre is not None else avaliacao.materia_id
    )
    resp = (
        RespostaAvaliacao.objects.filter(id=resp.id)
        .prefetch_related("reacoes", "denuncias")
        .first()
    )
    return _serializar_resposta(resp, hash_anonimo)


def editar_resposta_avaliacao(
    user, resposta_id: UUID, payload: EditarComentarioIn
) -> RespostaComentarioOut:
    from apps.perfil.services import _garantir_perfil_e_carteira

    resp = (
        RespostaAvaliacao.objects.filter(id=resposta_id)
        .select_related("avaliacao", "comentario")
        .prefetch_related("reacoes", "denuncias")
        .first()
    )
    if resp is None:
        raise NotFoundException("Resposta não encontrada.")

    perfil, _ = _garantir_perfil_e_carteira(user)
    hash_usuario = gerar_hash_estudante(perfil.usuario_id)
    if resp.hash_anonimo != hash_usuario:
        raise UnBookException("Você só pode editar sua própria resposta.", status_code=403)

    novo_texto = (
        (payload.texto or "").strip() if payload.texto is not None else (resp.texto or "").strip()
    )
    novo_gif = (
        _normalizar_gif_id(payload.gif_id)
        if payload.gif_id is not None
        else (resp.gif_id or "").strip()
    )
    if not novo_texto and not novo_gif:
        raise UnBookException("Escreva uma resposta ou escolha um GIF.", status_code=400)

    resp.texto = novo_texto
    resp.gif_id = novo_gif
    resp.editado_em = timezone.now()
    resp.save(update_fields=["texto", "gif_id", "editado_em"])
    materia_id = _materia_id_da_resposta(resp)
    if materia_id:
        invalidate_review_caches(materia_id)
    return _serializar_resposta(resp, hash_usuario)


def deletar_resposta_avaliacao(user, resposta_id: UUID) -> OkOut:
    from apps.perfil.services import _garantir_perfil_e_carteira

    resp = (
        RespostaAvaliacao.objects.filter(id=resposta_id)
        .select_related("avaliacao", "comentario")
        .first()
    )
    if resp is None:
        raise NotFoundException("Resposta não encontrada.")

    perfil, _ = _garantir_perfil_e_carteira(user)
    hash_usuario = gerar_hash_estudante(perfil.usuario_id)
    if resp.hash_anonimo != hash_usuario:
        raise UnBookException("Você só pode excluir sua própria resposta.", status_code=403)

    materia_id = _materia_id_da_resposta(resp)
    resp.delete()
    if materia_id:
        invalidate_review_caches(materia_id)
    return OkOut(ok=True)


def reagir_resposta_avaliacao(user, resposta_id: UUID, tipo: str) -> ReacaoOut:
    from apps.perfil.services import _garantir_perfil_e_carteira

    resp = (
        RespostaAvaliacao.objects.filter(id=resposta_id)
        .select_related("avaliacao", "comentario")
        .first()
    )
    if resp is None:
        raise NotFoundException("Resposta não encontrada.")

    mapa_tipo = {
        "like": ReacaoAvaliacao.TipoReacao.UPVOTE,
        "upvote": ReacaoAvaliacao.TipoReacao.UPVOTE,
        "dislike": ReacaoAvaliacao.TipoReacao.DOWNVOTE,
        "downvote": ReacaoAvaliacao.TipoReacao.DOWNVOTE,
    }
    tipo_normalizado = mapa_tipo.get((tipo or "").strip().lower())
    if tipo_normalizado is None:
        raise UnBookException("Tipo de reação inválido.", status_code=400)

    perfil, _ = _garantir_perfil_e_carteira(user)
    hash_reator = gerar_hash_estudante(perfil.usuario_id)

    existente = ReacaoResposta.objects.filter(
        resposta=resp, hash_reator=hash_reator
    ).first()
    if existente is not None:
        if existente.tipo_reacao == tipo_normalizado:
            existente.delete()
        else:
            existente.tipo_reacao = tipo_normalizado
            existente.save(update_fields=["tipo_reacao"])
    else:
        ReacaoResposta.objects.create(
            resposta=resp,
            hash_reator=hash_reator,
            tipo_reacao=tipo_normalizado,
        )

    materia_id = _materia_id_da_resposta(resp)
    if materia_id:
        invalidate_review_caches(materia_id)

    reacoes = list(ReacaoResposta.objects.filter(resposta=resp))
    likes = sum(1 for r in reacoes if r.tipo_reacao == ReacaoAvaliacao.TipoReacao.UPVOTE)
    dislikes = sum(1 for r in reacoes if r.tipo_reacao == ReacaoAvaliacao.TipoReacao.DOWNVOTE)
    minha = None
    for r in reacoes:
        if r.hash_reator == hash_reator:
            minha = "like" if r.tipo_reacao == ReacaoAvaliacao.TipoReacao.UPVOTE else "dislike"
            break
    return ReacaoOut(likes=likes, dislikes=dislikes, minha_reacao=minha)


def denunciar_resposta_avaliacao(
    user, resposta_id: UUID, payload: DenunciarComentarioIn
) -> DenunciaOut:
    from apps.perfil.services import _garantir_perfil_e_carteira

    resp = (
        RespostaAvaliacao.objects.filter(id=resposta_id)
        .select_related("avaliacao", "comentario")
        .first()
    )
    if resp is None:
        raise NotFoundException("Resposta não encontrada.")

    motivo = _validar_motivo_denuncia(payload.motivo)
    detalhe = (payload.detalhe or "").strip()[:500]

    perfil, _ = _garantir_perfil_e_carteira(user)
    hash_denunciante = gerar_hash_estudante(perfil.usuario_id)
    if resp.hash_anonimo == hash_denunciante:
        raise UnBookException("Você não pode denunciar sua própria resposta.", status_code=400)

    DenunciaComentario.objects.update_or_create(
        avaliacao=None,
        comentario=None,
        resposta=resp,
        hash_denunciante=hash_denunciante,
        defaults={"motivo": motivo, "detalhe": detalhe},
    )
    materia_id = _materia_id_da_resposta(resp)
    if materia_id:
        invalidate_review_caches(materia_id)
    return DenunciaOut(ok=True, denunciado_por_mim=True)


def obter_panorama_materia(materia_id: UUID) -> PanoramaMateriaOut:
    cache_key = make_panorama_cache_key(materia_id)
    cached = cache.get(cache_key)
    if cached is not None:
        return PanoramaMateriaOut(**cached)

    avaliacoes = list(
        Avaliacao.objects.filter(
            materia_id=materia_id,
            status_moderacao=Avaliacao.StatusModeracao.PUBLICADA,
        ).only("nota_didatica", "nota_dificuldade", "status_aprovacao")
    )
    total = len(avaliacoes)
    if total == 0:
        result = PanoramaMateriaOut(total_avaliacoes=0)
    else:
        media_didatica = sum(a.nota_didatica for a in avaliacoes) / total
        media_dificuldade = sum(a.nota_dificuldade for a in avaliacoes) / total
        aprovados = sum(1 for a in avaliacoes if a.status_aprovacao == "passei")
        result = PanoramaMateriaOut(
            total_avaliacoes=total,
            didatico_percentual=round((media_didatica / 5.0) * 100),
            dificuldade_label=_label_dificuldade(media_dificuldade),
            moleza_percentual=round((aprovados / total) * 100),
        )
    cache.set(cache_key, result.model_dump(), timeout=600)
    return result
