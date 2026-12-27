import json
import subprocess
from pathlib import Path
from uuid import uuid4

import pytest

from src.contratos.mensagens import MensagemColetada
from src.extractors.legacy import parser as legacy_parser
from src.extractors.legacy import run as legacy_run
from src.privacidade.catalogo_nomes import (
    VARIAVEL_LISTA_NOMES,
    CatalogoNomes,
    ListaNomesInvalidaError,
)
from src.privacidade.chaves import ChaveAusenteError, ChaveColeta, carregar_chave
from src.privacidade.limpeza import limpar_texto
from src.privacidade.porta import preparar_mensagens
from src.utils.dados_antigos import localizar
from tests.test_legacy_parser import _valid_row, _write_csv
from tests.regras_exclusao import verificar_exclusao

CHAVE = ChaveColeta(b"chave-ficticia-de-teste-com-32-bytes")
CATALOGO = CatalogoNomes(
    professores=["Vinicius de Carvalho Ficticio"], termos=["Psicologia da Religião"]
)


def _mensagem(**campos) -> MensagemColetada:
    base = {"fonte_id": uuid4(), "id_externo": "1", "texto": "A prova foi justa"}
    return MensagemColetada(**(base | campos))


def _limpar(texto: str, autores=frozenset()):
    return limpar_texto(texto, autores, CATALOGO)


@pytest.mark.parametrize(
    "valor, sal", [(None, None), ("curta", None), ("x" * 32, "x" * 32)]
)
def test_chave_ausente_curta_ou_igual_ao_salt(monkeypatch, valor, sal):
    for nome, conteudo in (("COLETA_HMAC_KEY", valor), ("ANONYMOUS_SALT", sal)):
        monkeypatch.delenv(nome, raising=False)
        if conteudo:
            monkeypatch.setenv(nome, conteudo)

    with pytest.raises(ChaveAusenteError):
        carregar_chave()


def test_legacy_sem_chave_nao_le_nem_cria_arquivo(monkeypatch):
    monkeypatch.delenv("COLETA_HMAC_KEY", raising=False)
    monkeypatch.setattr(
        legacy_run, "run_legacy_parser", lambda **_: pytest.fail("leu a entrada")
    )

    with pytest.raises(ChaveAusenteError):
        legacy_run.run_legacy_pipeline()


def test_pseudonimo_tem_escopo_por_fonte():
    fonte = uuid4()
    mensagens = [
        _mensagem(fonte_id=fonte, id_externo="1", autor_ref="Ana Ficticia"),
        _mensagem(fonte_id=fonte, id_externo="2", autor_ref="ana ficticia"),
        _mensagem(id_externo="1", autor_ref="Ana Ficticia"),
    ]

    a, b, outra = preparar_mensagens(mensagens, CHAVE, CATALOGO).mensagens

    assert a.autor_hash == b.autor_hash
    assert a.autor_hash != outra.autor_hash
    assert a.id_externo_hash != outra.id_externo_hash
    assert "Ana" not in a.model_dump_json()


@pytest.mark.parametrize(
    "dado",
    [
        "123.456.789-09",
        "12345678909",
        "(61) 99999-1234",
        "61999991234",
        "+55 61 9 9999-1234",
        "99999 1234",
        "200012345",
        "20/0012345",
        "fulano@aluno.unb.br",
        "@fulano.x",
        "wa.me/5561999991234",
    ],
)
def test_mascara_contato_e_documento(dado):
    assert dado not in _limpar(f"contato {dado} ok").texto


def test_preserva_codigo_semestre_nota_e_professor():
    texto = (
        "MAT0025 em 2024.1 e 2024/2, 2023-2024, nota 9,5 no horário 24M12 "
        "com Vinicius de Carvalho Ficticio"
    )

    assert _limpar(texto).texto == texto


def test_nomes_de_estudante_sao_mascarados():
    autores = frozenset({"Carla Inventada"})

    resultado = _limpar("Carla disse que a colega Beatriz e Pedro Falso reprovaram", autores)

    assert resultado.texto == "[PESSOA] disse que a colega [PESSOA] e [PESSOA] reprovaram"
    assert resultado.requer_atencao


