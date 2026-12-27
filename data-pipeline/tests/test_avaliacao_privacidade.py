"""Medição do critério S2 (zero vazamento) com amostras fictícias, sem rede."""

import json

import pytest

from src.privacidade.avaliacao import (
    MINIMO_DE_AMOSTRAS,
    AmostraRotulada,
    AvaliacaoReprovadaError,
    RelatorioVazamento,
    carregar_amostras,
    exigir_avaliacao_aprovada,
    main,
    medir_vazamento,
)
from src.coleta.fontes import (
    VARIAVEL_FICTICIOS,
    DadosReaisBloqueadosError,
    exigir_somente_dados_ficticios,
)
from src.privacidade.catalogo_nomes import VARIAVEL_LISTA_NOMES, CatalogoNomes
from src.privacidade.limpeza import limpar_texto

CATALOGO = CatalogoNomes(
    professores=["Vinicius de Carvalho Ficticio"], termos=["Psicologia da Religião"]
)

# Nomes inventados. Os dois últimos são o resíduo conhecido do anexo S2.
AMOSTRAS = [
    AmostraRotulada("Odilon é ótimo", ("odilon",)),
    AmostraRotulada("estudei com odilon", ("odilon",)),
    AmostraRotulada("achei o gervásio ótimo, valeu clodoaldo", ("gervasio", "clodoaldo")),
    AmostraRotulada("fui com odilon na monitoria", ("odilon",)),
    AmostraRotulada("peguei com a jurema em 2023.2", ("jurema",)),
    AmostraRotulada("carla silva faltou", ("carla silva",), frozenset({"Carla Inventada"})),
    AmostraRotulada("O prof Vinicius de Carvalho Ficticio explica bem", ()),
    AmostraRotulada("valeu a pena", ()),
    # Resíduo do ciclo 27, coberto no ciclo 28 pela pista de complemento de aula.
    AmostraRotulada("tive aula com odilon", ("odilon",)),
    AmostraRotulada("gosto do jeito do odilon", ("odilon",)),
    # Resíduo do ciclo 28, coberto no ciclo 35 (verbo de aula e verbo de afeto).
    AmostraRotulada("odilon explica bem", ("odilon",)),
    AmostraRotulada("gosto muito do odilon", ("odilon",)),
    AmostraRotulada("o melhor é odilon", ("odilon",)),
    AmostraRotulada("recomendaram odilon pra mim", ("odilon",)),
]
RESIDUO_CONHECIDO = {"o melhor é odilon", "recomendaram odilon pra mim"}


def test_medicao_aponta_exatamente_o_residuo_conhecido():
    relatorio = medir_vazamento(AMOSTRAS, CATALOGO)

    assert relatorio.total == len(AMOSTRAS)
    # Se o resíduo crescer ou diminuir, atualize limpeza.py, o xfail e o anexo S2.
    assert {AMOSTRAS[i].texto for i in relatorio.vazamentos} == RESIDUO_CONHECIDO
    assert not relatorio.zero_vazamento


def _catalogo_com_lista(nomes: list[str]) -> CatalogoNomes:
    return CatalogoNomes(
        professores=["Vinicius de Carvalho Ficticio"],
        termos=["Psicologia da Religião"],
        nomes_de_pessoas=nomes,
    )


def test_s2_com_lista_de_nomes_zera_o_vazamento_do_conjunto():
    # Valida a abordagem por lista (ciclo 31) pela própria métrica S2, não só por casos
    # soltos. Lista fictícia com os nomes das amostras: prova o mecanismo, não a
    # cobertura de uma lista real.
    catalogo = _catalogo_com_lista(["odilon", "gervasio", "clodoaldo", "jurema", "carla"])

    relatorio = medir_vazamento(AMOSTRAS, catalogo)

    assert relatorio.total == len(AMOSTRAS)
    assert relatorio.zero_vazamento
    # Mesmo sem vazamento, 12 amostras não bastam: o S2 exige o conjunto rotulado.
    with pytest.raises(AvaliacaoReprovadaError, match="mínimo"):
        exigir_avaliacao_aprovada(relatorio)


def test_s2_com_lista_nao_preserva_professor_nem_texto_sem_nome():
    catalogo = _catalogo_com_lista(["odilon", "vinicius"])
    textos = {"O prof Vinicius de Carvalho Ficticio explica bem", "valeu a pena"}

    for texto in textos:
        assert limpar_texto(texto, frozenset(), catalogo).texto == texto


def test_s2_com_lista_ainda_vaza_nome_fora_da_lista():
    # Limite da abordagem: só cobre o que a lista contém. Por isso a liberação de dados
    # reais continua exigindo o conjunto rotulado com nomes que não vieram da lista.
    catalogo = _catalogo_com_lista(["odilon"])
    amostras = [
        AmostraRotulada("o melhor é odilon", ("odilon",)),
        AmostraRotulada("o melhor é deoclécio", ("deoclecio",)),
    ]

    assert medir_vazamento(amostras, catalogo).vazamentos == (1,)


