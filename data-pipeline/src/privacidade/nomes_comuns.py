"""Primeiros nomes comuns no Brasil, para achar nomes soltos e em minúsculas.

É uma lista genérica de nomes, não de pessoas. Ampliar com o conjunto de avaliação.
"""

PRIMEIROS_NOMES = frozenset(
    # Femininos
    "alice amanda ana adriana aline amelia andreia andressa beatriz bianca bruna camila "
    "carla carolina catarina cecilia clarice claudia cristina daniela debora denise "
    "eduarda elaine eliane elisa emilly emanuelly fabiana fatima fernanda flavia "
    "gabriela gabrielly giovanna giulia heloisa helena ingrid isabel isabela isabella "
    "isadora jaqueline jessica joana julia juliana jussara karen karina kamila larissa "
    "laura leticia lilian livia lorena luana lucia luciana luiza manuela marcela marcia "
    "mariana marina marta melissa michele milena mirella monica nathalia natalia nicole "
    "patricia paula priscila rafaela raissa raquel rebeca regina renata sabrina samara "
    "sandra silvia simone sofia sophia stefany suelen tais tatiana tamires thais valentina "
    "vanessa vera veronica viviane yasmin "
    # Masculinos
    "alan alexandre allan anderson andre antonio arthur artur benicio benjamin bento "
    "bernardo breno bruno carlos caua cesar cristiano daniel danilo davi diego douglas "
    "eduardo elias emanuel emerson enzo erick everton fabio fabricio felipe fernando "
    "flavio francisco gabriel geovane guilherme gustavo heitor henrique hugo igor isaac "
    "jean joao joaquim jonathan jorge jose julio kaique kevin leandro leonardo lorenzo "
    "luan lucas luis luiz marcelo marcio marcos mateus matheus mauricio miguel "
    "murilo nicolas otavio paulo pedro rafael raul renan renato ricardo roberto rodrigo "
    "rogerio samuel sergio thiago tiago valter vinicius vitor victor wagner wellington "
    "wesley william yuri "
    # Apelidos
    "bia gabi duda nanda manu rafa dani juju lulu malu pedrinho joaozinho".split()
)

# Só saem logo depois de um nome já mascarado ("o joão silva").
SOBRENOMES = frozenset(
    "silva santos oliveira souza sousa lima pereira costa ferreira rodrigues almeida "
    "nascimento carvalho gomes martins araujo ribeiro alves barbosa rocha dias moreira "
    "cardoso teixeira mendes castro freitas correia pinto cavalcanti monteiro batista "
    "vieira lopes melo marques ramos fernandes nunes andrade machado campos "
    "moraes morais azevedo barros duarte farias pires siqueira soares vasconcelos "
    "medeiros miranda".split()
)

# Sobrenomes que também são palavras comuns ("dois dias", "a costa"): não servem de
# pista para mascarar a palavra anterior.
SOBRENOMES_AMBIGUOS = frozenset("dias campos ramos costa lima rocha pinto machado".split())

# Também são palavras comuns: só contam como nome quando capitalizadas.
AMBIGUOS = frozenset(
    "clara rosa luz paz vitoria gloria graca mel flor cruz celeste aurora serena bela "
    "caio sara lia ester jesus dora marco".split()
)
