"""Critérios 23, 24, 25, 27, 33 e 40. Dados fictícios, sem rede."""

import json
import os
import sys
import tempfile
import unittest
from datetime import date
from unittest import mock
from io import StringIO
from pathlib import Path

from django.conf import settings
from django.core.management import call_command
from django.db import IntegrityError, connection, transaction
from django.test import TransactionTestCase

from catalog.models import Campus, Departamento, Materia
from coleta import models
from review.models import Avaliacao, ResumoIADocente

PIPELINE = Path(settings.BASE_DIR).parent / "data-pipeline"
if PIPELINE.is_dir():
    sys.path.append(str(PIPELINE))
try:
    from sqlalchemy import JSON, Boolean, Date, DateTime, Integer, Numeric, SmallInteger
    from sqlalchemy import String, Table, Text, UniqueConstraint, Uuid, create_engine

    from src.coleta.fontes import FonteNaoAutorizadaError
    from src.coleta.importacao import importar_arquivo
    from src.contratos.mensagens import NAMESPACE_COLETA
    from src.extractors.generico.importador import Mapeamento
    from src.loaders.coleta_loader import METADATA
    from src.privacidade.catalogo_nomes import CatalogoNomes
    from src.privacidade.chaves import ChaveColeta
except ImportError:  # imagem só do backend, sem o pipeline
    METADATA = None

TIPOS = (
    {}
    if METADATA is None
    else {
        "UUIDField": Uuid,
        "CharField": String,
        "TextField": Text,
        "DateTimeField": DateTime,
        "DateField": Date,
        "BooleanField": Boolean,
        "PositiveIntegerField": Integer,
        "PositiveSmallIntegerField": SmallInteger,
        "JSONField": JSON,
        "DecimalField": Numeric,
    }
)
MODELOS = {m._meta.db_table: m for m in (models.Fonte, models.Mensagem, models.Supressao, models.Opiniao)}


def diferencas(tabela: "Table", modelo) -> list[str]:
    """Colunas, tipos, nulidade, tamanhos e chaves únicas que divergem."""
    campos = {campo.column: campo for campo in modelo._meta.concrete_fields}
    achados = [f"coluna só num lado: {c}" for c in set(campos) ^ set(tabela.columns.keys())]
    for nome in set(campos) & set(tabela.columns.keys()):
        campo, coluna = campos[nome], tabela.columns[nome]
        alvo = campo.target_field if campo.is_relation else campo
        if type(coluna.type) is not TIPOS[alvo.get_internal_type()]:
            achados.append(f"tipo: {nome}")
        if coluna.nullable != campo.null:
            achados.append(f"nulidade: {nome}")
        if alvo.get_internal_type() == "CharField" and coluna.type.length != alvo.max_length:
            achados.append(f"tamanho: {nome}")
    unicas = {
        frozenset(modelo._meta.get_field(f).column for f in c.fields)
        for c in modelo._meta.constraints
        if hasattr(c, "fields")
    }
    for restricao in tabela.constraints:
        if isinstance(restricao, UniqueConstraint):
            if frozenset(restricao.columns.keys()) not in unicas:
                achados.append(f"única sem par no Django: {restricao.columns.keys()}")
    return achados


def _fonte(**campos) -> "models.Fonte":
    base = {
        "plataforma": "generico",
        "identificador": "ficticia",
        "metodo": "arquivo",
        "autorizado_por": "Responsavel Ficticio",
        "autorizado_em": date(2026, 1, 1),
        "autorizacao_referencia": "ata-ficticia",
        "retencao_texto_dias": 90,
        "retencao_derivados_dias": 180,
        "ativa": True,
    }
    return models.Fonte.objects.create(**(base | campos))


@unittest.skipIf(METADATA is None, "data-pipeline ou SQLAlchemy indisponível")
class ParidadeTest(unittest.TestCase):
    def test_pipeline_e_modelos_nao_divergem(self):
        self.assertEqual(set(METADATA.tables), set(MODELOS))
        for nome, modelo in MODELOS.items():
            self.assertEqual(diferencas(METADATA.tables[nome], modelo), [], nome)
        self.assertEqual(NAMESPACE_COLETA, models.NAMESPACE_COLETA)

    def test_a_comparacao_acusa_divergencia(self):
        copia = METADATA.tables["coleta_supressoes"].to_metadata(type(METADATA)())
        copia.columns["motivo"].type = Text()

        self.assertIn("tipo: motivo", diferencas(copia, models.Supressao))


