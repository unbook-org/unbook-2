"""Grava mensagens já limpas nas tabelas do app Django `coleta`.

O pipeline insere e substitui texto editado; apagar linhas é tarefa do Django. As colunas abaixo são comparadas com
os modelos em backend/apps/coleta/test_coleta.py.
"""

import uuid
from collections import Counter
from collections.abc import Sequence
from datetime import datetime, timedelta, timezone

from sqlalchemy import (
    JSON,
    Boolean,
    Column,
    Date,
    DateTime,
    Integer,
    MetaData,
    Numeric,
    SmallInteger,
    String,
    Table,
    Text,
    UniqueConstraint,
    Uuid,
    select,
)
from sqlalchemy.dialects import postgresql, sqlite
from sqlalchemy.engine import Connection

from src.coleta.fontes import FonteAutorizada
from src.contratos.mensagens import MensagemLimpa

METADATA = MetaData()


def _coluna(nome: str, tipo, nula: bool = False) -> Column:
    return Column(nome, tipo, primary_key=nome == "id", nullable=nula)


FONTES = Table(
    "coleta_fontes",
    METADATA,
    _coluna("id", Uuid),
    _coluna("plataforma", String(20)),
    _coluna("identificador", String(200)),
    _coluna("metodo", String(30)),
    _coluna("autorizado_por", String(150), True),
    _coluna("autorizado_em", Date, True),
    _coluna("autorizacao_referencia", String(200), True),
    _coluna("retencao_texto_dias", Integer, True),
    _coluna("retencao_derivados_dias", Integer, True),
    _coluna("chave_impressao", String(16), True),
    _coluna("ativa", Boolean),
    _coluna("criada_em", DateTime(timezone=True)),
    _coluna("expurgada_em", DateTime(timezone=True), True),
)

MENSAGENS = Table(
    "coleta_mensagens",
    METADATA,
    _coluna("id", Uuid),
    _coluna("fonte_id", Uuid),
    _coluna("execucao_id", Uuid, True),
    _coluna("pai_id", Uuid, True),
    _coluna("id_externo_hash", String(64)),
    _coluna("autor_hash", String(64), True),
    _coluna("texto_limpo", Text, True),
    _coluna("conteudo_hash", String(64)),
    _coluna("metadados", JSON),
    _coluna("publicado_em", DateTime(timezone=True), True),
    _coluna("precisao_data", String(12)),
    _coluna("requer_atencao", Boolean),
    _coluna("coletado_em", DateTime(timezone=True)),
    _coluna("texto_expira_em", DateTime(timezone=True)),
    _coluna("derivados_expiram_em", DateTime(timezone=True)),
    UniqueConstraint("fonte_id", "id_externo_hash"),
)

SUPRESSOES = Table(
    "coleta_supressoes",
    METADATA,
    _coluna("id", Uuid),
    _coluna("fonte_id", Uuid),
    _coluna("id_externo_hash", String(64)),
    _coluna("motivo", String(20)),
    _coluna("criada_em", DateTime(timezone=True)),
    UniqueConstraint("fonte_id", "id_externo_hash"),
)

OPINIOES = Table(
    "opinioes_extraidas",
    METADATA,
    _coluna("id", Uuid),
    _coluna("mensagem_id", Uuid),
    _coluna("ordem", SmallInteger),
    _coluna("origem", String(12)),
    _coluna("materia_mencionada", String(200), True),
    _coluna("professor_mencionado", String(200), True),
    _coluna("materia_id", Uuid, True),
    _coluna("professor_id", Uuid, True),
    _coluna("turma_id", Uuid, True),
    _coluna("semestre", String(10), True),
    _coluna("relato_em_primeira_mao", Boolean, True),
    _coluna("contem_acusacao_grave", Boolean),
    _coluna("confianca", Numeric(4, 3), True),
    _coluna("status_vinculo", String(12)),
    _coluna("metodo_vinculo", String(20), True),
    _coluna("status_moderacao", String(12)),
    _coluna("modelo", String(100), True),
    _coluna("versao_prompt", String(50), True),
    _coluna("criada_em", DateTime(timezone=True)),
    _coluna("moderada_em", DateTime(timezone=True), True),
    UniqueConstraint("mensagem_id", "ordem"),
)


