# 06 — Perguntas

## 1. Bloqueia as Fases 0 e 1

Só uma pergunta bloqueia o início:

**P1. O plano de `05-plano-fases-0-1.md` está aprovado para começar a Fase 0?**
Recomendo sim. A fase usa dados fictícios, não acessa a rede e não apaga nada. Aprovar inclui aceitar as mudanças de comportamento abaixo:

- o Facebook deixa de rodar, mesmo com `--scrape-facebook`;
- a coleta do SIGAA respeita `robots.txt` e fica mais lenta;
- `main.py` passa a exigir a variável `COLETA_HMAC_KEY` para processar opiniões.

A Fase 1 depende da aprovação dos resultados da Fase 0. Nenhuma outra resposta é necessária para ela, porque os prazos e autorizações usados nos testes são fictícios.

## 2. Bloqueia apenas dados reais

Sem estas respostas, o código fica pronto, mas a fonte não pode ser ativada.

| # | Pergunta | Recomendação | O que fica parado |
| :--- | :--- | :--- | :--- |
| P2 | Quem responde pelos dados perante a LGPD e qual é a base legal? | Definir uma pessoa e registrar a base com apoio jurídico. Não cabe às equipes de IA escolher | Todas as fontes |
| P3 | Quais grupos autorizaram a coleta, quem autorizou, quando, e onde está o registro? | Começar com um grupo só | Fontes de grupo |
| P4 | Por quanto tempo guardar o texto limpo? | 90 dias | Todas as fontes |
| P5 | Por quanto tempo guardar a opinião aprovada sem texto, com o autor pseudonimizado? | Decisão do responsável da P2. Se for igual à P4, os resumos somem junto com o texto | Todas as fontes |
| P6 | Quem fará a revisão humana, e quem pode ver acusações graves? | Ao menos duas pessoas; acesso restrito para casos graves | Aprovação de opiniões |
| P7 | Onde a chave HMAC de produção será guardada, e quem tem acesso? | Cofre de segredos do time, com cópia segura. Perder a chave impede reconhecer duplicadas | Todas as fontes |
| P8 | Qual é o prazo dos backups do banco? | Menor ou igual ao prazo de retenção | Promessa de remoção completa |

### Sobre o formulário antigo

| # | Pergunta | Por que importa |
| :--- | :--- | :--- |
| P9 | O CSV real tem carimbo de data/hora, e-mail ou outra coluna que identifique o respondente? | O código não reconhece nenhuma. Sem isso, os relatos não contam para os cinco autores, e o formulário não gera resumo sozinho. Se houver, a coluna seria usada só em memória |
| P10 | O que foi dito aos respondentes sobre o uso das respostas? | Define se a base legal da P2 cobre o novo uso |
| P11 | Existe outra cópia do CSV? | O importador apaga arquivos da pasta de entrada após concluir |

## 3. Decisões de produto e de fontes

Não bloqueiam as Fases 0 e 1.

| # | Pergunta | Recomendação | Necessária para |
| :--- | :--- | :--- | :--- |
| P12 | Facebook: aposentar o scraper com cookies ou buscar permissão? | Aposentar e usar post fixo com link para o formulário | Fase 3 |
| P13 | Quais são os domínios do time, e o que funcionou ou não em cada um? | Preencher a tabela de `02-viabilidade-fontes.md` | Fase 3 |
| P14 | Qual é o orçamento mensal de LLM, e há máquina para modelo local? | Definir o teto antes de escolher o modelo | Fase 2 |
| P15 | Qual modelo substitui `gemini-2.5-flash`? | Escolher após conferir a documentação oficial e testar no conjunto de avaliação | Fase 2 e uso do enriquecimento atual |
| P16 | Quem rotulará as 200 mensagens de avaliação? | Pessoas diferentes das que escrevem os prompts | Fase 2 |
| P17 | Que contato deve aparecer no `User-Agent` do SIGAA? A universidade será avisada? | Usar um endereço do projeto, não pessoal | Fase 3 |
| P18 | O CI deve rodar os testes do pipeline? | Sim, em um job próprio | Qualquer fase |

## 4. Ação que exigirá autorização separada

**P19. Se a Fase 0 encontrar arquivos antigos com nomes reais, eles podem ser apagados?**
Não responda agora. O comando da Fase 0 mostrará caminhos, tamanhos e quantidade de registros. Apagar é irreversível, por isso a pergunta volta com a lista em mãos. Nesta cópia do repositório, a pasta `data-pipeline/data/` não tem arquivos; outras máquinas do time podem ter.

## 5. O que não foi verificado

- **Testes:** P1 foi aprovada e a Fase 0 tem testes (ver `05`). Autorização, idempotência e publicação são da Fase 1 e ainda não têm código nem teste.
- **Termos e limites das plataformas:** a busca na web foi negada. `02-viabilidade-fontes.md` lista as páginas a conferir.
- **`robots.txt` do SIGAA:** não consultado.
- **Exploração da falha da IDE:** concluída por leitura do código, não reproduzida.
