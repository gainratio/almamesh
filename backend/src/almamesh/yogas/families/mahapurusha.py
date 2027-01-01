"""Pancha Mahapurusha: one graha, strong by sign, in a kendra from lagna."""

from __future__ import annotations

from almamesh.constants.astrology import Dignity, PlanetName
from almamesh.schemas.astrology import PlanetPosition, SiderealContext, YogaData
from almamesh.yogas.lordship import KENDRA_HOUSES
from almamesh.yogas.primitives import (
    JUPITER,
    MARS,
    MERCURY,
    SATURN,
    VENUS,
    formation,
    make_yoga,
    ordinal,
)

_SRC_MAHAPURUSHA = "BPHS, Pancha-Mahapurusha-yoga adhyaya; Phaladeepika 6.1-2"


_MAHAPURUSHA_NAMES: dict[PlanetName, str] = {
    MARS: "Ruchaka Yoga",
    MERCURY: "Bhadra Yoga",
    JUPITER: "Hamsa Yoga",
    VENUS: "Malavya Yoga",
    SATURN: "Sasa Yoga",
}

_MAHAPURUSHA_EFFECTS: dict[PlanetName, str] = {
    MARS: "Courage, command and martial accomplishment",
    MERCURY: "Intellect, learning and eloquence",
    JUPITER: "Wisdom, virtue and respect",
    VENUS: "Refinement, comforts and artistic grace",
    SATURN: "Discipline, authority and endurance",
}


def rule_pancha_mahapurusha(chart: SiderealContext) -> list[YogaData]:
    """Planet in a kendra FROM LAGNA in own or exaltation sign (BPHS)."""
    out: list[YogaData] = []
    for planet, yoga_name in _MAHAPURUSHA_NAMES.items():
        pos = chart.planets[planet]
        if pos.house not in KENDRA_HOUSES or pos.dignity not in (Dignity.OWN, Dignity.EXALTED):
            continue
        out.append(_mahapurusha_yoga(chart, yoga_name, pos))
    return out


def _mahapurusha_yoga(chart: SiderealContext, yoga_name: str, pos: PlanetPosition) -> YogaData:
    where = f"{pos.name.value.capitalize()} {pos.dignity.value} in the {ordinal(pos.house)}"
    return make_yoga(
        chart,
        name=yoga_name,
        display_name=f"{yoga_name} ({where})",
        category="mahapurusha",
        description="Pancha Mahapurusha: the graha in a kendra from lagna in own/exaltation sign",
        effects=_MAHAPURUSHA_EFFECTS[pos.name],
        planets=[pos.name],
        houses=[pos.house],
        formation_rules=[
            formation(
                "mahapurusha.kendra_dignity",
                f"{where} (kendra from lagna, own/exaltation sign)",
                _SRC_MAHAPURUSHA,
                [pos.name],
                [pos.house],
            )
        ],
    )