def test_autor_com_nome_de_professor_vai_para_revisao():
    resultado = _limpar("Vinicius é ótimo", frozenset({"Vinicius Souza"}))

    assert resultado.texto == "[PESSOA] é ótimo"
    assert resultado.requer_atencao


@pytest.mark.parametrize(
    "texto, esperado",
    [
        ("a colega Beatriz reprovou", "a colega [PESSOA] reprovou"),
        ("meu amigo Beatriz Souza passou", "meu amigo [PESSOA] passou"),
        ("O Monitor Beatriz ajudou", "O Monitor [PESSOA] ajudou"),
    ],
)
def test_pista_de_estudante_mascara_mesmo_com_nome_de_professor(texto, esperado):
    resultado = limpar_texto(texto, frozenset(), CatalogoNomes(professores=["Beatriz Souza"]))

    assert resultado.texto == esperado
    assert resultado.requer_atencao


def test_pista_de_professor_mantem_nome_do_catalogo():
    catalogo = CatalogoNomes(professores=["Beatriz Souza"])

    assert limpar_texto("a prof Beatriz é ótima", frozenset(), catalogo).texto == (
        "a prof Beatriz é ótima"
    )


@pytest.mark.parametrize(
    "texto, esperado",
    [
        # minúsculas
        ("a beatriz reprovou e o pedro passou", "a [PESSOA] reprovou e o [PESSOA] passou"),
        ("fiz com a duda, ela gostou", "fiz com a [PESSOA], ela gostou"),
        ("a colega ana ficou", "a colega [PESSOA] ficou"),
        # exemplos do achado S2 e sobrenome depois de nome mascarado
        ("o joão silva me passou a cola", "o [PESSOA] [PESSOA] me passou a cola"),
        ("Beatriz me emprestou o caderno", "[PESSOA] me emprestou o caderno"),
        ("a beatriz da costa sumiu", "a [PESSOA] da [PESSOA] sumiu"),
        # primeiro nome solto, capitalizado
        ("Beatriz reprovou", "[PESSOA] reprovou"),
        ("fiz com o Kauã e foi bom", "fiz com o [PESSOA] e foi bom"),
        ("Gostei. Rafaela também gostou", "Gostei. [PESSOA] também gostou"),
        # primeiro nome de professor sem "prof": ambíguo, sai e vai para revisão
        ("o Vinicius é ótimo", "o [PESSOA] é ótimo"),
        ("o vinicius é ótimo", "o [PESSOA] é ótimo"),
    ],
)
def test_nome_em_minusculas_ou_solto_e_mascarado(texto, esperado):
    resultado = _limpar(texto)

    assert resultado.texto == esperado
    assert resultado.requer_atencao


@pytest.mark.parametrize(
    "texto, esperado",
    [
        # S2: nome raro, fora da lista, em minúsculas
        ("o kauê me ajudou na lista", "o [PESSOA] me ajudou na lista"),
        ("a yaskara reprovou de novo", "a [PESSOA] reprovou de novo"),
        ("pedi e o thalysson explicou", "pedi e o [PESSOA] explicou"),
        # S2: nome raro capitalizado no início da frase
        ("Kauê reprovou", "[PESSOA] reprovou"),
        ("Gostei. Odilon me passou o resumo", "Gostei. [PESSOA] me passou o resumo"),
        ("Thalysson desistiu da matéria", "[PESSOA] desistiu da matéria"),
    ],
)
def test_nome_raro_em_posicao_de_pessoa_e_mascarado(texto, esperado):
    resultado = _limpar(texto)

    assert resultado.texto == esperado
    assert resultado.requer_atencao
    assert _limpar(resultado.texto).texto == resultado.texto  # idempotente


@pytest.mark.parametrize(
    "texto",
    [
        "Isso me ajudou muito",
        "o livro me ajudou na prova",
        "A experiência foi ótima",
        "a monitoria ajudou bastante",
        "Estudei pelo resumo e passei",
    ],
)
def test_sujeito_que_nao_e_gente_fica(texto):
    resultado = _limpar(texto)

    assert resultado.texto == texto
    assert not resultado.requer_atencao


