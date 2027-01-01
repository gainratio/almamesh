"""Named two-graha conjunctions."""

from __future__ import annotations

from almamesh.constants.astrology import PlanetName
from almamesh.schemas.astrology import SiderealContext, YogaData
from almamesh.yogas.primitives import (
    JUPITER,
    MARS,
    MERCURY,
    MOON,
    SUN,
    formation,
    make_yoga,
    ordinal,
)

_SRC_CONJUNCTION = "Classical two-graha combination (Saravali; 300IC)"


def _conjunction_yoga(
    chart: SiderealContext,
    yoga_name: str,
    rule_id: str,
    a: PlanetName,
    b: PlanetName,
    effects: str,
) -> list[YogaData]:
    pos_a, pos_b = chart.planets[a], chart.planets[b]
    if pos_a.sign != pos_b.sign:
        return []
    description = (
        f"{a.value.capitalize()} and {b.value.capitalize()} conjunct in "
        f"{pos_a.sign.value} (the {ordinal(pos_a.house)})"
    )
    return [
        make_yoga(
            chart,
            name=yoga_name,
            display_name=f"{yoga_name} ({description})",
            category="auspicious",
            description=f"{a.value.capitalize()}-{b.value.capitalize()} conjunction",
            effects=effects,
            planets=[a, b],
            houses=[pos_a.house],
            formation_rules=[
                formation(rule_id, description, _SRC_CONJUNCTION, [a, b], [pos_a.house])
            ],
        )
    ]


def rule_budha_aditya(chart: SiderealContext) -> list[YogaData]:
    """Sun-Mercury conjunction (classical Budha-Aditya combination)."""
    return _conjunction_yoga(
        chart,
        "Budha-Aditya Yoga",
        "budha_aditya.conjunction",
        SUN,
        MERCURY,
        "Sharp intellect, administrative and communicative skill",
    )


def rule_chandra_mangala(chart: SiderealContext) -> list[YogaData]:
    """Moon-Mars conjunction (classical Chandra-Mangala combination)."""
    return _conjunction_yoga(
        chart,
        "Chandra-Mangala Yoga",
        "chandra_mangala.conjunction",
        MOON,
        MARS,
        "Earning drive and material enterprise",
    )


def rule_guru_mangala(chart: SiderealContext) -> list[YogaData]:
    """Mars-Jupiter conjunction — classically Guru-Mangala (NOT 'Kahal')."""
    return _conjunction_yoga(
        chart,
        "Guru-Mangala Yoga",
        "guru_mangala.conjunction",
        MARS,
        JUPITER,
        "Energetic righteousness: courage guided by wisdom",
    )
