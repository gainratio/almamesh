"""Pancha Mahapurusha: one graha, strong by sign, in a kendra from lagna."""

from __future__ import annotations

from almamesh.constants.astrology import Dignity, PlanetName
from almamesh.schemas.astrology import PlanetPosition, SiderealContext, YogaData
from almamesh.yogas.books import cite, phaladeepika, raman
from almamesh.yogas.facts import dignified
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
)

_SRC_MAHAPURUSHA = cite(phaladeepika(6, "1-4"), raman("19-23"))


def _kind(key: str, name: str, effects: str) -> YogaKind:
    return YogaKind(key, name, "mahapurusha", "supportive", effects)


_KIND_OF: dict[PlanetName, YogaKind] = {
    MARS: _kind("ruchaka", "Ruchaka Yoga", "Courage, bold action, and leading others"),
    MERCURY: _kind(
        "bhadra", "Bhadra Yoga", "A sharp mind, speaking well, and the respect of learned people"
    ),
    JUPITER: _kind("hamsa", "Hamsa Yoga", "A fair, good character that people respect"),
    VENUS: _kind("malavya", "Malavya Yoga", "Comfort, pleasure, learning, and a happy home"),
    SATURN: _kind(
        "sasa", "Sasa Yoga", "Authority and good helpers, but also wanting what others have"
    ),
}


def _is_mahapurusha(pos: PlanetPosition) -> bool:
    return pos.house in KENDRA_HOUSES and pos.dignity in (Dignity.OWN, Dignity.EXALTED)


def rule_pancha_mahapurusha(chart: SiderealContext) -> list[YogaData]:
    """Planet in a kendra FROM LAGNA in own or exaltation sign."""
    return [
        _mahapurusha_yoga(chart, kind, chart.planets[planet])
        for planet, kind in _KIND_OF.items()
        if _is_mahapurusha(chart.planets[planet])
    ]


def _mahapurusha_yoga(chart: SiderealContext, kind: YogaKind, pos: PlanetPosition) -> YogaData:
    why = formation("mahapurusha.kendra_dignity", _SRC_MAHAPURUSHA, [dignified(pos)], [pos])
    return make_yoga(chart, kind, [why])


FAMILY = YogaFamily(
    kinds=tuple(_KIND_OF.values()), rules=(("pancha_mahapurusha", rule_pancha_mahapurusha),)
)
