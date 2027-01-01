"""Shared parts every yoga rule is built from: relations, benefic nature, the trace."""

from __future__ import annotations

from collections.abc import Callable, Iterable, Sequence
from dataclasses import asdict, dataclass
from typing import NamedTuple

from almamesh.constants.astrology import SIGN_LORDS, PlanetName, ZodiacSign
from almamesh.schemas.astrology import (
    PlanetPosition,
    SiderealContext,
    YogaCancellation,
    YogaData,
    YogaFormationRule,
    YogaNature,
    YogaTradition,
)
from almamesh.yogas.factors import factors_for, favorability, grade_for
from almamesh.yogas.lordship import house_of_sign

SUN = PlanetName.SUN
MOON = PlanetName.MOON
MARS = PlanetName.MARS
MERCURY = PlanetName.MERCURY
JUPITER = PlanetName.JUPITER
VENUS = PlanetName.VENUS
SATURN = PlanetName.SATURN
NODES = (PlanetName.RAHU, PlanetName.KETU)

# One rule = one formation family; each returns ZERO or more fully traced yogas.
# ValueError from a rule marks it malformed (-> YogaRuleError in the engine);
# anything else is a genuine bug and propagates untouched.
RuleFn = Callable[[SiderealContext], list[YogaData]]
NamedRule = tuple[str, RuleFn]

CLASSICAL_SEVEN = (SUN, MOON, MARS, MERCURY, JUPITER, VENUS, SATURN)

_ORDINALS = {1: "1st", 2: "2nd", 3: "3rd"}

# Parashari graha drishti by sign distance (BPHS, Drishti adhyaya): every
# graha aspects the 7th from itself; Mars adds 4/8, Jupiter 5/9, Saturn 3/10.
_ASPECT_DISTANCES: dict[PlanetName, frozenset[int]] = {
    MARS: frozenset({4, 7, 8}),
    JUPITER: frozenset({5, 7, 9}),
    SATURN: frozenset({3, 7, 10}),
}
_DEFAULT_ASPECTS = frozenset({7})


def ordinal(house: int) -> str:
    return _ORDINALS.get(house, f"{house}th")


def in_words(items: Sequence[object]) -> str:
    """``[1, 4, 7]`` -> ``"1, 4 and 7"``."""
    *head, last = (str(item) for item in items)
    return f"{', '.join(head)} and {last}" if head else last


def sign_distance(from_sign: ZodiacSign, to_sign: ZodiacSign) -> int:
    """1-based inclusive count from one sign to another (1..12)."""
    return house_of_sign(to_sign, from_sign)


def aspects(a: PlanetPosition, b: PlanetPosition) -> bool:
    """Whole-sign Parashari graha drishti: does ``a`` aspect ``b``'s sign?"""
    distance = sign_distance(a.sign, b.sign)
    return distance in _ASPECT_DISTANCES.get(a.name, _DEFAULT_ASPECTS)


def positions(chart: SiderealContext, names: Iterable[PlanetName]) -> list[PlanetPosition]:
    return [chart.planets[name] for name in names]


@dataclass(frozen=True, slots=True)
class YogaKind:
    """What is true of a yoga in every chart: its id, its name and what it is taken to mean."""

    key: str
    name: str
    category: str
    nature: YogaNature
    effects: str
    tradition: YogaTradition = "classical"


OVERALL_SHAPE = "nabhasa"


def is_overall_shape(yoga: YogaData) -> bool:
    """A Nabhasa yoga: made by all seven planets, and felt in every period (BPHS 35.50)."""
    return yoga.category == OVERALL_SHAPE


class YogaFamily(NamedTuple):
    """One module's contribution: every yoga it can print, and the rules that find them."""

    kinds: tuple[YogaKind, ...]
    rules: tuple[NamedRule, ...]


def make_yoga(
    chart: SiderealContext,
    kind: YogaKind,
    *,
    display_name: str,
    description: str,
    planets: Iterable[PlanetName],
    houses: Iterable[int],
    formation_rules: list[YogaFormationRule],
    cancellations: Sequence[YogaCancellation] = (),
) -> YogaData:
    """Assemble a fully traced YogaData (grade + factors from real positions)."""
    ordered_planets = sorted(set(planets), key=lambda p: p.value)
    ordered_houses = sorted(set(houses))
    involved = positions(chart, ordered_planets)
    net, max_favorable, max_unfavorable, strength_pct = favorability(involved, kind.nature)
    return YogaData(
        **asdict(kind),
        display_name=display_name,
        description=description,
        grade=grade_for(involved, kind.nature),
        strength_factors=factors_for(involved),
        net_marks=net,
        max_favorable=max_favorable,
        max_unfavorable=max_unfavorable,
        strength_pct=strength_pct,
        planets_involved=ordered_planets,
        houses_involved=ordered_houses,
        planetary_signature=_signature(ordered_planets, ordered_houses),
        formation_rules=formation_rules,
        cancellations=list(cancellations),
    )


def _signature(planets: list[PlanetName], houses: list[int]) -> str:
    return "_".join([*(p.value for p in planets), *(f"h{h}" for h in houses)])


def formation(
    rule: str,
    description: str,
    source: str,
    planets: Iterable[PlanetName],
    houses: Iterable[int],
) -> YogaFormationRule:
    return YogaFormationRule(
        rule=rule,
        description=description,
        source=source,
        planets=sorted(set(planets), key=lambda p: p.value),
        houses=sorted(set(houses)),
    )


def moon_is_waxing(chart: SiderealContext) -> bool:
    """Waxing when the Moon leads the Sun by less than 180 deg."""
    elongation = (chart.planets[MOON].longitude - chart.planets[SUN].longitude) % 360.0
    return elongation < 180.0


def natural_malefics(chart: SiderealContext) -> set[PlanetName]:
    """Sun, Mars, Saturn, the nodes, the waning Moon, and afflicted Mercury."""
    malefics: set[PlanetName] = {SUN, MARS, SATURN, *NODES}
    if not moon_is_waxing(chart):
        malefics.add(MOON)
    mercury_sign = chart.planets[MERCURY].sign
    if any(chart.planets[m].sign == mercury_sign for m in malefics if m != MERCURY):
        malefics.add(MERCURY)
    return malefics


def natural_benefics(chart: SiderealContext) -> set[PlanetName]:
    return set(PlanetName) - natural_malefics(chart)


def occupants_of_sign(
    chart: SiderealContext,
    sign: ZodiacSign,
    include: Iterable[PlanetName],
) -> list[PlanetPosition]:
    return [chart.planets[n] for n in include if chart.planets[n].sign == sign]


def hemming_kind(occupants: list[PlanetPosition], benefics: set[PlanetName]) -> bool | None:
    """True = purely benefic hemming, False = purely malefic, None = mixed."""
    if all(p.name in benefics for p in occupants):
        return True
    if all(p.name not in benefics for p in occupants):
        return False
    return None


def in_exchange(a: PlanetPosition, b: PlanetPosition) -> bool:
    return SIGN_LORDS[a.sign] == b.name and SIGN_LORDS[b.sign] == a.name


def _in_mutual_aspect(a: PlanetPosition, b: PlanetPosition) -> bool:
    return aspects(a, b) and aspects(b, a)


def sambandha(a: PlanetPosition, b: PlanetPosition) -> str | None:
    """Strongest classical relation between two grahas, or None."""
    if a.sign == b.sign:
        return "conjunction"
    if in_exchange(a, b):
        return "exchange"
    if _in_mutual_aspect(a, b):
        return "mutual_aspect"
    return None
