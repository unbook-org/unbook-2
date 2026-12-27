"""Critérios 25, 26, 27, 28 e 33 com SQLite e dados fictícios.

A mesma carga contra as tabelas criadas pelo Django: backend/apps/coleta/test_coleta.py.
"""

import json
import uuid
from datetime import date, datetime, timezone
from pathlib import Path

import pytest
from sqlalchemy import create_engine, func, select

from src.coleta.fontes import (
    CAMPOS_EXIGIDOS,
    ChaveDivergenteError,
    DadosReaisBloqueadosError,
    FonteNaoAutorizadaError,
)
from src.coleta.importacao import importar_arquivo, importar_legacy
from src.extractors.generico.importador import Mapeamento
from src.loaders.coleta_loader import FONTES, MENSAGENS, METADATA, OPINIOES, SUPRESSOES
from src.privacidade.catalogo_nomes import CatalogoNomes
from src.privacidade.chaves import ChaveColeta

CHAVE = ChaveColeta(b"chave-ficticia-de-teste-com-32-bytes")
MAPA = Mapeamento(texto="texto", autor="autor", publicado_em="data", semestre="semestre")
LINHAS = [
    {"texto": "Prova justa", "autor": "Ana Ficticia", "data": "2026-01-02", "semestre": "2024/2"},
    {"texto": "Prova justa", "autor": "Bia Ficticia", "data": "2026-01-02", "semestre": ""},
    {"texto": "Prova justa", "autor": "Bia Ficticia", "data": "2026-01-02", "semestre": ""},
]


@pytest.fixture
def engine():
    motor = create_engine("sqlite://")
    METADATA.create_all(motor)
    yield motor
    motor.dispose()


def _fonte(engine, **campos) -> uuid.UUID:
    base = {
        "id": uuid.uuid4(),
        "plataforma": "generico",
        "identificador": "ficticia",
        "metodo": "arquivo",
        "autorizado_por": "Responsavel Ficticio",
        "autorizado_em": date(2026, 1, 1),
        "autorizacao_referencia": "ata-ficticia",
        "retencao_texto_dias": 90,
        "retencao_derivados_dias": 180,
        "ativa": True,
        "criada_em": datetime(2026, 1, 1, tzinfo=timezone.utc),
    }
    with engine.begin() as conn:
        conn.execute(FONTES.insert().values(**(base | campos)))
    return base["id"]


def _arquivo(tmp_path: Path, linhas=LINHAS) -> Path:
    caminho = tmp_path / "relatos.json"
    caminho.write_text(json.dumps(linhas), encoding="utf-8")
    return caminho


def _importar(engine, fonte_id, arquivo, chave=CHAVE, mapa=MAPA):
    return importar_arquivo(engine, fonte_id, arquivo, mapa, chave, CatalogoNomes())


def _total(engine, tabela) -> int:
    with engine.connect() as conn:
        return conn.scalar(select(func.count()).select_from(tabela))


def test_importar_duas_vezes_nao_duplica(engine, tmp_path):
    fonte, arquivo = _fonte(engine), _arquivo(tmp_path)

    primeira = _importar(engine, fonte, arquivo)
    segunda = _importar(engine, fonte, _arquivo(tmp_path))

    assert (primeira["novas"], primeira["duplicadas"]) == (3, 0)
    assert (segunda["novas"], segunda["duplicadas"]) == (0, 3)
    assert _total(engine, MENSAGENS) == _total(engine, OPINIOES) == 3


@pytest.mark.parametrize("campo", CAMPOS_EXIGIDOS)
def test_fonte_incompleta_e_recusada_antes_de_abrir_o_arquivo(engine, tmp_path, campo):
    fonte = _fonte(engine, **{campo: None})

    with pytest.raises(FonteNaoAutorizadaError) as erro:
        _importar(engine, fonte, tmp_path / "nao-existe.json")

    assert erro.value.faltando == [campo]


@pytest.mark.parametrize("campos, falta", [({"ativa": False}, "ativa"), (None, "cadastro")])
def test_fonte_inativa_ou_ausente_e_recusada(engine, tmp_path, campos, falta):
    fonte = uuid.uuid4() if campos is None else _fonte(engine, **campos)

    with pytest.raises(FonteNaoAutorizadaError) as erro:
        _importar(engine, fonte, tmp_path / "nao-existe.json")

    assert falta in erro.value.faltando
    assert _total(engine, MENSAGENS) == 0


