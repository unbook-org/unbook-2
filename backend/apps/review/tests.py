import json

from catalog.models import Campus, Departamento, Materia, Professor, Turma
from django.core.cache import cache
from django.test import Client, TestCase, override_settings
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

        self.token_a = self._registrar("Calouro UnB", "calouro.review@aluno.unb.br")
        self.token_b = self._registrar("Veterano UnB", "veterano.review@aluno.unb.br")

    def _registrar(self, nome: str, email: str) -> str:
        resp_reg = self._post(
            "/api/perfil/auth/register",
            {
                "nome": nome,
                "email": email,
                "senha": "password123",
                "curso_nome": "Ciência da Computação",
            },
        )
        self.assertEqual(resp_reg.status_code, 200)
        return resp_reg.json()["token"]

    def _post(self, url: str, data: dict, token: str | None = None):
        headers = {"HTTP_AUTHORIZATION": f"Bearer {token}"} if token else {}
        return self.client.post(
            url, data=json.dumps(data), content_type="application/json", **headers
        )

    def _patch(self, url: str, data: dict, token: str | None = None):
        headers = {"HTTP_AUTHORIZATION": f"Bearer {token}"} if token else {}
        return self.client.patch(
            url, data=json.dumps(data), content_type="application/json", **headers
        )

    def _delete(self, url: str, token: str | None = None):
        headers = {"HTTP_AUTHORIZATION": f"Bearer {token}"} if token else {}
        return self.client.delete(url, **headers)

    def test_fluxo_avaliacao_unbookins_reacao_e_panorama(self):
        # 1. Sem avaliações -> resumo zerado
        res_vazio = self.client.get(f"/api/reviews/turma?materia_id={self.materia.id}")
        self.assertEqual(res_vazio.status_code, 200)
        self.assertEqual(res_vazio.json()["total_avaliacoes"], 0)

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
            token=self.token_a,
        )
        self.assertEqual(resp_av1.status_code, 200)
        b1 = resp_av1.json()
        self.assertFalse(b1["atualizada"])
        self.assertEqual(b1["unbookins_ganhos"], 10)
        self.assertEqual(b1["saldo_unbookins"], 35)

        # 3. Atualizar mesma avaliação sem comentário -> +0 U$
        resp_av2 = self._post(
            "/api/reviews/avaliacoes",
            {
                "materia_id": str(self.materia.id),
                "professor_slug": self.professor.slug,
                "resultado": "passei",
                "emoji": "🙂",
                "nota": 4,
            },
            token=self.token_a,
        )
        self.assertEqual(resp_av2.status_code, 200)
        self.assertEqual(resp_av2.json()["unbookins_ganhos"], 0)

        # 4. Adicionar comentário com GIF -> +5 U$ (saldo 40)
        resp_av3 = self._post(
            "/api/reviews/avaliacoes",
            {
                "materia_id": str(self.materia.id),
                "professor_slug": self.professor.slug,
                "resultado": "passei",
                "emoji": "😎",
                "comentario": "Excelente professor, provas super alinhadas!",
                "gif_id": "gato_palmas",
                "nota": 5,
            },
            token=self.token_a,
        )
        self.assertEqual(resp_av3.status_code, 200)
        b3 = resp_av3.json()
        self.assertEqual(b3["unbookins_ganhos"], 5)
        self.assertEqual(b3["saldo_unbookins"], 40)
        self.assertEqual(b3["resumo_turma"]["comentarios"][0]["gif_id"], "gato_palmas")
        self.assertTrue(b3["resumo_turma"]["comentarios"][0]["eh_meu"])

        av_id = b3["id"]

        # 5. Permite curtir e remover curtida do próprio comentário
        r_self = self._post(
            f"/api/reviews/avaliacoes/{av_id}/reagir", {"tipo": "like"}, token=self.token_a
        )
        self.assertEqual(r_self.status_code, 200)
        self.assertEqual(r_self.json(), {"likes": 1, "dislikes": 0, "minha_reacao": "like"})
        r_self_off = self._post(
            f"/api/reviews/avaliacoes/{av_id}/reagir", {"tipo": "like"}, token=self.token_a
        )
        self.assertEqual(r_self_off.json(), {"likes": 0, "dislikes": 0, "minha_reacao": None})

        # Outro estudante (B) pode curtir/descurtir livremente
        r1 = self._post(
            f"/api/reviews/avaliacoes/{av_id}/reagir", {"tipo": "like"}, token=self.token_b
        )
        self.assertEqual(r1.json(), {"likes": 1, "dislikes": 0, "minha_reacao": "like"})
        r2 = self._post(
            f"/api/reviews/avaliacoes/{av_id}/reagir", {"tipo": "like"}, token=self.token_b
        )
        self.assertEqual(r2.json(), {"likes": 0, "dislikes": 0, "minha_reacao": None})
        r3 = self._post(
            f"/api/reviews/avaliacoes/{av_id}/reagir", {"tipo": "dislike"}, token=self.token_b
        )
        self.assertEqual(r3.json(), {"likes": 0, "dislikes": 1, "minha_reacao": "dislike"})

        # 6. Panorama e atividade no perfil
        pan = self.client.get("/api/catalog/materia/CIC0004?nivel=graduacao").json()[
            "panorama_avaliacoes"
        ]
        self.assertEqual(pan["total_avaliacoes"], 1)
        self.assertEqual(pan["didatico_percentual"], 100)

        ativ = self.client.get(
            "/api/perfil/me/atividade", HTTP_AUTHORIZATION=f"Bearer {self.token_a}"
        ).json()
        self.assertEqual(ativ["unbookins"], 40)
        self.assertEqual(len(ativ["transacoes"]), 3)
        self.assertEqual(len(ativ["avaliacoes"]), 1)
        self.assertEqual(TransacaoToken.objects.filter(carteira__tokens_simulacao=40).count(), 3)

    def test_editar_deletar_denunciar_e_respostas(self):
        # A cria avaliação com comentário
        resp_av = self._post(
            "/api/reviews/avaliacoes",
            {
                "materia_id": str(self.materia.id),
                "professor_slug": self.professor.slug,
                "comentario": "Comentário original da turma",
                "gif_id": "dancing",
                "nota": 4,
            },
            token=self.token_a,
        )
        av_id = resp_av.json()["id"]

        # B não pode editar nem deletar comentário de A (403)
        self.assertEqual(
            self._patch(
                f"/api/reviews/avaliacoes/{av_id}/comentario",
                {"texto": "Hack"},
                token=self.token_b,
            ).status_code,
            403,
        )
        self.assertEqual(
            self._delete(f"/api/reviews/avaliacoes/{av_id}/comentario", token=self.token_b).status_code,
            403,
        )

        # A edita -> editado == True e novo GIF
        resp_ed = self._patch(
            f"/api/reviews/avaliacoes/{av_id}/comentario",
            {"texto": "Comentário editado!", "gif_id": "nick_wilde"},
            token=self.token_a,
        )
        self.assertEqual(resp_ed.status_code, 200)
        self.assertTrue(resp_ed.json()["editado"])
        self.assertEqual(resp_ed.json()["gif_id"], "nick_wilde")

        # B denuncia -> borda vermelha (denunciado_por_mim) só para B (Opção 3B)
        resp_den = self._post(
            f"/api/reviews/avaliacoes/{av_id}/denunciar",
            {"motivo": "spam", "detalhe": "Teste"},
            token=self.token_b,
        )
        self.assertEqual(resp_den.status_code, 200)
        res_b = self.client.get(
            f"/api/reviews/turma?materia_id={self.materia.id}",
            HTTP_AUTHORIZATION=f"Bearer {self.token_b}",
        ).json()
        res_a = self.client.get(
            f"/api/reviews/turma?materia_id={self.materia.id}",
            HTTP_AUTHORIZATION=f"Bearer {self.token_a}",
        ).json()
        self.assertTrue(res_b["comentarios"][0]["denunciado_por_mim"])
        self.assertFalse(res_a["comentarios"][0]["denunciado_por_mim"])

        # B cria resposta com menção e GIF
        resp_reply = self._post(
            f"/api/reviews/avaliacoes/{av_id}/respostas",
            {
                "texto": "Concordo demais!",
                "mencionado_autor": "Calouro UnB",
                "gif_id": "spongebob",
            },
            token=self.token_b,
        )
        self.assertEqual(resp_reply.status_code, 200)
        rid = resp_reply.json()["id"]
        self.assertEqual(resp_reply.json()["mencionado_autor"], "Calouro UnB")
        self.assertEqual(resp_reply.json()["gif_id"], "spongebob")

        # B pode curtir/desfazer na própria resposta e A também pode curtir
        r_self_rep = self._post(
            f"/api/reviews/respostas/{rid}/reagir", {"tipo": "like"}, token=self.token_b
        )
        self.assertEqual(r_self_rep.status_code, 200)
        self.assertEqual(r_self_rep.json()["likes"], 1)
        self.assertEqual(
            self._post(f"/api/reviews/respostas/{rid}/reagir", {"tipo": "like"}, token=self.token_a).json()["likes"],
            2,
        )

        # B edita e A denuncia resposta
        rep_ed = self._patch(
            f"/api/reviews/respostas/{rid}",
            {"texto": "Concordo 200%!", "gif_id": ""},
            token=self.token_b,
        )
        self.assertEqual(rep_ed.status_code, 200)
        self.assertTrue(rep_ed.json()["editado"])
        self.assertIsNone(rep_ed.json()["gif_id"])
        self.assertEqual(
            self._post(
                f"/api/reviews/respostas/{rid}/denunciar",
                {"motivo": "ofensivo"},
                token=self.token_a,
            ).status_code,
            200,
        )

        # B deleta resposta
        self.assertEqual(
            self._delete(f"/api/reviews/respostas/{rid}", token=self.token_b).status_code,
            200,
        )

        # A deleta comentário (Opção 2A): some de comentarios, mas avaliação continua no Raio-X e saldo fica intacto
        self.assertEqual(
            self._delete(f"/api/reviews/avaliacoes/{av_id}/comentario", token=self.token_a).status_code,
            200,
        )
        res_pos = self.client.get(f"/api/reviews/turma?materia_id={self.materia.id}").json()
        self.assertEqual(res_pos["total_avaliacoes"], 1)
        self.assertEqual(res_pos["comentarios"], [])
        self.assertEqual(
            self.client.get(
                "/api/perfil/me", HTTP_AUTHORIZATION=f"Bearer {self.token_a}"
            ).json()["unbookins"],
            40,
        )

    def test_multiplos_comentarios_livres_nao_sobrescrevem_e_suportam_interacoes(self):
        # A publica 2 comentários livres na mesma turma sem sobrescrever o anterior
        c1 = self._post(
            "/api/reviews/comentarios",
            {
                "materia_id": str(self.materia.id),
                "professor_slug": self.professor.slug,
                "turma_id": str(self.turma.id),
                "texto": "Primeiro comentário sobre as listas",
            },
            token=self.token_a,
        )
        self.assertEqual(c1.status_code, 200)
        c1_id = c1.json()["id"]

        c2 = self._post(
            "/api/reviews/comentarios",
            {
                "materia_id": str(self.materia.id),
                "professor_slug": self.professor.slug,
                "turma_id": str(self.turma.id),
                "texto": "Segundo comentário sobre a P2",
                "gif_id": "nick_wilde",
            },
            token=self.token_a,
        )
        self.assertEqual(c2.status_code, 200)
        c2_id = c2.json()["id"]
        self.assertNotEqual(c1_id, c2_id)

        resumo = self.client.get(
            f"/api/reviews/turma?materia_id={self.materia.id}&professor_slug={self.professor.slug}",
            HTTP_AUTHORIZATION=f"Bearer {self.token_a}",
        ).json()
        # Comentários livres não inflam o total_avaliacoes do Raio-X
        self.assertEqual(resumo["total_avaliacoes"], 0)
        ids = {c["id"] for c in resumo["comentarios"]}
        self.assertEqual(ids, {c1_id, c2_id})

        # B curte, responde e denuncia o comentário 2
        reacao = self._post(
            f"/api/reviews/avaliacoes/{c2_id}/reagir",
            {"tipo": "like"},
            token=self.token_b,
        )
        self.assertEqual(reacao.status_code, 200)
        self.assertEqual(reacao.json()["likes"], 1)

        resp_reply = self._post(
            f"/api/reviews/avaliacoes/{c2_id}/respostas",
            {"texto": "Valeu pela dica!", "mencionado_autor": "Calouro UnB"},
            token=self.token_b,
        )
        self.assertEqual(resp_reply.status_code, 200)
        self.assertEqual(resp_reply.json()["avaliacao_id"], c2_id)

        resp_den = self._post(
            f"/api/reviews/avaliacoes/{c2_id}/denunciar",
            {"motivo": "spam"},
            token=self.token_b,
        )
        self.assertEqual(resp_den.status_code, 200)

        # A edita comentário 1 e exclui comentário 2; comentário 1 continua intacto
        resp_ed = self._patch(
            f"/api/reviews/avaliacoes/{c1_id}/comentario",
            {"texto": "Primeiro comentário atualizado"},
            token=self.token_a,
        )
        self.assertEqual(resp_ed.status_code, 200)
        self.assertTrue(resp_ed.json()["editado"])

        resp_del = self._delete(
            f"/api/reviews/avaliacoes/{c2_id}/comentario", token=self.token_a
        )
        self.assertEqual(resp_del.status_code, 200)

        resumo_final = self.client.get(
            f"/api/reviews/turma?materia_id={self.materia.id}&professor_slug={self.professor.slug}",
            HTTP_AUTHORIZATION=f"Bearer {self.token_a}",
        ).json()
        self.assertEqual(len(resumo_final["comentarios"]), 1)
        self.assertEqual(resumo_final["comentarios"][0]["id"], c1_id)
        self.assertEqual(resumo_final["comentarios"][0]["texto"], "Primeiro comentário atualizado")