@pytest.mark.parametrize(
    "texto, esperado",
    [
        # nome raro sem verbo de ação depois: grafia estranha ao português
        ("conversei com kauê ontem", "conversei com [PESSOA] ontem"),
        ("Kauê é ótimo", "[PESSOA] é ótimo"),
        ("fiz a lista com o thalysson", "fiz a lista com o [PESSOA]"),
        ("quem salvou foi a yaskara", "quem salvou foi a [PESSOA]"),
        # nome raro de grafia comum, com "conversei com" / "dupla com" antes
        ("conversei com odilon sobre a prova", "conversei com [PESSOA] sobre a prova"),
        ("fiz dupla com a jurema e passei", "fiz dupla com a [PESSOA] e passei"),
        # nome raro seguido de sobrenome, em qualquer caixa
        ("Yaskara Moraes desistiu", "[PESSOA] desistiu"),
        ("yaskara moraes desistiu", "[PESSOA] [PESSOA] desistiu"),
        ("estudei com odilon soares", "estudei com [PESSOA] [PESSOA]"),
        ("a jurema de oliveira faltou", "a [PESSOA] de [PESSOA] faltou"),
        ("Odilon Teixeira é ótimo", "[PESSOA] é ótimo"),
    ],
)
def test_nome_raro_sem_pista_de_acao_e_mascarado(texto, esperado):
    resultado = _limpar(texto)

    assert resultado.texto == esperado
    assert resultado.requer_atencao
    assert _limpar(resultado.texto).texto == resultado.texto  # idempotente


@pytest.mark.parametrize(
    "texto",
    [
        "fiquei dois dias estudando",
        "estudei com calma e passei",
        "o link do site estava no Moodle",
        "fiz em python e java",
        "a turma do noturno foi melhor",
        "conversei com o professor sobre a prova",
        "MAT0025 em 2024.1 com APC no SIGAA",
    ],
)
def test_palavra_comum_perto_das_novas_pistas_fica(texto):
    resultado = _limpar(texto)

    assert resultado.texto == texto
    assert not resultado.requer_atencao


@pytest.mark.parametrize(
    "texto, esperado",
    [
        # nome raro de grafia comum, sem verbo de ação: abre a frase antes de "é/era/foi"
        ("Odilon é ótimo", "[PESSOA] é ótimo"),
        ("odilon é ótimo", "[PESSOA] é ótimo"),
        ("Gostei da aula. Jurema foi muito paciente", "Gostei da aula. [PESSOA] foi muito paciente"),
        ("Benedito era o melhor da turma", "[PESSOA] era o melhor da turma"),
        # "estudei com X", com ou sem artigo
        ("estudei com odilon", "estudei com [PESSOA]"),
        ("estudei com o odilon pra prova", "estudei com o [PESSOA] pra prova"),
        ("aprendi com a jurema", "aprendi com a [PESSOA]"),
        ("Estudei com Benedito e passei", "Estudei com [PESSOA] e passei"),
    ],
)
def test_nome_raro_de_grafia_comum_e_mascarado(texto, esperado):
    resultado = _limpar(texto)

    assert resultado.texto == esperado
    assert resultado.requer_atencao
    assert _limpar(resultado.texto).texto == resultado.texto  # idempotente


@pytest.mark.parametrize(
    "texto",
    [
        "Hoje é dia de prova",
        "Sinceramente é a melhor matéria",
        "Difícil é passar sem as listas",
        "Realmente foi justo",
        "estudei com calma e passei",
        "estudei com o livro e com a apostila",
        "estudei com a monitoria",
        "estudei com ele",
        "estudei com antecedência",
        "aprendi com os exercícios",
        "A experiência foi ótima",
    ],
)
def test_palavra_comum_antes_de_copula_ou_depois_de_estudo_fica(texto):
    resultado = _limpar(texto)

    assert resultado.texto == texto
    assert not resultado.requer_atencao