def test_trava_de_dados_reais_continua_com_lista_configurada(tmp_path, monkeypatch):
    lista = tmp_path / "nomes_ficticios.txt"
    lista.write_text("odilon\n", encoding="utf-8")
    monkeypatch.setenv(VARIAVEL_LISTA_NOMES, str(lista))
    monkeypatch.delenv(VARIAVEL_FICTICIOS, raising=False)

    with pytest.raises(DadosReaisBloqueadosError):
        exigir_somente_dados_ficticios()


def test_conjunto_ficticio_atual_reprova_o_criterio_s2():
    with pytest.raises(AvaliacaoReprovadaError):
        exigir_avaliacao_aprovada(medir_vazamento(AMOSTRAS, CATALOGO))


@pytest.mark.parametrize(
    "relatorio, aprovado",
    [
        (RelatorioVazamento(MINIMO_DE_AMOSTRAS, ()), True),
        (RelatorioVazamento(MINIMO_DE_AMOSTRAS - 1, ()), False),
        (RelatorioVazamento(MINIMO_DE_AMOSTRAS * 5, (7,)), False),
    ],
)
def test_criterio_exige_minimo_de_amostras_e_zero_vazamento(relatorio, aprovado):
    if aprovado:
        exigir_avaliacao_aprovada(relatorio)
    else:
        with pytest.raises(AvaliacaoReprovadaError):
            exigir_avaliacao_aprovada(relatorio)


def test_relatorio_e_erro_nao_trazem_texto_nem_nome():
    relatorio = medir_vazamento(AMOSTRAS, CATALOGO)
    with pytest.raises(AvaliacaoReprovadaError) as erro:
        exigir_avaliacao_aprovada(relatorio, minimo=1)

    saida = f"{relatorio!r} {erro.value}".casefold()
    assert "odilon" not in saida
    assert "aula" not in saida


def test_nome_com_acento_e_comparado_sem_acento():
    amostra = AmostraRotulada("o melhor é gervásio", ("Gervasio",))

    assert medir_vazamento([amostra], CATALOGO).vazamentos == (0,)


def test_carrega_jsonl_e_recusa_linha_sem_rotulo(tmp_path):
    valido = tmp_path / "ok.jsonl"
    valido.write_text(
        json.dumps({"texto": "valeu odilon", "nomes_pessoais": ["odilon"]}) + "\n\n",
        encoding="utf-8",
    )
    invalido = tmp_path / "ruim.jsonl"
    invalido.write_text(json.dumps({"texto": "sem rótulo"}) + "\n", encoding="utf-8")

    assert carregar_amostras(valido) == [AmostraRotulada("valeu odilon", ("odilon",))]
    with pytest.raises(ValueError, match="Linha 1"):
        carregar_amostras(invalido)


def _gravar_jsonl(caminho, amostras):
    linhas = [
        json.dumps({"texto": a.texto, "nomes_pessoais": list(a.nomes_pessoais)})
        for a in amostras
    ]
    caminho.write_text("\n".join(linhas) + "\n", encoding="utf-8")


def test_comando_reprova_conjunto_atual_sem_imprimir_texto_nem_nome(tmp_path, capsys):
    conjunto = tmp_path / "rotulado.jsonl"
    _gravar_jsonl(conjunto, AMOSTRAS)

    assert main([str(conjunto)], catalogo=CATALOGO) == 1

    saida = capsys.readouterr().out
    assert f"amostras={len(AMOSTRAS)} vazamentos={len(RESIDUO_CONHECIDO)}" in saida
    assert "S2 REPROVADO" in saida
    assert "odilon" not in saida.casefold()


def test_comando_aprova_so_com_minimo_e_zero_vazamento(tmp_path, capsys):
    # Conjunto fictício sem nome pessoal, só para provar o caminho de aprovação.
    conjunto = tmp_path / "rotulado.jsonl"
    _gravar_jsonl(conjunto, [AmostraRotulada("valeu a pena", ())] * MINIMO_DE_AMOSTRAS)

    assert main([str(conjunto)], catalogo=CATALOGO) == 0
    assert "S2 APROVADO" in capsys.readouterr().out


def test_comando_aprovado_nao_solta_a_trava_de_dados_reais(tmp_path, monkeypatch):
    conjunto = tmp_path / "rotulado.jsonl"
    _gravar_jsonl(conjunto, [AmostraRotulada("valeu a pena", ())] * MINIMO_DE_AMOSTRAS)
    monkeypatch.delenv(VARIAVEL_FICTICIOS, raising=False)

    assert main([str(conjunto)], catalogo=CATALOGO) == 0
    with pytest.raises(DadosReaisBloqueadosError):
        exigir_somente_dados_ficticios()