def _substituir_texto(
    conn: Connection, fonte_id: uuid.UUID, id_externo_hash: str, valores: dict, opiniao: dict
) -> bool:
    """Troca o texto de uma mensagem já gravada e devolve a opinião à revisão.

    Retorna False se não há mensagem ou se o conteúdo é o mesmo.
    """
    mensagem_id = conn.scalar(
        select(MENSAGENS.c.id).where(
            MENSAGENS.c.fonte_id == fonte_id,
            MENSAGENS.c.id_externo_hash == id_externo_hash,
            MENSAGENS.c.conteudo_hash != valores["conteudo_hash"],
        )
    )
    if mensagem_id is None:
        return False
    conn.execute(MENSAGENS.update().where(MENSAGENS.c.id == mensagem_id).values(**valores))
    # O vínculo e a moderação valiam para o texto antigo.
    conn.execute(
        OPINIOES.update()
        .where(OPINIOES.c.mensagem_id == mensagem_id)
        .values(
            materia_id=None,
            professor_id=None,
            turma_id=None,
            status_vinculo="pendente",
            metodo_vinculo=None,
            moderada_em=None,
            **opiniao,
        )
    )
    return True


def carregar_lote(
    conn: Connection,
    fonte: FonteAutorizada,
    mensagens: Sequence[MensagemLimpa],
    ids_descartados: Sequence[str] = (),
) -> Counter[str]:
    """Insere mensagens novas, cada uma com uma opinião `em_revisao`.

    Reimportar não cria linha; mensagem editada substitui o texto antigo. Se a edição
    foi descartada pela limpeza (`ids_descartados`), o texto antigo é apagado.
    A transação é de quem chama.
    """
    inserir = {"postgresql": postgresql.insert, "sqlite": sqlite.insert}[conn.dialect.name]
    suprimidas = set(
        conn.scalars(
            select(SUPRESSOES.c.id_externo_hash).where(SUPRESSOES.c.fonte_id == fonte.id)
        )
    )
    agora = datetime.now(timezone.utc)
    contagens: Counter[str] = Counter(novas=0, duplicadas=0, suprimidas=0)
    for id_hash in ids_descartados:
        # conteudo_hash vazio: qualquer versão futura volta a ser gravada.
        contagens["removidas"] += _substituir_texto(
            conn,
            fonte.id,
            id_hash,
            {"texto_limpo": None, "conteudo_hash": "", "metadados": {}},
            {
                "materia_mencionada": None,
                "professor_mencionado": None,
                "semestre": None,
                "status_moderacao": "rejeitada",
            },
        )
    for m in mensagens:
        if m.id_externo_hash in suprimidas:
            contagens["suprimidas"] += 1
            continue
        conteudo = {
            "autor_hash": m.autor_hash,
            "texto_limpo": m.texto_limpo,
            "conteudo_hash": m.conteudo_hash,
            "metadados": m.metadados,
            "publicado_em": m.publicado_em,
            "precisao_data": m.precisao_data,
            "requer_atencao": m.requer_atencao,
        }
        mencoes = {
            "materia_mencionada": (m.materia_mencionada or "")[:200] or None,
            "professor_mencionado": (m.professor_mencionado or "")[:200] or None,
            "semestre": m.semestre,
            "status_moderacao": "em_revisao",
        }
        mensagem_id = conn.execute(
            inserir(MENSAGENS)
            .values(
                id=uuid.uuid4(),
                fonte_id=fonte.id,
                id_externo_hash=m.id_externo_hash,
                **conteudo,
                coletado_em=agora,
                texto_expira_em=agora + timedelta(days=fonte.retencao_texto_dias),
                derivados_expiram_em=agora + timedelta(days=fonte.retencao_derivados_dias),
            )
            .on_conflict_do_nothing(index_elements=["fonte_id", "id_externo_hash"])
            .returning(MENSAGENS.c.id)
        ).scalar_one_or_none()
        if mensagem_id is None:
            editada = _substituir_texto(conn, fonte.id, m.id_externo_hash, conteudo, mencoes)
            contagens["atualizadas" if editada else "duplicadas"] += 1
            continue
        conn.execute(
            OPINIOES.insert().values(
                id=uuid.uuid4(),
                mensagem_id=mensagem_id,
                ordem=0,
                origem="formulario" if fonte.plataforma == "legacy" else "importador",
                **mencoes,
                contem_acusacao_grave=False,
                status_vinculo="pendente",
                criada_em=agora,
            )
        )
        contagens["novas"] += 1
    return contagens