@pytest.mark.parametrize(
    "texto, esperado",
    [
        # objeto de verbo de opinião, depois de artigo
        ("achei o odilon ótimo", "achei o [PESSOA] ótimo"),
        ("recomendo a jurema pra quem tá começando", "recomendo a [PESSOA] pra quem tá começando"),
        # vocativo depois de agradecimento ou saudação
        ("valeu odilon", "valeu [PESSOA]"),
        ("obrigado, jurema, pela ajuda", "obrigado, [PESSOA], pela ajuda"),
        # "com" depois de verbo de companhia
        ("fui com odilon na monitoria", "fui com [PESSOA] na monitoria"),
        ("peguei com a jurema em 2023.2", "peguei com a [PESSOA] em 2023.2"),
        # complemento de substantivo de aula (antigo resíduo do ciclo 27)
        ("tive aula com odilon", "tive aula com [PESSOA]"),
        ("gosto do jeito do odilon", "gosto do jeito do [PESSOA]"),
        ("tive aula com a jurema", "tive aula com a [PESSOA]"),
        ("a prova da jurema foi justa", "a prova da [PESSOA] foi justa"),
    ],
)
def test_nome_raro_no_meio_da_frase_e_mascarado(texto, esperado):
    resultado = _limpar(texto)

    assert resultado.texto == esperado
    assert resultado.requer_atencao
    assert _limpar(resultado.texto).texto == resultado.texto  # idempotente


@pytest.mark.parametrize(
    "texto",
    [
        "valeu a pena",
        "valeu demais pela dica",
        "obrigado pela ajuda",
        "oi gente",
        "achei a correção justa",
        "achei o ritmo puxado",
        "recomendo a APC no Moodle",
        "fiz com calma e passei",
        "a prova foi com consulta",
        "fui com certeza",
        "tive aula com slides",
        "a aula da manhã foi boa",
        "a prova do semestre passado",
        "gosto do jeito da explicação",
        "a lista da semana",
        "aula com APC no Moodle",
    ],
)
def test_palavra_comum_perto_de_vocativo_opiniao_ou_com_fica(texto):
    resultado = _limpar(texto)

    assert resultado.texto == texto
    assert not resultado.requer_atencao


@pytest.mark.parametrize(
    "texto, esperado",
    [
        ("odilon explica bem", "[PESSOA] explica bem"),
        ("o odilon cobra presença", "o [PESSOA] cobra presença"),
        ("gosto muito do odilon", "gosto muito do [PESSOA]"),
        ("adoro a jurema", "adoro a [PESSOA]"),
    ],
)
def test_sujeito_de_verbo_de_aula_e_objeto_de_afeto_sao_mascarados(texto, esperado):
    # Ciclo 35: fecha o antigo resíduo do xfail com duas pistas gerais, sem lista.
    resultado = _limpar(texto)

    assert resultado.texto == esperado
    assert resultado.requer_atencao
    assert _limpar(resultado.texto).texto == resultado.texto  # idempotente


@pytest.mark.parametrize(
    "texto",
    [
        "o livro explica bem",
        "o material cobra muito",
        "gosto muito do conteúdo",
        "gosto muito da explicação",
        "adoro a monitoria",
        "gosto do jeito da explicação",
    ],
)
def test_verbo_de_aula_e_afeto_com_coisa_fica(texto):
    resultado = _limpar(texto)

    assert resultado.texto == texto
    assert not resultado.requer_atencao


@pytest.mark.xfail(
    strict=True,
    reason=(
        "LIMITE CONHECIDO (S2): nome raro de grafia comum sem pista passa sem lista "
        "configurada; fechar exige decidir a fonte de PRIVACIDADE_LISTA_NOMES (ou NER) "
        "e medi-la no conjunto rotulado. Dados reais seguem bloqueados em fontes.py"
    ),
)
@pytest.mark.parametrize("texto", ["o melhor é odilon", "recomendaram odilon pra mim"])
def test_limite_conhecido_de_nome_sem_pista(texto):
    # Se passar a mascarar, o xfail estrito quebra: atualize limpeza.py, o anexo S2 e
    # RESIDUO_CONHECIDO em test_avaliacao_privacidade.py.
    assert "odilon" not in _limpar(texto).texto


