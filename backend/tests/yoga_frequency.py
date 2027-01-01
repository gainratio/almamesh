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
from collections.abc import Iterator, Mapping
from datetime import UTC, datetime, timedelta
from typing import NamedTuple

from almamesh.calculations import calculate_sidereal_context
from almamesh.yogas.catalog import CATALOG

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


def count_yogas(births: int) -> Counter[str]:
    """Yoga key -> the number of charts it forms in, however many times in each."""
    charts_with: Counter[str] = Counter()
    for birth in made_up_births(births):
        chart = calculate_sidereal_context(*birth, reference_date=birth.moment)
        charts_with.update({yoga.key for yoga in chart.yogas})
    return charts_with


def table(charts_with: Mapping[str, int], births: int) -> str:
    """Every yoga in the catalogue, the commonest first, as a Markdown table."""
    lines = [
        "| Yoga | Id | Nature | Charts | Share |",
        "| --- | --- | --- | ---: | ---: |",
    ]
    for kind in sorted(CATALOG, key=lambda kind: -charts_with.get(kind.key, 0)):
        charts = charts_with.get(kind.key, 0)
        share = f"{100 * charts / births:.1f}%" if charts else "never"
        lines.append(f"| {kind.name} | {kind.key} | {kind.nature} | {charts} | {share} |")
    return "\n".join(lines)


if __name__ == "__main__":
    births = int(sys.argv[1]) if len(sys.argv) > 1 else BIRTHS
    print(table(count_yogas(births), births))
