from typing import Annotated, Literal
from unicodedata import normalize

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

Delivery = Literal["neutral", "happy", "sad", "afraid", "angry"]
SuspectId = Literal["A", "B", "C"]
Sentence = Annotated[str, StringConstraints(strip_whitespace=True, min_length=5, max_length=130)]
Story = Annotated[str, StringConstraints(strip_whitespace=True, min_length=12, max_length=360)]
Probability = Annotated[float, Field(ge=0, le=1)]
EMOTIONS: tuple[Delivery, ...] = ("neutral", "happy", "sad", "afraid", "angry")
SUSPECTS: tuple[SuspectId, ...] = ("A", "B", "C")


class Draft(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=70)]
    story: Story
    sentence: Sentence

    @field_validator("title", "story", "sentence")
    @classmethod
    def native_hindi(cls, value: str) -> str:
        if not any("\u0900" <= character <= "\u097f" for character in value):
            raise ValueError("Use Hindi in Devanagari.")
        return normalize("NFC", value)


class DraftBatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    drafts: list[Draft] = Field(min_length=1, max_length=16)


class Suspect(BaseModel):
    id: SuspectId
    speaker: str
    delivery: Delivery


class Case(Draft):
    id: str = Field(pattern=r"^c\d{2}$")
    level: Literal[1] = 1
    lang: Literal["hi-IN"] = "hi-IN"
    evidence: str
    target_delivery: Delivery
    suspects: tuple[Suspect, Suspect, Suspect]
    culprit: SuspectId
    prism: dict[Delivery, Probability]
