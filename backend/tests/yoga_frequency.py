"""How often does each yoga form? A check over thousands of made-up births.

    uv run python -m tests.yoga_frequency         # 4,000 births, about a minute
    uv run python -m tests.yoga_frequency 500     # a quicker look

A yoga that never forms, or forms for nearly everyone, usually means the rule is
wrong. The births come from a fixed seed, so every run prints the same table.
"""

from __future__ import annotations

import random
import sys
from collections import Counter
from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from typing import NamedTuple

from almamesh.calculations import calculate_sidereal_context
from almamesh.yogas.catalog import CATALOG
from almamesh.yogas.primitives import YogaKind, is_cancelled

BIRTHS = 4_000
SEED = 1930
FIRST_BIRTH = datetime(1930, 1, 1, tzinfo=UTC)
# 95 years of births, so Saturn goes round three times and every slow pairing gets a turn.
MINUTES_OF_BIRTHS = 95 * 365 * 24 * 60
# Nearly everyone is born closer to the equator than this (Oslo and Helsinki are at 60).
MAX_LATITUDE = 60.0


class Birth(NamedTuple):
    moment: datetime
    latitude: float
    longitude: float


def made_up_births(count: int) -> Iterator[Birth]:
    rng = random.Random(SEED)
    for _ in range(count):
        yield Birth(
            FIRST_BIRTH + timedelta(minutes=rng.randrange(MINUTES_OF_BIRTHS)),
            rng.uniform(-MAX_LATITUDE, MAX_LATITUDE),
            rng.uniform(-180, 180),
        )


class Tally(NamedTuple):
    """Yoga key -> the number of charts, however many times it forms in each."""

    formed: Counter[str]
    standing: Counter[str]  # formed, and nothing in the chart cancels it


def count_yogas(births: int) -> Tally:
    tally = Tally(Counter(), Counter())
    for birth in made_up_births(births):
        yogas = calculate_sidereal_context(*birth, reference_date=birth.moment).yogas
        tally.formed.update({yoga.key for yoga in yogas})
        tally.standing.update({yoga.key for yoga in yogas if not is_cancelled(yoga)})
    return tally


def _share(charts: int, births: int) -> str:
    return f"{100 * charts / births:.1f}%" if charts else "never"


def _row(kind: YogaKind, tally: Tally, births: int) -> str:
    charts = tally.formed[kind.key]
    can_be_cancelled = any(weakener.effect == "cancels" for weakener in kind.weakeners)
    left = _share(tally.standing[kind.key], births) if charts and can_be_cancelled else ""
    cells = (kind.name, kind.key, kind.nature, str(charts), _share(charts, births), left)
    return f"| {' | '.join(cells)} |".replace("|  |", "| |")


def table(tally: Tally, births: int) -> str:
    """Every yoga in the catalogue, the commonest first, as a Markdown table."""
    lines = [
        "| Yoga | Id | Nature | Charts | Share | Share, when the cancelled ones are left out |",
        "| --- | --- | --- | ---: | ---: | ---: |",
    ]
    commonest_first = sorted(CATALOG, key=lambda kind: -tally.formed[kind.key])
    return "\n".join([*lines, *(_row(kind, tally, births) for kind in commonest_first)])


if __name__ == "__main__":
    births = int(sys.argv[1]) if len(sys.argv) > 1 else BIRTHS
    print(table(count_yogas(births), births))
