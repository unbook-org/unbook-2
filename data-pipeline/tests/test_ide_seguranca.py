import http.client
import threading
from http.server import ThreadingHTTPServer

import pytest

import ide


@pytest.fixture
def servidor(monkeypatch):
    """IDE em porta local livre, com o executor de processos substituído."""
    chamadas = []

    class Gerente:
        def start(self, cmd):
            chamadas.append("start")
            return True, "ok"

        def stop(self):
            chamadas.append("stop")
            return True, "ok"

    monkeypatch.setattr(ide, "MANAGER", Gerente())
    monkeypatch.setattr(ide, "build_command_from_payload", lambda corpo: ["cmd"])
    server = ThreadingHTTPServer(("127.0.0.1", 0), ide.ScraperIDEHandler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield server.server_address[1], chamadas
    server.shutdown()
    server.server_close()


def _pedir(porta, metodo, caminho, **cabecalhos):
    conexao = http.client.HTTPConnection("127.0.0.1", porta, timeout=5)
    corpo = "{}" if metodo == "POST" else None
    conexao.request(metodo, caminho, body=corpo, headers=cabecalhos)
    resposta = conexao.getresponse()
    resposta.read()
    conexao.close()
    return resposta


@pytest.mark.parametrize("caminho", ["/api/run", "/api/preview", "/api/stop"])
@pytest.mark.parametrize(
    "origem, host, tipo, status",
    [
        ("http://externo.exemplo", None, "application/json", 403),
        (None, None, "application/json", 403),
        ("http://externo.exemplo", "externo.exemplo", "application/json", 403),
        ("local", None, "text/plain", 415),
        ("local", None, None, 415),
    ],
)
def test_post_recusado_nao_executa_nada(servidor, caminho, origem, host, tipo, status):
    porta, chamadas = servidor
    cabecalhos = {"Host": host or f"127.0.0.1:{porta}"}
    if origem:
        cabecalhos["Origin"] = f"http://127.0.0.1:{porta}" if origem == "local" else origem
    if tipo:
        cabecalhos["Content-Type"] = tipo

    assert _pedir(porta, "POST", caminho, **cabecalhos).status == status
    assert chamadas == []


def test_post_da_propria_tela_executa(servidor):
    porta, chamadas = servidor
    cabecalhos = {"Origin": f"http://127.0.0.1:{porta}", "Content-Type": "application/json"}

    for caminho in ("/api/run", "/api/stop"):
        assert _pedir(porta, "POST", caminho, **cabecalhos).status == 200

    assert chamadas == ["start", "stop"]


def test_get_sem_cors_e_so_para_host_local(servidor):
    porta, _ = servidor

    resposta = _pedir(porta, "GET", "/api/presets")

    assert resposta.status == 200
    assert resposta.getheader("Access-Control-Allow-Origin") is None
    assert _pedir(porta, "GET", "/api/presets", Host="externo.exemplo").status == 403


def test_ide_recusa_endereco_nao_local():
    with pytest.raises(ValueError, match="local"):
        ide.start_ide(host="0.0.0.0", open_browser=False)
