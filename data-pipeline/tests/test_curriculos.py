import unittest

from src.extractors.sigaa.seed.get_curriculos import (
    parse_componente_texto,
    parse_curriculos_curso_html,
    parse_detalhes_curriculo_html,
    parse_lista_cursos_html,
)

FIXTURE_LISTA = """
<table class="listagem">
  <thead>
    <tr><th>Nome</th><th>Grau</th><th>Turno</th><th>Sede</th><th>Modalidade</th><th>Grau2</th><th>Coordenação</th><th></th></tr>
  </thead>
  <tbody>
    <tr><td colspan="8">MAT - DEPARTAMENTO DE MATEMÁTICA</td></tr>
    <tr class="linhaPar">
      <td>MATEMÁTICA</td><td>Bacharelado</td><td>DIURNO</td><td>BRASÍLIA</td><td>Presencial</td><td>Bacharelado</td><td></td>
      <td><a href="/sigaa/public/curso/curriculo.jsf?lc=pt_BR&amp;id=414639">Currículos</a></td>
    </tr>
    <tr><td colspan="8">FCTE - CAMPUS UNB GAMA: FACULDADE DE CIÊNCIAS E TECNOLOGIAS EM ENGENHARIA</td></tr>
    <tr class="linhaImpar">
      <td>ENGENHARIA DE SOFTWARE</td><td>Bacharelado</td><td>DIURNO</td><td>BRASÍLIA</td><td>Presencial</td><td>Bacharelado</td><td>JOHN LENON</td>
      <td><a href="/sigaa/public/curso/portal.jsf?id=414924&amp;lc=pt_BR">Ver</a></td>
    </tr>
    <tr><td colspan="8">FCTS - CAMPUS UNB CEILÂNDIA: FACULDADE DE CIÊNCIAS E TECNOLOGIAS EM SAÚDE</td></tr>
    <tr class="linhaPar">
      <td>ENFERMAGEM</td><td>Enfermeiro</td><td>DIURNO</td><td>BRASÍLIA</td><td>Presencial</td><td>Enfermeiro</td><td>JULIANA</td>
      <td><a href="/sigaa/public/curso/portal.jsf?id=414902">Ver</a></td>
    </tr>
  </tbody>
</table>
"""

FIXTURE_CURRICULOS_CURSO = """
<form method="post" id="formCurriculosCurso" action="/sigaa/public/curso/curriculo.jsf">
  <input type="hidden" value="formCurriculosCurso" name="formCurriculosCurso" />
  <input type="hidden" name="nivel" value="G" />
  <input value="j_id42" type="hidden" name="javax.faces.ViewState" />
  <table>
    <tr class="linha_par">
      <td>Detalhes da Estrutura Curricular 1341/2, Criado em 2024</td>
      <td>Ativa</td>
      <td>
        <a href="#" onclick="jsfcljs(document.getElementById('formCurriculosCurso'),{'formCurriculosCurso:btn1':'formCurriculosCurso:btn1','id':'15894324'},'');return false" title="Visualizar Estrutura Curricular"><img src="/sigaa/img/view.gif"></a>
      </td>
    </tr>
    <tr class="linha_impar">
      <td>Detalhes da Estrutura Curricular 1341/1, Criado em 2016</td>
      <td>Inativa</td>
      <td>
        <a href="#" title="Visualizar Estrutura Curricular" onclick="jsfcljs(document.getElementById('formCurriculosCurso'),{'formCurriculosCurso:btn2':'formCurriculosCurso:btn2','id':'353'},'');return false"><img src="/sigaa/img/view.gif"></a>
      </td>
    </tr>
  </table>
</form>
"""

FIXTURE_DETALHES = """
<form id="formulario" action="/sigaa/public/curso/resumo_curriculo.jsf">
  <table class="formulario" style="width:90%">
    <tbody>
      <tr><th>Código: </th><td>1341/2</td></tr>
      <tr><th>Matriz Curricular: </th><td>MATEMÁTICA/MAT - Bacharelado - Presencial - D</td></tr>
      <tr><th>Período Letivo de Entrada em Vigor: </th><td>2024.2</td></tr>
      <tr><th>Total Mínima: </th><td>2520h</td></tr>
      <tr><th>Subtotal de CH de Aula: </th><td>1500h</td></tr>
      <tr><th>Total:</th><td>1755h</td></tr>
      <tr><th>Carga Horária Optativa Mínima: </th><td>765h</td></tr>
      <tr><th>Carga Horária Complementar Mínima: </th><td>0h</td></tr>
      <tr><th>Carga Horária Máxima de Componentes Eletivos: </th><td>360h</td></tr>
      <tr><th>Carga Horária Máxima por Período Letivo: </th><td>435h</td></tr>
      <tr><th>Carga Horária Mínima por Período Letivo: </th><td>195h</td></tr>
      <tr>
        <th>Prazo Para Conclusão (em semestres): </th>
        <td>
          <table>
            <tr><th>Mínimo: </th><td>6</td><th>Médio: </th><td>8</td><th>Máximo: </th><td>14</td></tr>
          </table>
        </td>
      </tr>
      <tr>
        <td colspan="2">
          <div id="tabs-semestres">
            <div class="yui-content">
              <div id="optativas" style="display: none;">
                <div><span>wrapper</span></div>
                <table>
                  <tr class="linhaPar">
                    <td>ADM0023 - INTRODUÇÃO À ADMINISTRAÇÃO - 60h</td>
                    <td><i>Optativa</i></td>
                    <td><a onclick="jsfcljs(f,{'id':'186731'},'');">Ver</a></td>
                  </tr>
                  <tr class="linhaImpar">
                    <td>MAT0025 - CÁLCULO 1 - 90h</td>
                    <td><i>Optativa</i></td>
                    <td><a onclick="jsfcljs(f,{'id':'177891'},'');">Ver</a></td>
                  </tr>
                </table>
              </div>
              <div id="complementares" style="display: none;">
                <table>
                  <tr class="linhaPar">
                    <td>EXT0001 - EXTENSÃO - ATIVIDADE PRÁTICA - 30h</td>
                    <td><i>Optativa</i></td>
                    <td><a onclick="jsfcljs(f,{'id':'999001'},'');">Ver</a></td>
                  </tr>
                </table>
              </div>
              <div id="semestre1">
                <table>
                  <tr class="linhaPar">
                    <td>MAT0025 - CÁLCULO 1 - 90h</td>
                    <td><i>Obrigatória</i></td>
                    <td><a onclick="jsfcljs(f,{'id':'177891'},'');">Ver</a></td>
                  </tr>
                  <tr class="linhaImpar">
                    <td>CIC0007 - INTRODUÇÃO À CIÊNCIA DA COMPUTAÇÃO - 60h</td>
                    <td><i>Obrigatória</i></td>
                    <td><a onclick="jsfcljs(f,{'id':'177995'},'');">Ver</a></td>
                  </tr>
                </table>
              </div>
            </div>
          </div>
        </td>
      </tr>
    </tbody>
  </table>
</form>
"""


