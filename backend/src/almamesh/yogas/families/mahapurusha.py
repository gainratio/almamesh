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
    YogaFamily,
    YogaKind,
    formation,
    make_yoga,
    ordinal,
)

_SRC_MAHAPURUSHA = "Phaladeepika 6.1-4; 300IC 19-23; BPHS, Pancha-Mahapurusha adhyaya"


def _kind(key: str, name: str, effects: str) -> YogaKind:
    return YogaKind(key, name, "mahapurusha", "supportive", effects)


_KIND_OF: dict[PlanetName, YogaKind] = {
    MARS: _kind("ruchaka", "Ruchaka Yoga", "Courage, command and martial accomplishment"),
    MERCURY: _kind("bhadra", "Bhadra Yoga", "Intellect, learning and eloquence"),
    JUPITER: _kind("hamsa", "Hamsa Yoga", "Wisdom, virtue and respect"),
    VENUS: _kind("malavya", "Malavya Yoga", "Refinement, comforts and artistic grace"),
    SATURN: _kind("sasa", "Sasa Yoga", "Discipline, authority and endurance"),
}


def rule_pancha_mahapurusha(chart: SiderealContext) -> list[YogaData]:
    """Planet in a kendra FROM LAGNA in own or exaltation sign (BPHS)."""
    out: list[YogaData] = []
    for planet, kind in _KIND_OF.items():
        pos = chart.planets[planet]
        if pos.house not in KENDRA_HOUSES or pos.dignity not in (Dignity.OWN, Dignity.EXALTED):
            continue
        out.append(_mahapurusha_yoga(chart, kind, pos))
    return out


def _mahapurusha_yoga(chart: SiderealContext, kind: YogaKind, pos: PlanetPosition) -> YogaData:
    where = f"{pos.name.value.capitalize()} {pos.dignity.value} in the {ordinal(pos.house)}"
    return make_yoga(
        chart,
        kind,
        display_name=f"{kind.name} ({where})",
        description="Pancha Mahapurusha: the graha in a kendra from lagna in own/exaltation sign",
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


FAMILY = YogaFamily(
    kinds=tuple(_KIND_OF.values()), rules=(("pancha_mahapurusha", rule_pancha_mahapurusha),)
)
