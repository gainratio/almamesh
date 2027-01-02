"""Yogas of rank: kendra and trikona lords in relation, and the yogakaraka."""

from __future__ import annotations

from itertools import chain, product

from almamesh.constants.astrology import PlanetName
from almamesh.schemas.astrology import PlanetPosition, SiderealContext, YogaData, YogaFact
from almamesh.yogas.books import bphs, cite
from almamesh.yogas.facts import placed, rules
from almamesh.yogas.lordship import (
    KENDRA_HOUSES,
    TRIKONA_HOUSES,
    house_lord,
    houses_ruled,
    yogakaraka_planet,
)
from almamesh.yogas.primitives import YogaFamily, YogaKind, formation, make_yoga, sambandha

_SRC_RAJA = cite(bphs(39, "33-37"), bphs(41, "28"))
_SRC_YOGAKARAKA = bphs(34, "13")


_RAJA = YogaKind("raja", "Raja Yoga", "raja", "supportive", "Authority, rank, and recognition")
_YOGAKARAKA = YogaKind(
    "yogakaraka",
    "Yogakaraka",
    "raja",
    "supportive",
    "One planet that can bring both rank and good fortune",
)


def _is_raja_pair(kendra: int, trikona: int, k_lord: PlanetName, t_lord: PlanetName) -> bool:
    # A graha never forms a sambandha with itself, and 1-1 is no pairing.
    return k_lord != t_lord and kendra != trikona


def _raja_pairs(chart: SiderealContext) -> list[tuple[PlanetName, PlanetName]]:
    """Distinct (kendra-lord, trikona-lord) planet pairs, deduped."""
    lagna = chart.lagna.sign
    pairs: list[tuple[PlanetName, PlanetName]] = []
    seen: set[frozenset[PlanetName]] = set()
    for kendra, trikona in product(sorted(KENDRA_HOUSES), sorted(TRIKONA_HOUSES)):
        k_lord, t_lord = house_lord(kendra, lagna), house_lord(trikona, lagna)
        key = frozenset({k_lord, t_lord})
        if _is_raja_pair(kendra, trikona, k_lord, t_lord) and key not in seen:
            seen.add(key)
            pairs.append((k_lord, t_lord))
    return pairs


def _rank_houses(chart: SiderealContext, lord: PlanetName) -> list[int]:
    """The kendras and trikonas this planet rules."""
    ruled = houses_ruled(lord, chart.lagna.sign)
    return [house for house in ruled if house in KENDRA_HOUSES | TRIKONA_HOUSES]


def _link(pair: list[PlanetPosition], relation: str) -> YogaFact:
    """How the two lords are linked, as a sentence."""
    if relation == "conjunction":
        return placed(pair)
    planets = [p.name for p in pair]
    if relation == "exchange":
        return YogaFact(kind="swap_signs", planets=planets, houses=sorted(p.house for p in pair))
    return YogaFact(kind="look_at_each_other", planets=planets)


def _raja_yoga(chart: SiderealContext, lords: tuple[PlanetName, PlanetName]) -> list[YogaData]:
    pair = [chart.planets[lord] for lord in lords]
    relation = sambandha(*pair)
    if relation is None:
        return []
    ruled = [_rank_houses(chart, lord) for lord in lords]
    facts = [*map(rules, lords, ruled), _link(pair, relation)]
    houses = [*chain.from_iterable(ruled), *(p.house for p in pair)]
    why = formation(f"raja.kendra_trikona_{relation}", _SRC_RAJA, facts, pair, houses)
    return [make_yoga(chart, _RAJA, [why])]


def rule_raja_kendra_trikona(chart: SiderealContext) -> list[YogaData]:
    """Kendra-lord + trikona-lord in conjunction/exchange/mutual aspect."""
    return [yoga for lords in _raja_pairs(chart) for yoga in _raja_yoga(chart, lords)]


def rule_yogakaraka(chart: SiderealContext) -> list[YogaData]:
    """The lagna's yogakaraka, emitted as a first-class cited flag."""
    planet = yogakaraka_planet(chart.lagna.sign)
    if planet is None:
        return []
    houses, who = _rank_houses(chart, planet), [chart.planets[planet]]
    rule = "yogakaraka.kendra_trikona_lord"
    why = formation(rule, _SRC_YOGAKARAKA, [rules(planet, houses)], who, houses)
    return [make_yoga(chart, _YOGAKARAKA, [why])]


FAMILY = YogaFamily(
    kinds=(_RAJA, _YOGAKARAKA),
    rules=(
        ("raja_kendra_trikona", rule_raja_kendra_trikona),
        ("yogakaraka", rule_yogakaraka),
    ),
)