class TestCurriculosParser(unittest.TestCase):
    def test_parse_lista_cursos_html(self):
        cursos = parse_lista_cursos_html(FIXTURE_LISTA)
        self.assertEqual(len(cursos), 3)

        mat = cursos[0]
        self.assertEqual(mat["sigaa_curso_id"], "414639")
        self.assertEqual(mat["departamento_sigla"], "MAT")
        self.assertEqual(mat["coordenador"], "")
        self.assertEqual(mat["nome_exibicao"], "Matemática - Bacharelado (Diurno)")

        es = cursos[1]
        self.assertEqual(es["sigaa_curso_id"], "414924")
        self.assertEqual(es["departamento_sigla"], "FCTE")
        self.assertEqual(es["coordenador"], "JOHN LENON")

        enf = cursos[2]
        self.assertEqual(enf["departamento_sigla"], "FCTS")

    def test_parse_curriculos_curso_html(self):
        action, inputs, ativos = parse_curriculos_curso_html(FIXTURE_CURRICULOS_CURSO)
        self.assertEqual(action, "/sigaa/public/curso/curriculo.jsf")
        self.assertEqual(inputs["javax.faces.ViewState"], "j_id42")
        self.assertEqual(inputs["formCurriculosCurso"], "formCurriculosCurso")
        self.assertEqual(len(ativos), 1)
        self.assertEqual(ativos[0]["codigo_curriculo"], "1341/2")
        self.assertEqual(ativos[0]["ano_criacao"], 2024)
        self.assertEqual(ativos[0]["sigaa_curriculo_id"], "15894324")
        self.assertEqual(ativos[0]["post_params"]["id"], "15894324")

    def test_parse_componente_texto(self):
        self.assertEqual(
            parse_componente_texto("MAT0025 - CÁLCULO 1 - 90h"),
            ("MAT0025", "CÁLCULO 1", 90),
        )
        self.assertEqual(
            parse_componente_texto("ext0001 - EXTENSÃO - ATIVIDADE PRÁTICA - 30h"),
            ("EXT0001", "EXTENSÃO - ATIVIDADE PRÁTICA", 30),
        )
        self.assertIsNone(parse_componente_texto("Carga Horária Total: 150h"))

    def test_parse_detalhes_curriculo_html(self):
        det = parse_detalhes_curriculo_html(FIXTURE_DETALHES)
        self.assertEqual(det["codigo"], "1341/2")
        self.assertEqual(det["periodo_entrada_vigor"], "2024.2")
        self.assertEqual(det["ch_total_minima"], 2520)
        self.assertEqual(det["ch_obrigatoria"], 1755)
        self.assertEqual(det["ch_optativa_minima"], 765)
        self.assertEqual(det["ch_complementar_minima"], 0)
        self.assertEqual(det["ch_max_eletivos"], 360)
        self.assertEqual(det["ch_max_periodo"], 435)
        self.assertEqual(det["ch_min_periodo"], 195)
        self.assertEqual(det["prazo_minimo"], 6)
        self.assertEqual(det["prazo_medio"], 8)
        self.assertEqual(det["prazo_maximo"], 14)

        por_cod = {c["codigo_materia"]: c for c in det["componentes"]}
        # MAT0025 aparece em optativas e semestre1 -> deve prevalecer obrigatória / semestre 1
        self.assertEqual(por_cod["MAT0025"]["natureza"], "obrigatoria")
        self.assertEqual(por_cod["MAT0025"]["semestre_ideal"], 1)
        self.assertEqual(por_cod["MAT0025"]["sigaa_componente_id"], "177891")
        self.assertEqual(por_cod["ADM0023"]["natureza"], "optativa")
        self.assertEqual(por_cod["ADM0023"]["semestre_ideal"], 0)
        self.assertEqual(por_cod["EXT0001"]["tipo_aba"], "complementares")
        self.assertEqual(len(det["componentes"]), 4)


if __name__ == "__main__":
    unittest.main()