@pytest.mark.parametrize("valor", [None, "", "false", "1", "sim"])
def test_dados_reais_bloqueados_sem_declaracao_de_ficticios(
    engine, tmp_path, monkeypatch, valor
):
    """Pendência S2: a limpeza tem limite conhecido, então só dados fictícios gravam."""
    if valor is None:
        monkeypatch.delenv("COLETA_DADOS_FICTICIOS", raising=False)
    else:
        monkeypatch.setenv("COLETA_DADOS_FICTICIOS", valor)
    fonte, arquivo = _fonte(engine), _arquivo(tmp_path)

    with pytest.raises(DadosReaisBloqueadosError):
        _importar(engine, fonte, arquivo)

    assert _total(engine, MENSAGENS) == _total(engine, OPINIOES) == 0
    assert arquivo.exists()  # recusa antes de abrir: nada processado nem apagado
    with engine.connect() as conn:
        assert conn.scalar(select(FONTES.c.chave_impressao)) in (None, "")


def test_tudo_nasce_em_revisao_sem_dado_pessoal(engine, tmp_path):
    linhas = [LINHAS[0] | {"texto": "Ana Ficticia: falei com 61 99999-1234"}]

    _importar(engine, _fonte(engine), _arquivo(tmp_path, linhas))

    with engine.connect() as conn:
        opiniao = conn.execute(select(OPINIOES)).mappings().one()
        mensagem = conn.execute(select(MENSAGENS)).mappings().one()
    assert opiniao["status_moderacao"] == "em_revisao"
    assert opiniao["status_vinculo"] == "pendente"
    assert opiniao["semestre"] == "2024.2"
    assert mensagem["texto_limpo"] == "[PESSOA]: falei com [TELEFONE]"
    assert "Ana" not in str(dict(mensagem))


def test_nomes_soltos_nao_chegam_ao_banco_em_disco(tmp_path):
    caminho = tmp_path / "coleta.sqlite3"
    motor = create_engine(f"sqlite:///{caminho.as_posix()}")
    textos = [
        "a beatriz e o joão me ajudaram na lista",
        "Fiz com Kaique e Larissa. Thiago desistiu",
        "o vinicius cobra presença; a malu faltou",
    ]
    linhas = [LINHAS[0] | {"texto": texto} for texto in textos]
    try:
        METADATA.create_all(motor)
        fonte = _fonte(motor)
        arquivo = _arquivo(tmp_path, linhas)
        catalogo = CatalogoNomes(professores=["Vinicius de Carvalho Ficticio"])

        resultado = importar_arquivo(motor, fonte, arquivo, MAPA, CHAVE, catalogo)

        assert resultado["novas"] == len(textos)
    finally:
        motor.dispose()

    # Reabre o banco em disco: verifica o que foi confirmado pela transação.
    motor = create_engine(f"sqlite:///{caminho.as_posix()}")
    try:
        with motor.connect() as conn:
            mensagens = conn.execute(select(MENSAGENS)).mappings().all()
            opinioes = conn.execute(select(OPINIOES)).mappings().all()
    finally:
        motor.dispose()

    assert len(mensagens) == len(opinioes) == len(textos)
    assert all(m["requer_atencao"] for m in mensagens)
    assert all("[PESSOA]" in m["texto_limpo"] for m in mensagens)
    assert all(o["status_moderacao"] == "em_revisao" for o in opinioes)
    persistido = json.dumps(
        [dict(m) for m in mensagens] + [dict(o) for o in opinioes],
        ensure_ascii=False,
        default=str,
    ).casefold()
    for nome in ("beatriz", "joão", "kaique", "larissa", "thiago", "vinicius", "malu"):
        assert nome not in persistido


def test_chave_diferente_e_recusada(engine, tmp_path):
    fonte, arquivo = _fonte(engine), _arquivo(tmp_path)
    _importar(engine, fonte, arquivo)
    arquivo = _arquivo(tmp_path)

    with pytest.raises(ChaveDivergenteError):
        _importar(engine, fonte, arquivo, chave=ChaveColeta(b"outra-chave-ficticia-com-32-bytes!"))

    assert _total(engine, MENSAGENS) == 3
    assert arquivo.exists()  # carga recusada não apaga a entrada


