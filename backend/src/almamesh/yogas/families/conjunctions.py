"""Named two-graha conjunctions."""

from __future__ import annotations

from functools import partial

from almamesh.constants.astrology import PlanetName
from almamesh.schemas.astrology import SiderealContext, YogaData, YogaNature
from almamesh.yogas.books import brihat_jataka, cite, raman
from almamesh.yogas.facts import placed
from almamesh.yogas.primitives import (
    JUPITER,
    MARS,
    MERCURY,
    MOON,
    SUN,
    NamedRule,
    YogaFamily,
    YogaKind,
    formation,
    make_yoga,
)


def _conjunction_kind(key: str, name: str, nature: YogaNature, effects: str) -> YogaKind:
    return YogaKind(key, name, "auspicious", nature, effects)


_BUDHA_ADITYA = _conjunction_kind(
    "budha_aditya",
    "Budha-Aditya Yoga",
    "supportive",
    "A clever, skilful mind and a good name",
)
# Raman's number 6 links it with money earned by any means, good or bad, so "mixed".
_CHANDRA_MANGALA = _conjunction_kind(
    "chandra_mangala",
    "Chandra-Mangala Yoga",
    "mixed",
    "A gift for earning money, not always by fair means",
)
# Classically Guru-Mangala, NOT "Kahal".
_GURU_MANGALA = _conjunction_kind(
    "guru_mangala",
    "Guru-Mangala Yoga",
    "supportive",
    "Leading a town or a community, and earning well",
)


def _conjunction(
    chart: SiderealContext, kind: YogaKind, a: PlanetName, b: PlanetName, source: str
) -> list[YogaData]:
    pair = [chart.planets[a], chart.planets[b]]
    if pair[0].sign != pair[1].sign:
        return []
    why = formation(f"{kind.key}.conjunction", source, [placed(pair)], pair)
    return [make_yoga(chart, kind, [why])]


def _rule(kind: YogaKind, a: PlanetName, b: PlanetName, source: str) -> NamedRule:
    return kind.key, partial(_conjunction, kind=kind, a=a, b=b, source=source)


FAMILY = YogaFamily(
    kinds=(_BUDHA_ADITYA, _CHANDRA_MANGALA, _GURU_MANGALA),
    rules=(
        _rule(_BUDHA_ADITYA, SUN, MERCURY, cite(raman("24"), brihat_jataka(14, "1"))),
        _rule(_CHANDRA_MANGALA, MOON, MARS, cite(raman("6"), brihat_jataka(14, "2"))),
        _rule(_GURU_MANGALA, MARS, JUPITER, brihat_jataka(14, "3")),
    ),
)
