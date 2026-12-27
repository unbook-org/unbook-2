"""Permite rodar os testes do backend com pytest, sem pytest-django."""

import os
import sys
import uuid
from pathlib import Path

import django
import pytest

BACKEND = Path(__file__).resolve().parent
sys.path.insert(0, str(BACKEND))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()


@pytest.fixture(scope="session", autouse=True)
def banco_de_teste():
    """Banco em arquivo, para o teste da coleta abrir a mesma base com SQLAlchemy."""
    from django.db import connections
    from django.test.utils import (
        setup_databases,
        setup_test_environment,
        teardown_databases,
        teardown_test_environment,
    )

    arquivo = BACKEND / f"teste-{uuid.uuid4().hex}.sqlite3"
    connections["default"].settings_dict["TEST"]["NAME"] = str(arquivo)
    setup_test_environment()
    bancos = setup_databases(verbosity=0, interactive=False)
    yield
    teardown_databases(bancos, verbosity=0)
    teardown_test_environment()