@override_settings(
    CACHES={
        "default": {
            "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
            "LOCATION": "test-unbook-perf-cache",
        }
    }
)
class ReviewAndCatalogCacheTestCase(TestCase):
    def setUp(self):
        cache.clear()
        self.client = Client()
        campus = Campus.objects.create(sigla="DARCY", nome="Campus Darcy Ribeiro")
        dep = Departamento.objects.create(campus=campus, codigo="CIC", nome="Ciência da Computação")
        self.materia = Materia.objects.create(
            departamento=dep,
            codigo_materia="CIC0004",
            nome="Algoritmos e Programação de Computadores",
            slug="cic0004-apc-cache-test",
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
        self.token_a = self._registrar("Aluno A", "aluno.a.cache@aluno.unb.br")
        self.token_b = self._registrar("Aluno B", "aluno.b.cache@aluno.unb.br")

    def tearDown(self):
        cache.clear()

    def _registrar(self, nome: str, email: str) -> str:
        resp_reg = self._post(
            "/api/perfil/auth/register",
            {
                "nome": nome,
                "email": email,
                "senha": "password123",
                "curso_nome": "Ciência da Computação",
            },
        )
        self.assertEqual(resp_reg.status_code, 200)
        return resp_reg.json()["token"]

    def _post(self, url: str, data: dict, token: str | None = None):
        headers = {"HTTP_AUTHORIZATION": f"Bearer {token}"} if token else {}
        return self.client.post(
            url, data=json.dumps(data), content_type="application/json", **headers
        )

    def _patch(self, url: str, data: dict, token: str | None = None):
        headers = {"HTTP_AUTHORIZATION": f"Bearer {token}"} if token else {}
        return self.client.patch(
            url, data=json.dumps(data), content_type="application/json", **headers
        )

    def _delete(self, url: str, token: str | None = None):
        headers = {"HTTP_AUTHORIZATION": f"Bearer {token}"} if token else {}
        return self.client.delete(url, **headers)

    def test_resumo_turma_cache_hit_e_cache_control(self):
        url = f"/api/reviews/turma?materia_id={self.materia.id}"
        r1 = self.client.get(url)
        self.assertEqual(r1.status_code, 200)
        self.assertEqual(r1["Cache-Control"], "public, max-age=60, stale-while-revalidate=60")

        with self.assertNumQueries(0):
            r2 = self.client.get(url)
        self.assertEqual(r2.status_code, 200)
        self.assertEqual(r2["Cache-Control"], "public, max-age=60, stale-while-revalidate=60")

        r_auth = self.client.get(url, HTTP_AUTHORIZATION=f"Bearer {self.token_a}")
        self.assertEqual(r_auth.status_code, 200)
        self.assertEqual(r_auth["Cache-Control"], "private, no-store")

    def test_resumo_turma_isola_campos_de_usuario_no_snapshot(self):
        resp_av = self._post(
            "/api/reviews/avaliacoes",
            {
                "materia_id": str(self.materia.id),
                "professor_slug": self.professor.slug,
                "comentario": "Ótima matéria e professor",
                "nota": 5,
            },
            token=self.token_a,
        )
        self.assertEqual(resp_av.status_code, 200)
        av_id = resp_av.json()["id"]

        self.assertEqual(
            self._post(
                f"/api/reviews/avaliacoes/{av_id}/reagir",
                {"tipo": "like"},
                token=self.token_a,
            ).status_code,
            200,
        )
        self.assertEqual(
            self._post(
                f"/api/reviews/avaliacoes/{av_id}/denunciar",
                {"motivo": "spam"},
                token=self.token_b,
            ).status_code,
            200,
        )

        url = f"/api/reviews/turma?materia_id={self.materia.id}"
        res_a = self.client.get(url, HTTP_AUTHORIZATION=f"Bearer {self.token_a}").json()
        res_b = self.client.get(url, HTTP_AUTHORIZATION=f"Bearer {self.token_b}").json()

        self.assertTrue(res_a["ja_avaliou"])
        self.assertTrue(res_a["comentarios"][0]["eh_meu"])
        self.assertEqual(res_a["comentarios"][0]["minha_reacao"], "like")
        self.assertFalse(res_a["comentarios"][0]["denunciado_por_mim"])

        self.assertFalse(res_b["ja_avaliou"])
        self.assertFalse(res_b["comentarios"][0]["eh_meu"])
        self.assertIsNone(res_b["comentarios"][0]["minha_reacao"])
        self.assertTrue(res_b["comentarios"][0]["denunciado_por_mim"])

        for key in res_a["comentarios"][0]:
            self.assertFalse(key.startswith("_"))

    def test_invalidacao_em_todas_mutacoes_e_catalogo(self):
        url_materia = "/api/catalog/materia/CIC0004?nivel=graduacao"
        url_prof = "/api/catalog/professores/prof-testador"
        url_turma = f"/api/reviews/turma?materia_id={self.materia.id}"
        url_pan = f"/api/reviews/materia/{self.materia.id}/panorama"

        # Aquece todos os 4 caches
        self.assertEqual(self.client.get(url_materia).json()["panorama_avaliacoes"]["total_avaliacoes"], 0)
        self.assertEqual(self.client.get(url_prof).json()["resumo_didatica"]["total_avaliacoes"], 0)
        self.assertEqual(self.client.get(url_turma).json()["total_avaliacoes"], 0)
        self.assertEqual(self.client.get(url_pan).json()["total_avaliacoes"], 0)

        # Criar avaliação invalida os 4 endpoints imediatamente
        self.assertEqual(
            self._post(
                "/api/reviews/avaliacoes",
                {
                    "materia_id": str(self.materia.id),
                    "professor_slug": self.professor.slug,
                    "nota": 5,
                },
                token=self.token_a,
            ).status_code,
            200,
        )
        self.assertEqual(self.client.get(url_materia).json()["panorama_avaliacoes"]["total_avaliacoes"], 1)
        self.assertEqual(self.client.get(url_prof).json()["resumo_didatica"]["total_avaliacoes"], 1)
        self.assertEqual(self.client.get(url_turma).json()["total_avaliacoes"], 1)
        self.assertEqual(self.client.get(url_pan).json()["total_avaliacoes"], 1)

        # Criar / editar / reagir / responder / excluir comentário e resposta refletem na hora
        c_resp = self._post(
            "/api/reviews/comentarios",
            {
                "materia_id": str(self.materia.id),
                "professor_slug": self.professor.slug,
                "texto": "Comentário inicial",
            },
            token=self.token_a,
        )
        cid = c_resp.json()["id"]
        self.assertEqual(len(self.client.get(url_turma).json()["comentarios"]), 1)

        self.assertEqual(
            self._patch(
                f"/api/reviews/avaliacoes/{cid}/comentario",
                {"texto": "Comentário editado"},
                token=self.token_a,
            ).status_code,
            200,
        )
        self.assertEqual(self.client.get(url_turma).json()["comentarios"][0]["texto"], "Comentário editado")

        self.assertEqual(
            self._post(
                f"/api/reviews/avaliacoes/{cid}/reagir",
                {"tipo": "like"},
                token=self.token_b,
            ).status_code,
            200,
        )
        self.assertEqual(self.client.get(url_turma).json()["comentarios"][0]["likes"], 1)

        r_resp = self._post(
            f"/api/reviews/avaliacoes/{cid}/respostas",
            {"texto": "Boa dica!"},
            token=self.token_b,
        )
        rid = r_resp.json()["id"]
        self.assertEqual(len(self.client.get(url_turma).json()["comentarios"][0]["respostas"]), 1)

        self.assertEqual(
            self._delete(f"/api/reviews/respostas/{rid}", token=self.token_b).status_code,
            200,
        )
        self.assertEqual(len(self.client.get(url_turma).json()["comentarios"][0]["respostas"]), 0)

        self.assertEqual(
            self._delete(f"/api/reviews/avaliacoes/{cid}/comentario", token=self.token_a).status_code,
            200,
        )
        self.assertEqual(len(self.client.get(url_turma).json()["comentarios"]), 0)

    def test_professor_profile_cache_hit(self):
        url_prof = "/api/catalog/professores/prof-testador"
        r1 = self.client.get(url_prof)
        self.assertEqual(r1.status_code, 200)
        self.assertEqual(r1["Cache-Control"], "public, max-age=300, stale-while-revalidate=120")

        with self.assertNumQueries(0):
            r2 = self.client.get(url_prof)
        self.assertEqual(r2.status_code, 200)
        self.assertEqual(r2.json()["slug"], "prof-testador")
