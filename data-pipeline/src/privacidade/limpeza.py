"""Máscaras de contato, documento e nome, e detecção de dado sensível."""

import re
from dataclasses import dataclass

from src.privacidade.catalogo_nomes import PALAVRA_SOLTA, CatalogoNomes, normalizar
from src.privacidade.nomes_comuns import (
    AMBIGUOS,
    PRIMEIROS_NOMES,
    SOBRENOMES,
    SOBRENOMES_AMBIGUOS,
)

_ANO = r"(?:19|20)\d{2}"
# A ordem importa: evita que uma regra parta o que outra reconheceria.
_CONTATOS = (
    (
        "[LINK]",
        r"(?:https?://|www\.)\S+|\b(?:facebook|fb|instagram|linkedin|wa|t)\.(?:com|me|be)/\S+",
    ),
    ("[EMAIL]", r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+"),
    ("[CPF]", r"(?<!\d)(?:\d{3}\.\d{3}\.\d{3}[-. ]?\d{2}|\d{9}-\d{2}|\d{11})(?!\d)"),
    (
        "[TELEFONE]",
        rf"(?<![\w.])(?!{_ANO}[ .-]{_ANO}(?!\d))(?:\+?55[ .-]?)?(?:\(\d{{2}}\) ?|\d{{2}}[ .-]?)?"
        r"(?:9[ .-]?)?\d{4}[ .-]?\d{4}(?!\d)",
    ),
    ("[MATRICULA]", r"(?<!\d)(?:\d{2}/\d{7}|[12]\d{7,8})(?!\d)"),
    ("[USUARIO]", r"(?<![\w\[])@\w(?:[\w.]*\w)?"),
)

_PALAVRA = r"[A-ZÀ-ÖØ-Þ][A-Za-zÀ-ÖØ-öø-ÿ'’]+(?:-[A-Za-zÀ-ÖØ-öø-ÿ]+)*(?![\w\]])"
# shortcut: nomes em minúsculas e primeiros nomes soltos são achados por lista
# (`nomes_comuns.py` + catálogo) e por palavra capitalizada no meio da frase. Passa o
# nome raro em minúsculas, ou capitalizado no início da frase, fora da lista e dos
# autores do lote, exceto com uma destas pistas (`_suspeita_de_nome`): posição de
# pessoa (abre a frase ou segue artigo, e vem antes de verbo de ação de gente), grafia
# estranha ao português (k, w, y, th, ph, consoante dobrada), sobrenome logo depois, ou
# "conversei com"/"dupla com" antes, abre a frase antes de "é/era/foi" ("Odilon é
# ótimo"), "estudei/fui/peguei com X" sem ser complemento comum ("fui com odilon"),
# vocativo ("valeu, odilon"), objeto de opinião ou afeto ("achei o odilon ótimo",
# "gosto muito do odilon"), sujeito de verbo de quem dá aula ("odilon explica bem") ou
# complemento de substantivo de aula ("tive aula com odilon", "gosto do jeito do odilon").
# LIMITE CONHECIDO (fixado em `test_limite_conhecido_de_nome_sem_pista`, xfail estrito):
# ainda passa o nome raro de grafia comum em minúsculas sem nenhuma dessas pistas
# ("o melhor é odilon", "recomendaram odilon pra mim"), e nome igual a palavra de matéria
# do catálogo. Regra de texto não fecha esse resíduo. O mecanismo para fechá-lo sem
# nova regra já existe: lista externa de nomes em `PRIVACIDADE_LISTA_NOMES`
# (`catalogo_nomes.carregar_lista_nomes`), que entra como `PRIMEIROS_NOMES`; nomes de
# `AMBIGUOS` ("rosa", "luz") continuam só capitalizados. A fonte da lista é decisão do
# time; sem ela o resíduo segue igual. Por isso esta limpeza NÃO basta para dados reais:
# exige NER medido no conjunto de avaliação com zero vazamento (anexo S2), via
# `src.privacidade.avaliacao.exigir_avaliacao_aprovada`. A trava está no código:
# `src.coleta.fontes.exigir_somente_dados_ficticios`.
_SEQUENCIA = re.compile(
    rf"(?<![\w\[]){_PALAVRA}(?: +(?:(?:de|da|do|dos|das|e) +)?{_PALAVRA})*"
)
_DEPOIS_DE_PISTA = re.compile(
    rf"\b(?:(?i:prof|profa|professor|professora)\.?) +({_PALAVRA})"
)
# Pista de estudante: o nome inteiro sai, mesmo que coincida com o de um professor.
_DEPOIS_DE_PISTA_DE_ESTUDANTE = re.compile(
    r"\b((?i:monitor|monitora|colega|amigo|amiga) +)"
    rf"({_PALAVRA}(?: +(?:(?:de|da|do|dos|das) +)?{_PALAVRA})*)"
)
# Palavras capitalizadas comuns que não são nome de pessoa.
_NAO_NOMES = set(
    "a ao aos as o os um uma de da do das dos e em na no nas nos com por para pra mas ou se "
    "que quem qual como quando onde eu ele ela eles elas voce vc alguem ninguem gente "
    "prof profa professor professora dr dra monitor monitora colega amigo amiga aluno aluna "
    "prova provas aula aulas trabalho trabalhos lista listas materia disciplina turma semestre "
    "calculo fisica quimica algoritmos programacao algebra estatistica introducao didatica "
    "muito muita bom boa otimo otima ruim excelente pessimo nao sim tambem recomendo "
    "fiz peguei passei reprovei tranquei acho achei foi e sao esta tem sempre nunca so ja "
    "unb darcy gama ceilandia planaltina fga fce fal sigaa moodle teams".split()
)

_SENSIVEL = re.compile(
    r"\b(?:depressao|depressiv\w*|ansiedade|tdah|autis\w+|bipolar\w*|cancer|hiv|esquizofreni\w*|"
    r"evangelic\w*|catolic\w*|ateu|ateia|umbanda|candomble|judeu|judia|muculman\w*|"
    r"gay|lesbica|bissexual|homossexual|transexual|transgenero|"
    r"bolsonar\w*|petista|comunista|fascista|esquerdista|direitista)\b"
)


@dataclass(frozen=True)
class ResultadoLimpeza:
    """Texto mascarado e sinais para descarte ou revisão."""

    texto: str
    requer_atencao: bool
    dado_sensivel: bool


def mascarar_contatos(texto: str) -> str:
    """Mascara links, e-mail, CPF, telefone, matrícula e @usuário."""
    for marcador, padrao in _CONTATOS:
        texto = re.sub(padrao, marcador, texto)
    return texto


def _mascarar_autores(
    texto: str, autores: frozenset[str], catalogo: CatalogoNomes
) -> tuple[str, bool]:
    alvos: set[str] = set()
    for autor in autores:
        nome = autor.strip()
        if nome:
            alvos.add(nome)
            primeiro = nome.split()[0]
            if len(primeiro) >= 3 and normalizar(primeiro) not in _NAO_NOMES:
                alvos.add(primeiro)
    atencao = False
    for alvo in sorted(alvos, key=len, reverse=True):
        texto, trocas = re.subn(
            rf"(?<![\w\[]){re.escape(alvo)}(?![\w\]])", "[PESSOA]", texto, flags=re.IGNORECASE
        )
        if trocas and catalogo.parte_de_professor(alvo.split()[0]):
            atencao = True
    return texto, atencao


def _mascarar_nomes(texto: str, catalogo: CatalogoNomes) -> tuple[str, bool]:
    """Mascara nomes próprios fora do catálogo."""
    atencao = False

    def trocar_trecho(trecho: str) -> str:
        nonlocal atencao
        palavras = trecho.split()
        inicio, fim = 0, len(palavras)
        while inicio < fim and normalizar(palavras[inicio]) in _NAO_NOMES:
            inicio += 1
        while fim > inicio and normalizar(palavras[fim - 1]) in _NAO_NOMES:
            fim -= 1
        miolo = " ".join(palavras[inicio:fim])
        if catalogo.contem_professor(miolo) or catalogo.contem_termo_academico(miolo):
            return trecho
        if " e " in trecho:  # duas pessoas, e não um nome só
            return " e ".join(trocar_trecho(parte) for parte in trecho.split(" e "))
        if fim - inicio < 2:
            return trecho
        atencao = True
        return " ".join([*palavras[:inicio], "[PESSOA]", *palavras[fim:]])

    def trocar_apos_pista(achado: re.Match[str]) -> str:
        nonlocal atencao
        nome = achado.group(1)
        # Se a sequência sobreviveu acima com duas ou mais palavras, é professor do catálogo.
        resto = achado.string[achado.end() :]
        if normalizar(nome) in _NAO_NOMES or re.match(rf" +(?:(?:de|da|do) +)?{_PALAVRA}", resto):
            return achado.group()
        atencao = True
        if catalogo.parte_de_professor(nome):
            return achado.group()
        return achado.group()[: -len(nome)] + "[PESSOA]"

    def trocar_estudante(achado: re.Match[str]) -> str:
        nonlocal atencao
        palavras = achado.group(2).split()
        inicio, fim = 0, len(palavras)
        while inicio < fim and normalizar(palavras[inicio]) in _NAO_NOMES:
            inicio += 1
        while fim > inicio and normalizar(palavras[fim - 1]) in _NAO_NOMES:
            fim -= 1
        if inicio == fim:
            return achado.group()
        atencao = True
        return achado.group(1) + " ".join([*palavras[:inicio], "[PESSOA]", *palavras[fim:]])

    texto = _DEPOIS_DE_PISTA_DE_ESTUDANTE.sub(trocar_estudante, texto)
    texto = _SEQUENCIA.sub(lambda achado: trocar_trecho(achado.group()), texto)
    return _DEPOIS_DE_PISTA.sub(trocar_apos_pista, texto), atencao


_PISTAS_DE_PROFESSOR = {"prof", "profa", "professor", "professora"}
_FIM_DE_FRASE = ".!?:;…\"“(-–—\n"
_LIGACOES = {"de", "da", "do", "dos", "das"}
_APOS_MARCADOR = re.compile(r"\[PESSOA\] +(?:(?:de|da|do|dos|das) +)?$")
# Palavra fora da lista em posição de pessoa (S2): abre a frase ou vem depois de
# artigo, e é seguida de verbo de ação de gente ("Kauê reprovou", "o kauê me ajudou").
_ARTIGOS_DE_PESSOA = {"o", "a", "pro", "pra", "pelo", "pela"}
_ACOES_DE_PESSOA = set(
    "me te nos lhe disse falou passou reprovou explicou emprestou ajudou faltou sumiu "
    "desistiu colou trancou gostou odiou chorou pediu mandou contou avisou fizemos "
    "estudou estudamos tirou largou brigou xingou ensinou corrigiu respondeu "
    "perguntou chamou indicou recomendou cancelou abandonou "
    # Presente de verbo de quem dá aula (ciclo 35): "odilon explica bem".
    "explica ensina cobra corrige exige avalia enrola reprova aprova responde manda "
    "pede fala ajuda falta xinga humilha".split()
)
# Sujeitos comuns que não são gente: não mascarar nessa posição.
_NAO_PESSOAS = set(
    "isso isto aquilo esse essa este esta aquele aquela tudo todo toda todos todas nada "
    "cada outro outra ninguem alguem livro apostila material slide slides nota notas media "
    "monitoria frequencia chamada metodo conteudo ementa exercicio exercicios projeto "
    "seminario estagio curso faculdade universidade departamento sistema video videos "
    "resumo dica dicas cola gabarito curva".split()
)


def _abre_frase(texto: str, inicio: int) -> bool:
    antes = texto[:inicio].rstrip(" \t")
    return not antes or antes[-1] in _FIM_DE_FRASE


def _em_posicao_de_pessoa(
    i: int, achados: list[re.Match[str]], normais: list[str], texto: str
) -> bool:
    if normais[i] in _NAO_PESSOAS or i + 1 >= len(normais):
        return False
    so_espaco = lambda a, b: re.fullmatch(r" +", texto[a.end() : b.start()])  # noqa: E731
    if normais[i + 1] not in _ACOES_DE_PESSOA or not so_espaco(achados[i], achados[i + 1]):
        return False
    if _abre_frase(texto, achados[i].start()):
        return True
    return (
        i > 0
        and normais[i - 1] in _ARTIGOS_DE_PESSOA
        and bool(so_espaco(achados[i - 1], achados[i]))
    )


# Grafia rara em palavra portuguesa e comum em nome ("kauê", "yaskara", "thalysson").
_GRAFIA_DE_NOME = re.compile(r"[kwy]|th|ph|ll|nn|tt|ff|dd|mm|bb|pp|gg")
# Estrangeirismos comuns em relato de aluno: não são nome.
_ESTRANGEIRAS = set(
    "ok okay link links site sites web online offline show kit hobby nerd quiz feedback "
    "workshop playlist youtube whatsapp wpp zap facebook instagram twitter discord "
    "telegram notebook laptop python java javascript kotlin haskell excel word powerpoint "
    "keynote zoom meet google wifi download upload login software hardware framework "
    "backend frontend stack overflow github commit bug bugs deadline call calls email "
    "emails hello happy week weekend free player game games design pdf".split()
)
# Antes de "com": a palavra seguinte costuma ser gente ("conversei com kauê").
_ANTES_DE_COM_PESSOA = set(
    "conversei conversou conversamos conversando conversar falei falou falamos falando "
    "falar briguei brigou brigamos combinei combinou combinamos dupla grupo trio "
    "namoro namorei namora casei casou".split()
)


# Antes de "com": a palavra seguinte pode ser gente ou modo ("estudei com odilon" x
# "estudei com calma"). Só fica se for complemento comum; o resto sai e vai à revisão.
_ANTES_DE_COM_TALVEZ_PESSOA = set(
    "estudei estudou estudamos estudando estudar estudava aprendi aprendeu aprendemos "
    "sentei sentava sento andava ando morei moro moramos fui fomos vou vamos saí sai "
    "saiu saimos fiz fez fizemos peguei pegou pegamos cursei cursou cursamos".split()
)
_COMPLEMENTOS_DE_COM = set(
    "calma cuidado atencao foco pressa afinco dedicacao disciplina vontade raiva medo "
    "base ajuda antecedencia tempo folga gosto livro livros apostila material materiais "
    "slide slides resumo resumos video videos exercicio exercicios lista listas prova "
    "provas questao questoes caderno anotacoes monitoria monitor monitora colega colegas "
    "amigo amigos amiga amigas galera turma grupo pessoal ele ela eles elas voce vc voces "
    "todo todos toda todas outro outros outra outras muita muito pouca pouco ajuda "
    "chatgpt gpt ia consulta cola peso pesos nota notas certeza".split()
)
# Vocativo depois de agradecimento ou saudação: "valeu odilon", "obrigado, jurema".
_SAUDACOES = set("valeu vlw obrigado obrigada brigado brigada obg oi ola salve parabens".split())
_NAO_VOCATIVOS = set(
    "pena pela pelo pelas pelos pra pro gente galera pessoal turma todos todas mesmo "
    "demais muito mano cara dms msm ai".split()
)
# Objeto de verbo de opinião, depois de artigo: "achei o odilon ótimo".
_OPINIAO_SOBRE = set(
    "achei acho achamos acharam considero considerei adorei amei odiei detestei curti "
    "recomendo recomendei indico indiquei elogio aguentei suportei "
    # Verbos de afeto (ciclo 35): "gosto muito do odilon".
    "gosto gostei gosta gostamos curto adoro amo odeio".split()
)
_ARTIGOS_DE_OBJETO = {"o", "a", "do", "da"}
# Intensificador opcional entre o verbo e o artigo: "gosto muito do X".
_INTENSIFICADORES = set("muito mto mt bastante demais tanto mais".split())
_OBJETOS_DE_OPINIAO = set(
    "ritmo assunto tema jeito forma estilo esquema formato horario prazo carga cobranca "
    "dinamica disciplina experiencia ideia proposta pratica teoria parte conta".split()
)
# Sufixos de substantivo comum; nome próprio raramente termina assim.
_SUFIXOS_DE_SUBSTANTIVO = ("cao", "coes", "mento", "dade", "agem", "encia", "ancia", "ismo")
# Cópula logo depois da palavra que abre a frase: "Odilon é ótimo". Comparada sem
# normalizar, para não confundir "é" com "e".
_COPULAS = {"é", "eh", "era", "foi"}
# Palavras comuns que abrem frase antes de cópula e não são gente.
_ABRE_FRASE_NAO_PESSOA = set(
    "hoje ontem amanha aqui ali agora antes depois ainda tambem entao assim tipo porque "
    "pois mesmo sério serio sinceramente realmente claro certo verdade normal dificil "
    "facil legal chato pior melhor importante obrigatorio interessante triste engracado "
    "estranho impossivel possivel verdade problema questao detalhe enfim resumindo "
    "basicamente infelizmente felizmente obviamente talvez quase nossa vish eita poxa "
    "cara mano gente mds aff kkk kkkk rs ok".split()
)


def _so_espaco(texto: str, a: re.Match[str], b: re.Match[str]) -> bool:
    return bool(re.fullmatch(r" +", texto[a.end() : b.start()]))


def _abre_frase_antes_de_copula(
    i: int, achados: list[re.Match[str]], normais: list[str], texto: str
) -> bool:
    """Palavra que abre a frase seguida de "é/era/foi" ("Odilon é ótimo")."""
    return (
        i + 1 < len(achados)
        and achados[i + 1].group().casefold() in _COPULAS
        and _so_espaco(texto, achados[i], achados[i + 1])
        and _abre_frase(texto, achados[i].start())
        and normais[i] not in _ABRE_FRASE_NAO_PESSOA
        and not normais[i].endswith("mente")
    )


def _depois_de_estudo_com(
    i: int, achados: list[re.Match[str]], normais: list[str], texto: str
) -> bool:
    """A palavra vem em "estudei com X" e não é complemento comum ("com calma")."""
    if normais[i] in _COMPLEMENTOS_DE_COM:
        return False
    j = i - 1
    if j > 0 and normais[j] in _ARTIGOS_DE_PESSOA and _so_espaco(texto, achados[j], achados[i]):
        j -= 1
    return (
        j > 0
        and normais[j] == "com"
        and normais[j - 1] in _ANTES_DE_COM_TALVEZ_PESSOA
        and _so_espaco(texto, achados[j - 1], achados[j])
        and _so_espaco(texto, achados[j], achados[j + 1])
    )


def _antes_de_sobrenome(
    i: int, achados: list[re.Match[str]], normais: list[str], texto: str
) -> bool:
    """A palavra seguinte (ou a depois de "de/da/do") é sobrenome não ambíguo."""
    j = i + 1
    if (
        j + 1 < len(normais)
        and normais[j] in _LIGACOES
        and _so_espaco(texto, achados[i], achados[j])
    ):
        j += 1
    if j >= len(normais) or not _so_espaco(texto, achados[j - 1], achados[j]):
        return False
    return normais[j] in SOBRENOMES and normais[j] not in SOBRENOMES_AMBIGUOS


def _depois_de_conversa(
    i: int, achados: list[re.Match[str]], normais: list[str], texto: str
) -> bool:
    """A palavra vem em "conversei com X" ou "dupla com o X"."""
    j = i - 1
    if j > 0 and normais[j] in _ARTIGOS_DE_PESSOA and _so_espaco(texto, achados[j], achados[i]):
        j -= 1
    return (
        j > 0
        and normais[j] == "com"
        and normais[j - 1] in _ANTES_DE_COM_PESSOA
        and _so_espaco(texto, achados[j - 1], achados[j])
        and _so_espaco(texto, achados[j], achados[j + 1])
    )


def _vocativo(i: int, achados: list[re.Match[str]], normais: list[str], texto: str) -> bool:
    """A palavra vem logo depois de "valeu", "obrigado", "oi"... ("valeu, odilon")."""
    return (
        i > 0
        and normais[i - 1] in _SAUDACOES
        and normais[i] not in _NAO_VOCATIVOS
        and normais[i] not in _COMPLEMENTOS_DE_COM
        and bool(re.fullmatch(r" *, *| +", texto[achados[i - 1].end() : achados[i].start()]))
    )


def _objeto_de_opiniao(
    i: int, achados: list[re.Match[str]], normais: list[str], texto: str
) -> bool:
    """A palavra vem em "achei o X", "gosto muito do X" e não é substantivo comum."""
    normal = normais[i]
    if (
        normal in _OBJETOS_DE_OPINIAO
        or normal in _COMPLEMENTOS_DE_COM
        or normal in _NAO_PESSOAS
        or normal in _COMPLEMENTOS_NAO_PESSOA
        or normal.endswith(_SUFIXOS_DE_SUBSTANTIVO)
        or normal.endswith("mente")
    ):
        return False
    if i < 2 or normais[i - 1] not in _ARTIGOS_DE_OBJETO:
        return False
    if not _so_espaco(texto, achados[i - 1], achados[i]):
        return False
    verbo = i - 2
    if verbo > 0 and normais[verbo] in _INTENSIFICADORES:
        if not _so_espaco(texto, achados[verbo], achados[i - 1]):
            return False
        verbo -= 1
    return normais[verbo] in _OPINIAO_SOBRE and _so_espaco(
        texto, achados[verbo], achados[verbo + 1]
    )


# Substantivos de aula cujo complemento "com X" ou "do/da X" costuma ser gente:
# "tive aula com odilon", "gosto do jeito do odilon", "a prova da jurema".
_REFERE_PESSOA = set(
    "aula aulas turma turmas materia jeito metodo didatica explicacao explicacoes "
    "correcao cobranca prova provas lista listas trabalho trabalhos".split()
)
_PREPOSICOES_DE_PESSOA = {"com", "do", "da"}
# Complementos comuns desses substantivos que não são gente ("aula da manhã").
_COMPLEMENTOS_NAO_PESSOA = set(
    "manha tarde noite noturno diurno semana semanas mes ano dia dias semestre periodo "
    "bimestre final inicio meio fim passado anterior seguinte curso cursos departamento "
    "instituto campus predio sala bloco laboratorio aluno alunos aluna alunas grupo "
    "conteudo assunto capitulo unidade modulo topico ementa gabarito resposta respostas "
    "exemplo exemplos calculadora pratica teoria quadro lousa".split()
)


def _complemento_de_aula(
    i: int, achados: list[re.Match[str]], normais: list[str], texto: str
) -> bool:
    """A palavra completa "aula com X", "aula com o X" ou "jeito do X" e não é coisa."""
    normal = normais[i]
    if (
        normal in _COMPLEMENTOS_NAO_PESSOA
        or normal in _COMPLEMENTOS_DE_COM
        or normal in _OBJETOS_DE_OPINIAO
        or normal.endswith(_SUFIXOS_DE_SUBSTANTIVO)
        or normal.endswith("mente")
    ):
        return False
    j = i - 1
    if (
        j > 1
        and normais[j] in _ARTIGOS_DE_PESSOA
        and normais[j - 1] == "com"
        and _so_espaco(texto, achados[j], achados[i])
    ):
        j -= 1
    return (
        j > 0
        and normais[j] in _PREPOSICOES_DE_PESSOA
        and normais[j - 1] in _REFERE_PESSOA
        and _so_espaco(texto, achados[j - 1], achados[j])
        and _so_espaco(texto, achados[j], achados[j + 1])
    )


def _suspeita_de_nome(
    i: int, achados: list[re.Match[str]], normais: list[str], texto: str
) -> bool:
    """Pistas de nome para palavra fora das listas. Na dúvida, mascara e revisa."""
    palavra, normal = achados[i].group(), normais[i]
    if normal in _NAO_PESSOAS:
        return False
    if not palavra.isupper() and (
        _vocativo(i, achados, normais, texto)
        or _objeto_de_opiniao(i, achados, normais, texto)
        or _complemento_de_aula(i, achados, normais, texto)
    ):
        return True
    grafia = (
        not palavra.isupper()
        and normal not in _ESTRANGEIRAS
        and bool(_GRAFIA_DE_NOME.search(normal))
    )
    return (
        grafia
        or _em_posicao_de_pessoa(i, achados, normais, texto)
        or _antes_de_sobrenome(i, achados, normais, texto)
        or _depois_de_conversa(i, achados, normais, texto)
        or _abre_frase_antes_de_copula(i, achados, normais, texto)
        or _depois_de_estudo_com(i, achados, normais, texto)
    )


def _mascarar_nomes_soltos(texto: str, catalogo: CatalogoNomes) -> tuple[str, bool]:
    """Mascara nome de uma palavra só, em qualquer caixa, que as regras acima deixaram.

    Fica: nome completo ou matéria do catálogo, e nome de professor logo após "prof".
    Sai: nome da lista ou do catálogo de professores, e palavra capitalizada que não
    abre frase. Na dúvida, mascara e marca para revisão.
    """
    achados = list(PALAVRA_SOLTA.finditer(texto))
    normais = [normalizar(achado.group()) for achado in achados]
    protegidas = catalogo.posicoes_do_catalogo(normais)
    trocas: list[re.Match[str]] = []
    mascaradas: set[int] = set()
    for i, (achado, normal) in enumerate(zip(achados, normais)):
        palavra = achado.group()
        if i in protegidas or normal in _NAO_NOMES or len(normal) < 3:
            continue
        anterior = i - 2 if i > 1 and normais[i - 1] in _LIGACOES else i - 1
        apos_mascara = anterior in mascaradas or _APOS_MARCADOR.search(
            texto, max(0, achado.start() - 20), achado.start()
        )
        if apos_mascara and (
            normal in SOBRENOMES or catalogo.parte_de_professor(normal)
        ):
            trocas.append(achado)
            mascaradas.add(i)
            continue
        apos_prof = (
            i > 0
            and normais[i - 1] in _PISTAS_DE_PROFESSOR
            and re.fullmatch(r"\.? +", texto[achados[i - 1].end() : achado.start()])
        )
        if apos_prof and catalogo.parte_de_professor(normal):
            continue
        capitalizada = palavra[0].isupper() and not palavra.isupper()
        if normal in AMBIGUOS and not capitalizada:
            continue
        conhecido = (
            normal in PRIMEIROS_NOMES
            or normal in AMBIGUOS
            or catalogo.nome_de_pessoa(normal)
            or catalogo.primeiro_nome_de_professor(normal)
            or (capitalizada and catalogo.parte_de_professor(normal))
        )
        if not conhecido:
            if catalogo.contem_termo_academico(palavra):
                continue
            if not _suspeita_de_nome(i, achados, normais, texto):
                if not capitalizada or _abre_frase(texto, achado.start()):
                    continue  # início de frase: capitalizada por regra, não por ser nome
        trocas.append(achado)
        mascaradas.add(i)
    for achado in reversed(trocas):
        texto = texto[: achado.start()] + "[PESSOA]" + texto[achado.end() :]
    return texto, bool(trocas)


def _tem_dado_sensivel(texto: str, catalogo: CatalogoNomes) -> bool:
    alvo = normalizar(texto)
    for termo in catalogo.termos:
        alvo = alvo.replace(termo, " ")
    return bool(_SENSIVEL.search(alvo))


def limpar_texto(
    texto: str, autores_do_lote: frozenset[str], catalogo: CatalogoNomes
) -> ResultadoLimpeza:
    """Aplica todas as máscaras. Limpar duas vezes dá o mesmo texto."""
    sensivel = _tem_dado_sensivel(texto, catalogo)
    texto = mascarar_contatos(texto)
    texto, conflito = _mascarar_autores(texto, autores_do_lote, catalogo)
    texto, incerto = _mascarar_nomes(texto, catalogo)
    texto, solto = _mascarar_nomes_soltos(texto, catalogo)
    return ResultadoLimpeza(texto, conflito or incerto or solto, sensivel)
