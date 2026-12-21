import json

from django.test import Client, TestCase


class PerfilAuthApiTestCase(TestCase):
    def setUp(self):
        self.client = Client()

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

    def test_register_login_me_e_patch(self):
        resp_reg = self._post(
            "/api/perfil/auth/register",
            {
                "nome": "Ana UnB",
                "email": "ana.unb@aluno.unb.br",
                "senha": "segredo123",
                "curso_nome": "Engenharia de Software",
            },
        )
        self.assertEqual(resp_reg.status_code, 200)
        body = resp_reg.json()
        token = body["token"]
        self.assertEqual(body["usuario"]["email"], "ana.unb@aluno.unb.br")
        self.assertEqual(body["usuario"]["unbookins"], 25)

        # Duplicado -> 409
        resp_dup = self._post(
            "/api/perfil/auth/register",
            {"nome": "Outra", "email": "ana.unb@aluno.unb.br", "senha": "segredo123"},
        )
        self.assertEqual(resp_dup.status_code, 409)

        # Login errado -> 401
        resp_err = self._post(
            "/api/perfil/auth/login",
            {"email": "ana.unb@aluno.unb.br", "senha": "errada"},
        )
        self.assertEqual(resp_err.status_code, 401)

        # Login ok -> 200
        resp_login = self._post(
            "/api/perfil/auth/login",
            {"email": "ana.unb@aluno.unb.br", "senha": "segredo123"},
        )
        self.assertEqual(resp_login.status_code, 200)

        # /me sem token -> 401
        self.assertEqual(self.client.get("/api/perfil/me").status_code, 401)

        # /me com token inválido -> 401
        self.assertEqual(
            self.client.get("/api/perfil/me", HTTP_AUTHORIZATION="Bearer invalido").status_code,
            401,
        )

        # /me com token válido -> 200
        resp_me = self.client.get("/api/perfil/me", HTTP_AUTHORIZATION=f"Bearer {token}")
        self.assertEqual(resp_me.status_code, 200)
        self.assertEqual(resp_me.json()["apelido_anonimo"], "Ana UnB")

        # PATCH /me atualiza perfil e preferências
        resp_patch = self._patch(
            "/api/perfil/me",
            {
                "apelido_anonimo": "Ana Darcy",
                "semestre_ingresso": "2024.1",
                "sticker_avatar": "coruja",
                "exibir_curso_avaliacoes": False,
                "perfil_privado": True,
            },
            token=token,
        )
        self.assertEqual(resp_patch.status_code, 200)
        self.assertEqual(resp_patch.json()["apelido_anonimo"], "Ana Darcy")
        self.assertEqual(resp_patch.json()["semestre_ingresso"], "2024.1")
        self.assertEqual(resp_patch.json()["sticker_avatar"], "coruja")
        self.assertFalse(resp_patch.json()["exibir_curso_avaliacoes"])
        self.assertTrue(resp_patch.json()["perfil_privado"])
        self.assertIn("atualizado_em", resp_patch.json())

        # GET /me/atividade retorna extrato inicial
        resp_ativ = self.client.get(
            "/api/perfil/me/atividade", HTTP_AUTHORIZATION=f"Bearer {token}"
        )
        self.assertEqual(resp_ativ.status_code, 200)
        self.assertEqual(resp_ativ.json()["unbookins"], 25)
        self.assertEqual(len(resp_ativ.json()["transacoes"]), 1)
        self.assertEqual(resp_ativ.json()["avaliacoes"], [])

    def test_rejeita_email_nao_institucional(self):
        resp = self._post(
            "/api/perfil/auth/register",
            {"nome": "Visitante", "email": "teste@gmail.com", "senha": "segredo123"},
        )
        self.assertEqual(resp.status_code, 400)
