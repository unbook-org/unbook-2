"""Contrato do que `extractors/legacy/parser.py` emite."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class NotaLegacy(BaseModel):
    """Respostas fechadas do formulário antigo."""

    model_config = ConfigDict(strict=True, extra="forbid")

    recommended: bool | None
    didactics: int | float | None = Field(ge=0, le=10)
    emoji_vibe: str | None
    grade_attained: None
    difficulty: str | None


class ReviewContract(BaseModel):
    """Avaliação sanitizada do formulário UnBook 1.0."""

    model_config = ConfigDict(strict=True, extra="forbid")

    course_code: str | None
    course_name: str | None
    professor_name: str
    campus: str | None
    semester: str | None = Field(pattern=r"^20\d{2}/[12]$")
    rating: NotaLegacy
    comment: str = Field(min_length=1)
    source: Literal["legacy"]
    department: str | None
    modality: str | None
    evaluation_method: str | None
    outcome: Literal["passed", "failed", "dropped"] | None
    requer_atencao: bool  # máscara de nome incerta: revisar o texto