def _catalogo_com_lista(tmp_path, monkeypatch, conteudo: str) -> CatalogoNomes:
    lista = tmp_path / "nomes_ficticios.txt"
    lista.write_text(conteudo, encoding="utf-8")
    monkeypatch.setenv(VARIAVEL_LISTA_NOMES, str(lista))
    vazio = tmp_path / "ausente.json"
    return CatalogoNomes.dos_arquivos(professores=vazio, turmas=vazio)


@pytest.mark.parametrize(
    "texto",
    ["odilon explica bem", "gosto muito do odilon", "Odilon cobra muito", "curto demais o odilon"],
)
def test_lista_externa_de_nomes_fecha_o_residuo(tmp_path, monkeypatch, texto):
    # Lista fictícia: prova o mecanismo, não a cobertura de uma lista real.
    catalogo = _catalogo_com_lista(tmp_path, monkeypatch, "# fictícia\nOdílon\njurema\n")

    resultado = limpar_texto(texto, frozenset(), catalogo)

    assert "odilon" not in resultado.texto.casefold()
    assert "[PESSOA]" in resultado.texto
    assert resultado.requer_atencao


@pytest.mark.parametrize("texto", ["gosto do conteúdo", "a rosa do jardim", "tive aula com slides"])
def test_lista_externa_nao_mascara_palavra_comum(tmp_path, monkeypatch, texto):
    # "rosa" está em AMBIGUOS: minúscula continua palavra comum mesmo na lista.
    catalogo = _catalogo_com_lista(tmp_path, monkeypatch, "odilon\nrosa\n")

    resultado = limpar_texto(texto, frozenset(), catalogo)

    assert resultado.texto == texto
    assert not resultado.requer_atencao


@pytest.mark.parametrize("conteudo", [None, "", "# só comentário\n\n"])
def test_lista_externa_ausente_ou_vazia_falha(tmp_path, monkeypatch, conteudo):
    caminho = tmp_path / "lista.txt"
    if conteudo is not None:
        caminho.write_text(conteudo, encoding="utf-8")
    monkeypatch.setenv(VARIAVEL_LISTA_NOMES, str(caminho))

    with pytest.raises(ListaNomesInvalidaError) as erro:
        CatalogoNomes.dos_arquivos(professores=tmp_path / "x", turmas=tmp_path / "x")

    assert str(tmp_path) not in str(erro.value)


def test_sem_lista_externa_o_catalogo_nao_tem_nomes(tmp_path, monkeypatch):
    monkeypatch.delenv(VARIAVEL_LISTA_NOMES, raising=False)

    catalogo = CatalogoNomes.dos_arquivos(professores=tmp_path / "x", turmas=tmp_path / "x")

    assert catalogo.nomes_de_pessoas == frozenset()


def test_sobrenome_depois_de_autor_mascarado_sai():
    resultado = _limpar("carla silva faltou", frozenset({"Carla Inventada"}))

    assert resultado.texto == "[PESSOA] [PESSOA] faltou"
    assert resultado.requer_atencao


@pytest.mark.parametrize(
    "texto",
    [
        "a prof vinicius explica bem",
        "com vinicius de carvalho ficticio a prova foi justa",
        "Psicologia da Religião é ótima",
        "a explicação foi clara e eu caio na prova sempre",
        "Gostei da aula. Recomendo a APC no Moodle",
    ],
)
def test_professor_materia_e_palavra_comum_ficam(texto):
    resultado = _limpar(texto)

    assert resultado.texto == texto
    assert not resultado.requer_atencao


