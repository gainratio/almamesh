"""Rewrite the two yoga files the web app's tests read, from the engine.

uv run python -m tests.regen_yoga_catalog
"""

from __future__ import annotations

import json
from pathlib import Path

from pydantic import BaseModel

from almamesh.schemas.astrology import YogaCancellation, YogaFact, YogaFormationRule
from almamesh.yogas.catalog import catalog_document
from tests.yoga_witnesses import every_yoga_seen

TESTDATA = Path(__file__).parents[2] / "testdata"
CATALOG = TESTDATA / "yoga-catalog.json"
REASONS = TESTDATA / "yoga-reasons.json"


class Reason(BaseModel):
    """Facts about a chart, and the English sentence the engine makes of them."""

    english: str
    facts: list[YogaFact]


def _shape(given: YogaFormationRule | YogaCancellation) -> tuple[str, ...]:
    """Two sentences of one shape differ only in the planets and houses they name."""
    return (given.rule, *(fact.kind for fact in given.facts))


def reasons_document() -> str:
    """One example of every sentence the engine can write about a yoga, one to a line."""
    yogas = [yoga for examples in every_yoga_seen().values() for yoga in examples]
    given = [reason for yoga in yogas for reason in (*yoga.formation_rules, *yoga.cancellations)]
    one_of_each = {_shape(reason): reason for reason in reversed(given)}
    examples = [
        Reason(english=reason.description, facts=reason.facts).model_dump_json()
        for _, reason in sorted(one_of_each.items())
    ]
    return "[\n" + ",\n".join(examples) + "\n]\n"


if __name__ == "__main__":
    CATALOG.write_text(json.dumps(catalog_document(), indent=2, ensure_ascii=False) + "\n")
    REASONS.write_text(reasons_document())