class MigracaoTest(TransactionTestCase):
    def test_aplica_reverte_e_nao_ha_diferenca(self):
        call_command("makemigrations", "coleta", check=True, dry_run=True, stdout=StringIO())
        call_command("migrate", "coleta", "zero", verbosity=0)
        self.assertNotIn("coleta_fontes", connection.introspection.table_names())
        call_command("migrate", "coleta", verbosity=0)
        self.assertIn("coleta_fontes", connection.introspection.table_names())


class RestricoesTest(TransactionTestCase):
    def _recusa(self, criar):
        with self.assertRaises(IntegrityError), transaction.atomic():
            criar()

    def test_banco_recusa_estados_proibidos(self):
        self._recusa(lambda: _fonte(autorizado_por=None))
        fonte = _fonte()
        mensagem = models.Mensagem.objects.create(
            fonte=fonte,
            id_externo_hash="a",
            conteudo_hash="b",
            texto_expira_em="2027-01-01T00:00:00Z",
            derivados_expiram_em="2027-01-01T00:00:00Z",
        )
        campus = Campus.objects.create(sigla="X", nome="Campus Ficticio")
        departamento = Departamento.objects.create(campus=campus, codigo="X", nome="Ficticio")
        materia = Materia.objects.create(
            departamento=departamento, codigo_materia="XXX0001", nome="Ficticia", slug="x"
        )
        opiniao = {"mensagem": mensagem, "origem": "importador", "status_moderacao": "aprovada"}

        self._recusa(lambda: models.Opiniao.objects.create(**opiniao))
        self._recusa(
            lambda: models.Opiniao.objects.create(
                **opiniao,
                materia=materia,
                status_vinculo="resolvido",
                contem_acusacao_grave=True,
            )
        )


@unittest.skipIf(METADATA is None, "data-pipeline ou SQLAlchemy indisponível")
class CargaNoSchemaDjangoTest(TransactionTestCase):
    """O loader do pipeline contra as tabelas criadas pela migração."""

    def setUp(self):
        base = str(connection.settings_dict["NAME"])
        if "memory" in base:
            self.skipTest("exige banco de teste em arquivo (rode com pytest)")
        self.engine = create_engine(f"sqlite:///{base}")
        self.addCleanup(self.engine.dispose)
        pasta = tempfile.TemporaryDirectory(dir=settings.BASE_DIR)
        self.addCleanup(pasta.cleanup)
        self.arquivo = Path(pasta.name) / "relatos.csv"
        # Fixtures fictícias: declara para passar pela trava de dados reais (anexo S2).
        variaveis = mock.patch.dict(os.environ, {"COLETA_DADOS_FICTICIOS": "true"})
        variaveis.start()
        self.addCleanup(variaveis.stop)

    def _importar(self, fonte):
        # A importação apaga o arquivo: recriar a cada chamada.
        self.arquivo.write_text("texto\nA prova foi justa\n", encoding="utf-8")
        return importar_arquivo(
            self.engine,
            fonte.id,
            self.arquivo,
            Mapeamento(texto="texto"),
            ChaveColeta(b"chave-ficticia-de-teste-com-32-bytes"),
            CatalogoNomes(),
        )

    def test_recusa_fonte_sem_autorizacao(self):
        with self.assertRaises(FonteNaoAutorizadaError):
            self._importar(_fonte(ativa=False, autorizado_por=None))

        self.assertEqual(models.Mensagem.objects.count(), 0)

    def test_idempotente_e_em_revisao(self):
        antes = (Avaliacao.objects.count(), ResumoIADocente.objects.count())
        fonte = _fonte()

        self.assertEqual(self._importar(fonte)["novas"], 1)
        self.assertEqual(self._importar(fonte)["duplicadas"], 1)

        opiniao = models.Opiniao.objects.select_related("mensagem").get()
        self.assertEqual(opiniao.status_moderacao, "em_revisao")
        self.assertEqual(opiniao.mensagem.fonte_id, fonte.id)
        self.assertEqual(json.dumps(opiniao.mensagem.metadados), "{}")
        self.assertEqual((Avaliacao.objects.count(), ResumoIADocente.objects.count()), antes)