def test_nomes_soltos_nao_chegam_ao_texto_persistido():
    textos = [
        "a beatriz e o joão me ajudaram na lista",
        "Fiz com Kaique e Larissa. Thiago desistiu",
        "o vinicius cobra presença; a malu faltou",
        "o kauê me ajudou. Odilon desistiu",
        "conversei com thalysson; yaskara moraes faltou",
        "Benedito é ótimo. estudei com jurema",
        "achei o gervásio ótimo, valeu clodoaldo",
    ]
    lote = preparar_mensagens(
        [_mensagem(id_externo=str(i), texto=t) for i, t in enumerate(textos)], CHAVE, CATALOGO
    )

    gravado = " ".join(m.model_dump_json() for m in lote.mensagens).casefold()
    for nome in (
        "beatriz", "joão", "joao", "kaique", "larissa", "thiago", "vinicius", "malu",
        "kauê", "odilon", "thalysson", "yaskara", "moraes", "benedito", "jurema",
        "gervásio", "gervasio", "clodoaldo",
    ):
        assert nome not in gravado
    assert len(lote.mensagens) == 7


@pytest.mark.parametrize(
    "comentario",
    [
        "a beatriz e o joão me ajudaram na lista",
        "Beatriz me emprestou o caderno nessa matéria",
        "o joão silva me passou a lista de exercícios",
    ],
)
def test_legacy_grava_nomes_soltos_mascarados(
    tmp_path: Path, comentario: str, monkeypatch
):
    monkeypatch.setattr(CatalogoNomes, "dos_arquivos", lambda: CATALOGO)
    entrada = _write_csv(
        tmp_path / "avaliacoes.csv",
        [
            _valid_row(**{
                "Feedback sincero ✨": comentario,
                "Professor (a)": "Docente Inventado",
            })
        ],
    )
    saida = tmp_path / "legacy_reviews.json"

    legacy_parser.run_legacy_parser(input_path=entrada, output_path=saida)

    persistido = saida.read_text(encoding="utf-8")
    registro, = json.loads(persistido)
    assert "[PESSOA]" in registro["comment"]
    assert registro["requer_atencao"] is True
    assert registro["professor_name"] == "Docente Inventado"
    for nome in ("beatriz", "joão", "silva"):
        assert nome not in persistido.casefold()


def test_legacy_persiste_o_marcador_de_revisao(monkeypatch, tmp_path: Path):
    entrada = _write_csv(
        tmp_path / "avaliacoes.csv",
        [
            _valid_row(**{"Feedback sincero ✨": "a colega Beatriz reprovou nessa matéria"}),
            _valid_row(),
        ],
    )
    saida = tmp_path / "legacy_reviews.json"

    legacy_parser.run_legacy_parser(input_path=entrada, output_path=saida)

    marcado, limpo = json.loads(saida.read_text(encoding="utf-8"))
    assert marcado["requer_atencao"] is True
    assert "Beatriz" not in marcado["comment"]
    assert limpo["requer_atencao"] is False

    # Recarregar o JSON já mascarado não pode apagar o marcador.
    monkeypatch.setattr(legacy_parser, "find_legacy_csv", lambda: None)
    assert legacy_parser.run_legacy_parser(output_path=saida)[0]["requer_atencao"] is True


def test_requirements_do_pipeline_em_utf8():
    caminho = Path(__file__).resolve().parents[1] / "requirements.txt"

    assert "pydantic==" in caminho.read_bytes().decode("utf-8")
    assert b"\x00" not in caminho.read_bytes()


def test_gitignore_nao_versiona_dados():
    pipeline = Path(__file__).resolve().parents[1]
    regras = (pipeline / ".gitignore").read_text(encoding="utf-8")
    regras_raiz = (pipeline.parent / ".gitignore").read_text(encoding="utf-8").splitlines()

    assert "!data/processed/legacy_reviews.json" not in regras
    assert "data/raw/**\n" in regras
    assert "data/entrada/\n" in regras
    assert "data-pipeline/data/raw/" not in regras_raiz
    assert "data-pipeline/data/processed/" not in regras_raiz


