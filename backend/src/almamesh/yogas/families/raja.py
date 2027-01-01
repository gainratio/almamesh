"""Yogas of rank: kendra and trikona lords in relation, and the yogakaraka."""

from __future__ import annotations

from itertools import product

from almamesh.constants.astrology import PlanetName
from almamesh.schemas.astrology import SiderealContext, YogaData
from almamesh.yogas.lordship import (
    KENDRA_HOUSES,
    TRIKONA_HOUSES,
    house_lord,
    houses_ruled,
    yogakaraka_planet,
)
from almamesh.yogas.primitives import YogaFamily, YogaKind, formation, make_yoga, ordinal, sambandha

_SRC_RAJA = "BPHS, Raja-yoga adhyaya: kendra-lord and trikona-lord in sambandha"
_SRC_YOGAKARAKA = "BPHS, Yogakaraka adhyaya: one graha lording a kendra and a trikona"


_RAJA = YogaKind("raja", "Raja Yoga", "raja", "supportive", "Authority, rise and recognition")
_YOGAKARAKA = YogaKind(
    "yogakaraka",
    "Yogakaraka",
    "raja",
    "supportive",
    "A single graha empowered to confer rank and fortune",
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


def _raja_yoga(chart: SiderealContext, k_lord: PlanetName, t_lord: PlanetName) -> YogaData:
    lagna = chart.lagna.sign
    relation = sambandha(chart.planets[k_lord], chart.planets[t_lord])
    ruled = set(houses_ruled(k_lord, lagna)) | set(houses_ruled(t_lord, lagna))
    houses = sorted(ruled & (KENDRA_HOUSES | TRIKONA_HOUSES))
    placement = sorted({chart.planets[k_lord].house, chart.planets[t_lord].house})
    description = (
        f"{k_lord.value.capitalize()} (kendra lord) and {t_lord.value.capitalize()} "
        f"(trikona lord) in {relation}"
    )
    return make_yoga(
        chart,
        _RAJA,
        display_name=f"Raja Yoga ({description})",
        description="A kendra lord and a trikona lord in sambandha",
        planets=[k_lord, t_lord],
        houses=houses + placement,
        formation_rules=[
            formation(
                f"raja.kendra_trikona_{relation}",
                description,
                _SRC_RAJA,
                [k_lord, t_lord],
                houses + placement,
            )
        ],
    )


def rule_raja_kendra_trikona(chart: SiderealContext) -> list[YogaData]:
    """Kendra-lord + trikona-lord in conjunction/exchange/mutual aspect."""
    return [
        _raja_yoga(chart, k_lord, t_lord)
        for k_lord, t_lord in _raja_pairs(chart)
        if sambandha(chart.planets[k_lord], chart.planets[t_lord]) is not None
    ]


def rule_yogakaraka(chart: SiderealContext) -> list[YogaData]:
    """The lagna's yogakaraka, emitted as a first-class cited flag."""
    planet = yogakaraka_planet(chart.lagna.sign)
    if planet is None:
        return []
    ruled = set(houses_ruled(planet, chart.lagna.sign))
    houses = sorted(ruled & frozenset({4, 5, 7, 9, 10}))
    description = (
        f"{planet.value.capitalize()} lords both a kendra and a trikona "
        f"({' and '.join(ordinal(h) for h in houses)})"
    )
    return [
        make_yoga(
            chart,
            _YOGAKARAKA,
            display_name=f"{planet.value.capitalize()} is Yogakaraka ({description})",
            description=description,
            planets=[planet],
            houses=houses,
            formation_rules=[
                formation(
                    "yogakaraka.kendra_trikona_lord",
                    description,
                    _SRC_YOGAKARAKA,
                    [planet],
                    houses,
                )
            ],
        )
    ]


FAMILY = YogaFamily(
    kinds=(_RAJA, _YOGAKARAKA),
    rules=(
        ("raja_kendra_trikona", rule_raja_kendra_trikona),
        ("yogakaraka", rule_yogakaraka),
    ),
)
