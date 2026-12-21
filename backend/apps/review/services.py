from collections import Counter, defaultdict
import hashlib
import hmac
from uuid import UUID

from catalog.models import Materia, Professor, Turma
from django.conf import settings
from django.db import transaction
from perfil.models import CarteiraUsuario, PerfilEstudante, TransacaoToken
from review.models import Avaliacao, ReacaoAvaliacao

from apps.core.exceptions import NotFoundException, UnBookException
from apps.review.schemas import (
    AvaliacaoComentarioOut,
    CriarAvaliacaoIn,
    CriarAvaliacaoOut,
    DesfechoSemestreOut,
    EstatisticasResultadoOut,
    IndicadorMetodologiaOut,
    PanoramaMateriaOut,
    ReacaoOut,
    ResumoTurmaAvaliacoesOut,
)

EMOJIS_SUPORTADOS = ("😎", "🙂", "🤔", "🫠", "🥱", "😠")
RESULTADOS_VALIDOS = ("passei", "tranquei", "reprovei")
CHAMADAS_VALIDAS = ("nao", "desconsidera", "sim", "nao_sei")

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
    perfil = PerfilEstudante.objects.filter(user=user).only("usuario_id").first()
    if perfil is None:
        return None
    return gerar_hash_estudante(perfil.usuario_id)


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


def obter_resumo_turma(
    materia_id: UUID,
    professor_slug: str | None = None,
    user=None,
) -> ResumoTurmaAvaliacoesOut:
    qs = (
        Avaliacao.objects.filter(
            materia_id=materia_id,
            status_moderacao=Avaliacao.StatusModeracao.PUBLICADA,
        )
        .prefetch_related("reacoes")
        .order_by("-criado_em")
    )
    if professor_slug and professor_slug.strip():
        qs = qs.filter(professor__slug=professor_slug.strip())

    avaliacoes = list(qs)
    hash_usuario = _obter_hash_usuario(user)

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

    ja_avaliou = False
    comentarios: list[AvaliacaoComentarioOut] = []

    for av in avaliacoes:
        if hash_usuario and av.hash_anonimo == hash_usuario:
            ja_avaliou = True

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
        if texto:
            reacoes = list(av.reacoes.all())
            likes = sum(1 for r in reacoes if r.tipo_reacao == ReacaoAvaliacao.TipoReacao.UPVOTE)
            dislikes = sum(1 for r in reacoes if r.tipo_reacao == ReacaoAvaliacao.TipoReacao.DOWNVOTE)
            minha_reacao = None
            if hash_usuario:
                for r in reacoes:
                    if r.hash_reator == hash_usuario:
                        if r.tipo_reacao == ReacaoAvaliacao.TipoReacao.UPVOTE:
                            minha_reacao = "like"
                        elif r.tipo_reacao == ReacaoAvaliacao.TipoReacao.DOWNVOTE:
                            minha_reacao = "dislike"
                        break

            autor = (av.autor_exibicao or "").strip() or f"Anônimo #{av.hash_anonimo[:4].upper()}"
            comentarios.append(
                AvaliacaoComentarioOut(
                    id=av.id,
                    autor=autor,
                    curso=(av.curso_autor or "").strip() or "Estudante UnB",
                    semestre=sem,
                    nota=float(av.nota_didatica or 0),
                    palavra_chave=palavra or None,
                    texto=texto,
                    likes=likes,
                    dislikes=dislikes,
                    minha_reacao=minha_reacao,
                    timestamp=int(av.criado_em.timestamp() * 1000),
                )
            )

    total = len(avaliacoes)
    emoji_principal = (
        max(EMOJIS_SUPORTADOS, key=lambda e: emoji_contagens[e]) if total > 0 else "😎"
    )
    desfechos = [
        DesfechoSemestreOut(
            semestre=sem,
            passei=vals["passei"],
            tranquei=vals["tranquei"],
            reprovei=vals["reprovei"],
        )
        for sem, vals in sorted(por_semestre.items())
    ]

    return ResumoTurmaAvaliacoesOut(
        total_avaliacoes=total,
        emoji_principal=emoji_principal,
        emoji_contagens=emoji_contagens,
        resultados=EstatisticasResultadoOut(**resultados),
        desfechos_por_semestre=desfechos,
        indicadores=_indicadores_base(
            provas_sim=provas_sim,
            provas_nao=provas_nao,
            material_sim=material_sim,
            material_nao=material_nao,
            chamada_sim=chamada_sim,
            chamada_desc=chamada_desc,
            chamada_nao=chamada_nao,
            monitoria_sim=monitoria_sim,
            monitoria_nao=monitoria_nao,
        ),
        palavras_chave=[p for p, _ in palavras_counter.most_common(8)],
        comentarios=comentarios,
        ja_avaliou=ja_avaliou,
    )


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
    if professor is None and turma is not None and turma.professor_id is not None:
        professor = turma.professor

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
    palavra_limpa = (payload.palavra_percepcao or "").lstrip("#").strip()[:60]
    semestre = (payload.semestre or "2026.2").strip()[:10]

    with transaction.atomic():
        perfil, carteira = _garantir_perfil_e_carteira(user)
        carteira = CarteiraUsuario.objects.select_for_update().get(pk=carteira.pk)
        hash_anonimo = gerar_hash_estudante(perfil.usuario_id)

        autor_exibicao = (
            f"Anônimo #{hash_anonimo[:4].upper()}"
            if perfil.perfil_privado
            else perfil.apelido_anonimo
        )
        curso_autor = (
            perfil.curso_nome.strip()[:120]
            if (perfil.exibir_curso_avaliacoes and (perfil.curso_nome or "").strip())
            else ""
        )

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
                autor_exibicao=autor_exibicao[:80],
                curso_autor=curso_autor,
                comentario=comentario_limpo or None,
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
            tinha_comentario = len((existente.comentario or "").strip()) >= 10
            agora_tem_comentario = len(comentario_limpo) >= 10

            if turma is not None:
                existente.turma = turma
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
            existente.autor_exibicao = autor_exibicao[:80]
            existente.curso_autor = curso_autor
            if comentario_limpo:
                existente.comentario = comentario_limpo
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


