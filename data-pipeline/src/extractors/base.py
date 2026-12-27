from abc import ABC, abstractmethod
from typing import Any, Iterator, Optional

from src.contratos.mensagens import MensagemColetada

class BaseExtractor(ABC):
    """
    Contrato base para todos os extratores de dados do UnBook 2.0.
    Garante que todas as Squads sigam o mesmo padrão de execução.
    """
    
    @abstractmethod
    def extract(self, limit: Optional[int] = None) -> Any:
        """
        Lógica principal de captura de dados.
        Deve retornar os dados brutos ou o caminho do arquivo gerado.
        """
        pass

    def coletar(self, limite: Optional[int] = None) -> Iterator[MensagemColetada]:
        """Mensagens no formato comum. Só conectores de opinião implementam."""
        raise NotImplementedError