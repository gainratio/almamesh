"""Named two-graha conjunctions."""

from __future__ import annotations

from functools import partial

from almamesh.constants.astrology import PlanetName
from almamesh.schemas.astrology import SiderealContext, YogaData, YogaNature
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
    ordinal,
)


def _conjunction_kind(key: str, name: str, nature: YogaNature, effects: str) -> YogaKind:
    return YogaKind(key, name, "auspicious", nature, effects)


_BUDHA_ADITYA = _conjunction_kind(
    "budha_aditya",
    "Budha-Aditya Yoga",
    "supportive",
    "Sharp intellect, administrative and communicative skill",
)
# 300IC 6 links it with money earned by any means, good or bad, so "mixed".
_CHANDRA_MANGALA = _conjunction_kind(
    "chandra_mangala",
    "Chandra-Mangala Yoga",
    "mixed",
    "Earning drive and material enterprise",
)
# Classically Guru-Mangala, NOT "Kahal".
_GURU_MANGALA = _conjunction_kind(
    "guru_mangala",
    "Guru-Mangala Yoga",
    "supportive",
    "Energetic righteousness: courage guided by wisdom",
)


def _conjunction(
    chart: SiderealContext, kind: YogaKind, a: PlanetName, b: PlanetName, source: str
) -> list[YogaData]:
    pos_a, pos_b = chart.planets[a], chart.planets[b]
    if pos_a.sign != pos_b.sign:
        return []
    description = (
        f"{a.value.capitalize()} and {b.value.capitalize()} conjunct in "
        f"{pos_a.sign.value} (the {ordinal(pos_a.house)})"
    )
    rule_id = f"{kind.key}.conjunction"
    return [
        make_yoga(
            chart,
            kind,
            display_name=f"{kind.name} ({description})",
            description=f"{a.value.capitalize()}-{b.value.capitalize()} conjunction",
            planets=[a, b],
            houses=[pos_a.house],
            formation_rules=[formation(rule_id, description, source, [a, b], [pos_a.house])],
        )
    ]


def _rule(kind: YogaKind, a: PlanetName, b: PlanetName, source: str) -> NamedRule:
    return kind.key, partial(_conjunction, kind=kind, a=a, b=b, source=source)


FAMILY = YogaFamily(
    kinds=(_BUDHA_ADITYA, _CHANDRA_MANGALA, _GURU_MANGALA),
    rules=(
        _rule(_BUDHA_ADITYA, SUN, MERCURY, "300IC 24; Brihat Jataka 14.1"),
        _rule(_CHANDRA_MANGALA, MOON, MARS, "300IC 6; Brihat Jataka 14.2"),
        _rule(_GURU_MANGALA, MARS, JUPITER, "Brihat Jataka 14.3"),
    ),
)