def reagir_avaliacao(user, avaliacao_id: UUID, tipo: str) -> ReacaoOut:
    from apps.perfil.services import _garantir_perfil_e_carteira

    avaliacao = Avaliacao.objects.filter(id=avaliacao_id).first()
    if avaliacao is None:
        raise NotFoundException("Avaliação não encontrada.")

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

    reacoes = list(ReacaoAvaliacao.objects.filter(avaliacao=avaliacao))
    likes = sum(1 for r in reacoes if r.tipo_reacao == ReacaoAvaliacao.TipoReacao.UPVOTE)
    dislikes = sum(1 for r in reacoes if r.tipo_reacao == ReacaoAvaliacao.TipoReacao.DOWNVOTE)
    minha = None
    for r in reacoes:
        if r.hash_reator == hash_reator:
            minha = "like" if r.tipo_reacao == ReacaoAvaliacao.TipoReacao.UPVOTE else "dislike"
            break
    return ReacaoOut(likes=likes, dislikes=dislikes, minha_reacao=minha)


def obter_panorama_materia(materia_id: UUID) -> PanoramaMateriaOut:
    avaliacoes = list(
        Avaliacao.objects.filter(
            materia_id=materia_id,
            status_moderacao=Avaliacao.StatusModeracao.PUBLICADA,
        ).only("nota_didatica", "nota_dificuldade", "status_aprovacao")
    )
    total = len(avaliacoes)
    if total == 0:
        return PanoramaMateriaOut(total_avaliacoes=0)

    media_didatica = sum(a.nota_didatica for a in avaliacoes) / total
    media_dificuldade = sum(a.nota_dificuldade for a in avaliacoes) / total
    aprovados = sum(1 for a in avaliacoes if a.status_aprovacao == "passei")

    return PanoramaMateriaOut(
        total_avaliacoes=total,
        didatico_percentual=round((media_didatica / 5.0) * 100),
        dificuldade_label=_label_dificuldade(media_dificuldade),
        moleza_percentual=round((aprovados / total) * 100),
    )