def test_gitignore_com_git_check_ignore():
    """Confere regras offline e também com Git quando o executável está disponível."""
    raiz = Path(__file__).resolve().parents[2]
    esperados = {
        "data-pipeline/data/raw/social/facebook_dump_dom.json": True,
        "data-pipeline/data/raw/legacy/avaliacoes.csv": True,
        "data-pipeline/data/raw/whatsapp/exportacao/conversa.txt": True,
        "data-pipeline/data/raw/.gitkeep": False,
        "data-pipeline/data/raw/social/.gitkeep": False,
        "data-pipeline/data/raw/whatsapp/exportacao/.gitkeep": False,
        "data-pipeline/data/processed/legacy_reviews.json": True,
        "data-pipeline/data/processed/social_parsed.json": True,
        "data-pipeline/data/processed/sub/relatos.json": True,
        "data-pipeline/data/processed/.gitkeep": False,
        "data-pipeline/data/entrada/relatos.json": True,
        "data-pipeline/data/entrada/.gitkeep": True,
        "data-pipeline/data/entrada/sub/conversa.txt": True,
        "data-pipeline/fb_cookies.json": True,
        "data-pipeline/.env": True,
        "data-pipeline/.env.example": False,
        "data-pipeline/tests/fixture.csv": False,
        "data-pipeline/tests/sub/fixture.csv": False,
        "data-pipeline/tests/test_privacidade.py": False,
    }
    observados_offline = {
        caminho: verificar_exclusao(raiz, caminho) for caminho in esperados
    }
    assert observados_offline == esperados
    try:
        resultado = subprocess.run(
            [
                "git", "check-ignore", "--no-index", "--verbose",
                "--non-matching", "-z", "--stdin",
            ],
            cwd=raiz,
            input="\0".join(esperados) + "\0",
            text=True,
            encoding="utf-8",
            capture_output=True,
            check=False,
            timeout=10,
        )
    except FileNotFoundError:
        # O contrato acima continua obrigatório mesmo nos ambientes sem Git.
        return

    assert resultado.returncode == 0, resultado.stderr
    campos = resultado.stdout.split("\0")
    assert campos.pop() == ""
    assert len(campos) == 4 * len(esperados)
    observados = {
        campos[i + 3]: bool(campos[i + 2]) and not campos[i + 2].startswith("!")
        for i in range(0, len(campos), 4)
    }
    assert observados == esperados
    assert observados == observados_offline


def test_limpar_duas_vezes_da_o_mesmo_resultado():
    primeira = _limpar(
        "O professor Joaquim Falso: ana@x.com, 123.456.789-09, @ana", frozenset({"Ana Teste"})
    ).texto

    assert _limpar(primeira, frozenset({"Ana Teste"})).texto == primeira


def test_dado_sensivel_e_descartado_fora_de_nome_de_materia():
    lote = preparar_mensagens(
        [
            _mensagem(id_externo="1", texto="Tive depressão e tranquei"),
            _mensagem(id_externo="2", texto="Psicologia da Religião é ótima"),
        ],
        CHAVE,
        CATALOGO,
    )

    assert len(lote.mensagens) == 1
    assert lote.descartes == {"dado_sensivel": 1}


def test_texto_original_fora_do_repr_e_dos_erros():
    assert "segredo" not in repr(_mensagem(texto="segredo", autor_ref="segredo"))
    with pytest.raises(ValueError) as erro:
        _mensagem(texto=["segredo"])
    assert "segredo" not in str(erro.value)


def test_legacy_mascara_o_json_antigo_sem_reescrever(monkeypatch, tmp_path: Path):
    antigo = tmp_path / "legacy_reviews.json"
    conteudo = '[{"comment": "fale comigo: 123.456.789-09", "professor_name": "Nome Falso"}]'
    antigo.write_text(conteudo, encoding="utf-8")
    monkeypatch.setattr(legacy_parser, "find_legacy_csv", lambda: None)

    registros = legacy_parser.run_legacy_parser(output_path=antigo)

    assert registros == [
        {
            "comment": "fale comigo: [CPF]",
            "professor_name": "Nome Falso",
            "requer_atencao": False,
        }
    ]
    assert antigo.read_text(encoding="utf-8") == conteudo


def test_localizar_dados_antigos_nao_apaga(tmp_path: Path):
    dump = tmp_path / "raw" / "social" / "facebook_dump_dom.json"
    dump.parent.mkdir(parents=True)
    dump.write_text('[{"author": "Nome Falso"}]', encoding="utf-8")

    assert localizar(tmp_path) == [(dump, dump.stat().st_size, 1)]
    assert dump.exists()
