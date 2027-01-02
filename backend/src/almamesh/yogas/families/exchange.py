"""Links between houses through their lords: Parivartana and Dhana."""

from __future__ import annotations

from itertools import combinations
from typing import NamedTuple

from almamesh.schemas.astrology import (
    PlanetPosition,
    SiderealContext,
    YogaData,
    YogaFact,
    YogaNature,
)
from almamesh.yogas.books import phaladeepika, raman
from almamesh.yogas.facts import placed, ruler_placed, rules
from almamesh.yogas.lordship import DUSTHANA_HOUSES, house_lord
from almamesh.yogas.primitives import (
    CLASSICAL_SEVEN,
    YogaFamily,
    YogaKind,
    formation,
    in_exchange,
    make_yoga,
)

_SRC_PARIVARTANA = phaladeepika(6, "32")
_SRC_DHANA = f"{raman('133')}, notes"


def _parivartana_kind(name: str, nature: YogaNature, effects: str) -> YogaKind:
    key, full_name = f"parivartana_{name.lower()}", f"{name} Parivartana Yoga"
    return YogaKind(key, full_name, "special", nature, effects)


# Phaladeepika 6.33-34: Maha helps, Khala swings, Dainya troubles.
_MAHA = _parivartana_kind("Maha", "supportive", "Wealth, fine things, and influence")
_KHALA = _parivartana_kind(
    "Khala", "mixed", "Ups and downs: good fortune at some times, hardship at others"
)
_DAINYA = _parivartana_kind(
    "Dainya", "challenging", "Setbacks, half-finished plans, and trouble from rivals"
)
_DHANA = YogaKind("dhana", "Dhana Yoga", "dhana", "supportive", "Earning money and building wealth")


def _parivartana_subtype(houses: set[int]) -> tuple[YogaKind, str]:
    if houses & DUSTHANA_HOUSES:
        return _DAINYA, "dainya"
    if 3 in houses:
        return _KHALA, "khala"
    return _MAHA, "maha"


def _swap(a: PlanetPosition, b: PlanetPosition) -> YogaFact:
    houses = sorted((a.house, b.house))
    return YogaFact(kind="swap_signs", planets=[a.name, b.name], houses=houses)


def rule_parivartana(chart: SiderealContext) -> list[YogaData]:
    """Mutual sign exchange between two grahas (Maha/Khala/Dainya)."""
    return [
        _parivartana_yoga(chart, chart.planets[a], chart.planets[b])
        for a, b in combinations(CLASSICAL_SEVEN, 2)
        if in_exchange(chart.planets[a], chart.planets[b])
    ]


def _parivartana_yoga(chart: SiderealContext, a: PlanetPosition, b: PlanetPosition) -> YogaData:
    kind, subtype = _parivartana_subtype({a.house, b.house})
    why = formation(f"parivartana.{subtype}", _SRC_PARIVARTANA, [_swap(a, b)], [a, b])
    return make_yoga(chart, kind, [why])


_DHANA_PAIRS = ((2, 5), (2, 9), (2, 11), (5, 11), (9, 11))


class _Link(NamedTuple):
    """One way the lords of two wealth houses are in contact."""

    rule: str
    facts: list[YogaFact]
    lords: list[PlanetPosition]


def _dhana_pair(a: PlanetPosition, b: PlanetPosition, house_a: int, house_b: int) -> _Link | None:
    if a.name == b.name:
        return None  # one graha lording both houses is no pair-relation
    if a.house == house_b and b.house == house_a:
        return _Link("dhana.lords_exchange", [_swap(a, b)], [a, b])
    if a.sign == b.sign:
        facts = [rules(a.name, [house_a]), rules(b.name, [house_b]), placed([a, b])]
        return _Link("dhana.lords_conjunction", facts, [a, b])
    return None


def _dhana_placement(lord: PlanetPosition, own_house: int, other_house: int) -> _Link | None:
    if lord.house != other_house:
        return None
    return _Link("dhana.lord_placed", [ruler_placed(lord, own_house)], [lord])


def _dhana_link(chart: SiderealContext, house_a: int, house_b: int) -> _Link | None:
    """Strongest contact between the lords of one pair of wealth houses, or None."""
    a, b = (chart.planets[house_lord(h, chart.lagna.sign)] for h in (house_a, house_b))
    return (
        _dhana_pair(a, b, house_a, house_b)
        or _dhana_placement(a, house_a, house_b)
        or _dhana_placement(b, house_b, house_a)
    )


def _dhana_yoga(chart: SiderealContext, link: _Link, pair: tuple[int, int]) -> YogaData:
    houses = [*pair, *(lord.house for lord in link.lords)]
    why = formation(link.rule, _SRC_DHANA, link.facts, link.lords, houses)
    return make_yoga(chart, _DHANA, [why])


def rule_dhana(chart: SiderealContext) -> list[YogaData]:
    """Associations among the wealth-house (2/5/9/11) lords."""
    links = ((_dhana_link(chart, *houses), houses) for houses in _DHANA_PAIRS)
    return [_dhana_yoga(chart, link, houses) for link, houses in links if link is not None]


FAMILY = YogaFamily(
    kinds=(_MAHA, _KHALA, _DAINYA, _DHANA),
    rules=(("parivartana", rule_parivartana), ("dhana", rule_dhana)),
)
