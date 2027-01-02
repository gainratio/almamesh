"""The yoga a house makes when its ruler is in the 6th, 8th or 12th: Phaladeepika 6.57.

The verse names twelve, one for each house. It gives good meanings for the 6th, 8th
and 12th, so those three are in ``reversal``. It also lets a malefic in the house, or
looking at it, make the yoga. The average chart would then have seven of these nine,
and Raman (103-107) asks only where the ruler is, so that half is left out.

Chapter 15 of the same book says what helps a house. That is what weakens these.
"""

from __future__ import annotations

from collections.abc import Iterable
from functools import partial
from typing import NamedTuple

from almamesh.constants.astrology import Dignity
from almamesh.schemas.astrology import PlanetPosition, SiderealContext, YogaData, YogaFact
from almamesh.yogas.books import cite, phaladeepika, raman
from almamesh.yogas.facts import dignified, looking_at, placed, ruler_placed
from almamesh.yogas.lordship import DUSTHANA_HOUSES, house_lord, sign_of_house
from almamesh.yogas.primitives import (
    Weakener,
    YogaFamily,
    YogaKind,
    aspects,
    formation,
    helpful_planets,
    make_yoga,
)

_SRC_NAMES = phaladeepika(6, "57")


def _ruler(house: int, chart: SiderealContext) -> PlanetPosition:
    return chart.planets[house_lord(house, chart.lagna.sign)]


def _seen_by(
    house: int, chart: SiderealContext, planets: Iterable[PlanetPosition]
) -> list[YogaFact]:
    who = [p for p in planets if aspects(p, sign_of_house(house, chart.lagna.sign))]
    return [looking_at(who, house)] if who else []


def _helper_sees_house(house: int, chart: SiderealContext) -> list[YogaFact]:
    return _seen_by(house, chart, helpful_planets(chart))


def _house_is_helped(house: int, chart: SiderealContext) -> list[YogaFact]:
    """A benefic in the house, or its own ruler looking at it. A benefic ruler cancels instead."""
    helpful, ruler = helpful_planets(chart), _ruler(house, chart)
    inside = [p for p in helpful if p.house == house]
    return [
        *([placed(inside)] if inside else []),
        *_seen_by(house, chart, [] if ruler in helpful else [ruler]),
    ]


def _ruler_is_strong(house: int, chart: SiderealContext) -> list[YogaFact]:
    ruler = _ruler(house, chart)
    return [dignified(ruler)] if ruler.dignity in (Dignity.OWN, Dignity.EXALTED) else []


def _weakeners(key: str, house: int) -> tuple[Weakener, ...]:
    return (
        Weakener(
            f"{key}.helper_sees_house",
            "cancels",
            phaladeepika(15, "5"),
            partial(_helper_sees_house, house),
        ),
        Weakener(
            f"{key}.house_is_helped",
            "softens",
            phaladeepika(15, "1"),
            partial(_house_is_helped, house),
        ),
        Weakener(
            f"{key}.ruler_is_strong",
            "softens",
            phaladeepika(15, "9"),
            partial(_ruler_is_strong, house),
        ),
    )


class _HouseYoga(NamedTuple):
    house: int
    source: str
    kind: YogaKind


def _house_yoga(
    house: int, key: str, name: str, effects: str, source: str = _SRC_NAMES
) -> _HouseYoga:
    weakeners = _weakeners(key, house)
    kind = YogaKind(key, name, "dosha", "challenging", effects, weakeners=weakeners)
    return _HouseYoga(house, source, kind)


# The meanings are in verses 58-68.
_HOUSE_YOGAS = (
    _house_yoga(
        1,
        "avayoga",
        "Avayoga",
        "Being overlooked, money troubles, and a position that isn't secure",
    ),
    _house_yoga(
        2, "nihsva", "Nihsva Yoga", "Money lost to others, unkind words, and the wrong company"
    ),
    _house_yoga(
        3,
        "mriti",
        "Mriti Yoga",
        "Losing to rivals, tiredness, and effort spent on the wrong things. "
        "The name sounds far worse than the meaning",
    ),
    _house_yoga(
        4,
        "kuhu",
        "Kuhu Yoga",
        "Little comfort at home, few friends, and a home or job that doesn't last",
    ),
    _house_yoga(
        5, "pamara", "Pamara Yoga", "Poor judgment, bending the truth, and the wrong company"
    ),
    _house_yoga(
        7,
        "dushkriti",
        "Dushkriti Yoga",
        "Distance from a partner and from family, a restless life, and trouble with authorities",
    ),
    _house_yoga(
        9,
        "nirbhagya",
        "Nirbhagya Yoga",
        "Losing what was inherited, little respect for elders, and little luck",
    ),
    _house_yoga(
        10,
        "duryoga",
        "Duryoga",
        "Hard work that brings little reward or notice, and a life far from home",
        cite(_SRC_NAMES, raman("103")),
    ),
    _house_yoga(
        11,
        "daridra_eleventh",
        "Daridra Yoga of the 11th House",
        "Debts, small earnings, and working for others",
        cite(_SRC_NAMES, raman("104")),
    ),
)


def rule_house_rulers(chart: SiderealContext) -> list[YogaData]:
    """One yoga for each of the nine houses whose ruler is in a dusthana."""
    return [
        _made_by(chart, yoga, ruler)
        for yoga in _HOUSE_YOGAS
        if (ruler := _ruler(yoga.house, chart)).house in DUSTHANA_HOUSES
    ]


def _made_by(chart: SiderealContext, yoga: _HouseYoga, ruler: PlanetPosition) -> YogaData:
    facts = [ruler_placed(ruler, yoga.house)]
    houses = [yoga.house, ruler.house]
    why = formation(f"{yoga.kind.key}.ruler_misplaced", yoga.source, facts, [ruler], houses)
    return make_yoga(chart, yoga.kind, [why])


FAMILY = YogaFamily(
    kinds=tuple(yoga.kind for yoga in _HOUSE_YOGAS),
    rules=(("house_rulers", rule_house_rulers),),
)