def test_mensagem_suprimida_nao_volta(engine, tmp_path):
    fonte, arquivo = _fonte(engine), _arquivo(tmp_path, LINHAS[:1])
    _importar(engine, fonte, arquivo)
    with engine.begin() as conn:
        removida = conn.scalar(select(MENSAGENS.c.id_externo_hash))
        conn.execute(OPINIOES.delete())
        conn.execute(MENSAGENS.delete())
        conn.execute(
            SUPRESSOES.insert().values(
                id=uuid.uuid4(),
                fonte_id=fonte,
                id_externo_hash=removida,
                motivo="remocao_solicitada",
                criada_em=datetime.now(timezone.utc),
            )
        )

    assert _importar(engine, fonte, _arquivo(tmp_path, LINHAS[:1]))["suprimidas"] == 1
    assert _total(engine, MENSAGENS) == 0


def test_arquivo_importado_e_apagado(engine, tmp_path):
    arquivo = _arquivo(tmp_path)

    _importar(engine, _fonte(engine), arquivo)

    assert not arquivo.exists()


@pytest.mark.parametrize(
    "novo_texto, texto_gravado, status, contagem",
    [
        ("Prova dificil", "Prova dificil", "em_revisao", "atualizadas"),
        ("Tenho depressão e a prova piorou", None, "rejeitada", "removidas"),
        ("", None, "rejeitada", "removidas"),
    ],
)
def test_mensagem_editada_nao_mantem_o_texto_antigo(
    engine, tmp_path, novo_texto, texto_gravado, status, contagem
):
    mapa = Mapeamento(texto="texto", id_externo="id")
    fonte = _fonte(engine)
    linha = {"id": "1", "texto": "Prova justa"}
    _importar(engine, fonte, _arquivo(tmp_path, [linha]), mapa=mapa)
    with engine.begin() as conn:
        conn.execute(OPINIOES.update().values(status_moderacao="aprovada"))

    editada = _arquivo(tmp_path, [linha | {"texto": novo_texto}])
    resultado = _importar(engine, fonte, editada, mapa=mapa)

    with engine.connect() as conn:
        mensagem = conn.execute(select(MENSAGENS)).mappings().one()
        opiniao = conn.execute(select(OPINIOES)).mappings().one()
    assert resultado[contagem] == 1
    assert mensagem["texto_limpo"] == texto_gravado
    assert opiniao["status_moderacao"] == status


def test_legacy_chega_a_fila_de_revisao(engine, tmp_path):
    arquivo = tmp_path / "formulario.csv"
    conteudo = (
        "Disciplina (código),Professor,Feedback,Semestre,Qual a didática?\n"
        "MAT0025 - CALCULO 1,Carlos Ficticio,"
        "Provas justas e boa aula. Falar no 61 99999-1234,2024/2,8\n"
    )
    arquivo.write_text(conteudo, encoding="utf-8")
    fonte = _fonte(engine, plataforma="legacy")

    primeira = importar_legacy(engine, fonte, arquivo, CHAVE, CatalogoNomes())
    assert not arquivo.exists()
    arquivo.write_text(conteudo, encoding="utf-8")
    segunda = importar_legacy(engine, fonte, arquivo, CHAVE, CatalogoNomes())

    with engine.connect() as conn:
        mensagem = conn.execute(select(MENSAGENS)).mappings().one()
        opiniao = conn.execute(select(OPINIOES)).mappings().one()
    assert (primeira["novas"], segunda["duplicadas"]) == (1, 1)
    assert opiniao["status_moderacao"] == "em_revisao"
    assert opiniao["origem"] == "formulario"
    assert opiniao["materia_mencionada"] == "MAT0025"
    assert opiniao["semestre"] == "2024.2"
    assert mensagem["metadados"]["didatica_0_10"] == 8
    assert "99999" not in mensagem["texto_limpo"]


def test_coluna_de_autor_errada_nao_grava_nada(engine, tmp_path):
    with pytest.raises(ValueError, match="autr"):
        _importar(
            engine,
            _fonte(engine),
            _arquivo(tmp_path),
            mapa=Mapeamento(texto="texto", autor="autr"),
        )

    assert _total(engine, MENSAGENS) == 0
