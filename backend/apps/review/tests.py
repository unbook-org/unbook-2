import json

from catalog.models import Campus, Departamento, Materia, Professor, Turma
from django.test import Client, TestCase
from perfil.models import TransacaoToken


class ReviewApiTestCase(TestCase):
    def setUp(self):
        self.client = Client()
        campus = Campus.objects.create(sigla="DARCY", nome="Campus Darcy Ribeiro")
        dep = Departamento.objects.create(campus=campus, codigo="CIC", nome="Ciência da Computação")
        self.materia = Materia.objects.create(
            departamento=dep,
            codigo_materia="CIC0004",
            nome="Algoritmos e Programação de Computadores",
            slug="cic0004-apc-test",
            nivel_de_ensino="GRADUAÇÃO",
        )
        self.professor = Professor.objects.create(
            departamento=dep,
            nome_completo="Prof Testador",
            slug="prof-testador",
        )
        self.turma = Turma.objects.create(
            materia=self.materia,
            professor=self.professor,
            semestre="2026.2",
            codigo_turma="01",
            horario_bruto="24M12",
        )

        resp_reg = self.client.post(
            "/api/perfil/auth/register",
            data=json.dumps(
                {
                    "nome": "Calouro UnB",
                    "email": "calouro.review@aluno.unb.br",
                    "senha": "password123",
                    "curso_nome": "Ciência da Computação",
                }
            ),
            content_type="application/json",
        )
        self.assertEqual(resp_reg.status_code, 200)
        self.token = resp_reg.json()["token"]

    def _post(self, url: str, data: dict, token: str | None = None):
        headers = {"HTTP_AUTHORIZATION": f"Bearer {token}"} if token else {}
        return self.client.post(
            url, data=json.dumps(data), content_type="application/json", **headers
        )

    def test_fluxo_avaliacao_unbookins_reacao_e_panorama(self):
        # 1. Sem avaliações -> resumo zerado e panorama vazio
        res_vazio = self.client.get(f"/api/reviews/turma?materia_id={self.materia.id}")
        self.assertEqual(res_vazio.status_code, 200)
        self.assertEqual(res_vazio.json()["total_avaliacoes"], 0)
        self.assertEqual(res_vazio.json()["comentarios"], [])

        # 2. Avaliação sem comentário -> +10 U$ (saldo 25 + 10 = 35)
        resp_av1 = self._post(
            "/api/reviews/avaliacoes",
            {
                "materia_id": str(self.materia.id),
                "professor_slug": self.professor.slug,
                "turma_id": str(self.turma.id),
                "resultado": "passei",
                "emoji": "😎",
                "provas_condizentes": True,
                "material_online": True,
                "chamada": "nao",
                "monitoria": True,
                "palavra_percepcao": "didática",
                "semestre": "2026.2",
                "nota": 5,
            },
            token=self.token,
        )
        self.assertEqual(resp_av1.status_code, 200)
        b1 = resp_av1.json()
        self.assertFalse(b1["atualizada"])
        self.assertEqual(b1["unbookins_ganhos"], 10)
        self.assertEqual(b1["saldo_unbookins"], 35)

        # 3. Atualizar mesma avaliação sem comentário -> +0 U$ (sem farm duplicado)
        resp_av2 = self._post(
            "/api/reviews/avaliacoes",
            {
                "materia_id": str(self.materia.id),
                "professor_slug": self.professor.slug,
                "resultado": "passei",
                "emoji": "🙂",
                "nota": 4,
            },
            token=self.token,
        )
        self.assertEqual(resp_av2.status_code, 200)
        self.assertTrue(resp_av2.json()["atualizada"])
        self.assertEqual(resp_av2.json()["unbookins_ganhos"], 0)
        self.assertEqual(resp_av2.json()["saldo_unbookins"], 35)

        # 4. Adicionar comentário (>= 10 chars) -> +5 U$ bônus (saldo 40)
        resp_av3 = self._post(
            "/api/reviews/avaliacoes",
            {
                "materia_id": str(self.materia.id),
                "professor_slug": self.professor.slug,
                "resultado": "passei",
                "emoji": "😎",
                "comentario": "Excelente professor, provas super alinhadas!",
                "nota": 5,
            },
            token=self.token,
        )
        self.assertEqual(resp_av3.status_code, 200)
        b3 = resp_av3.json()
        self.assertEqual(b3["unbookins_ganhos"], 5)
        self.assertEqual(b3["saldo_unbookins"], 40)
        self.assertEqual(len(b3["resumo_turma"]["comentarios"]), 1)

        # 5. Reagir (like -> toggle remove -> dislike)
        av_id = b3["id"]
        r1 = self._post(f"/api/reviews/avaliacoes/{av_id}/reagir", {"tipo": "like"}, token=self.token)
        self.assertEqual(r1.status_code, 200)
        self.assertEqual(r1.json(), {"likes": 1, "dislikes": 0, "minha_reacao": "like"})

        r2 = self._post(f"/api/reviews/avaliacoes/{av_id}/reagir", {"tipo": "like"}, token=self.token)
        self.assertEqual(r2.json(), {"likes": 0, "dislikes": 0, "minha_reacao": None})

        r3 = self._post(f"/api/reviews/avaliacoes/{av_id}/reagir", {"tipo": "dislike"}, token=self.token)
        self.assertEqual(r3.json(), {"likes": 0, "dislikes": 1, "minha_reacao": "dislike"})

        # 6. Panorama na API de matéria
        resp_mat = self.client.get("/api/catalog/materia/CIC0004?nivel=graduacao")
        self.assertEqual(resp_mat.status_code, 200)
        pan = resp_mat.json()["panorama_avaliacoes"]
        self.assertEqual(pan["total_avaliacoes"], 1)
        self.assertEqual(pan["didatico_percentual"], 100)
        self.assertEqual(pan["moleza_percentual"], 100)
        self.assertEqual(pan["dificuldade_label"], "Baixa")

        # 7. Atividade no perfil retorna transações e avaliações
        resp_ativ = self.client.get(
            "/api/perfil/me/atividade", HTTP_AUTHORIZATION=f"Bearer {self.token}"
        )
        self.assertEqual(resp_ativ.status_code, 200)
        ativ = resp_ativ.json()
        self.assertEqual(ativ["unbookins"], 40)
        self.assertEqual(len(ativ["transacoes"]), 3)  # bônus cadastro +10 +5
        self.assertEqual(len(ativ["avaliacoes"]), 1)
        self.assertEqual(ativ["avaliacoes"][0]["codigo_materia"], "CIC0004")
        self.assertEqual(TransacaoToken.objects.count(), 3)
