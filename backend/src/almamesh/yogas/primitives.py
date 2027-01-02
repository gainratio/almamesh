"""Shared parts every yoga rule is built from: relations, benefic nature, the trace."""

from __future__ import annotations

from collections.abc import Callable, Iterable, Sequence
from dataclasses import dataclass
from itertools import chain
from typing import NamedTuple

from almamesh.constants.astrology import SIGN_LORDS, PlanetName, ZodiacSign
from almamesh.schemas.astrology import (
    PlanetPosition,
    SiderealContext,
    YogaCancellation,
    YogaCancellationEffect,
    YogaData,
    YogaFact,
    YogaFormationRule,
    YogaNature,
    YogaTradition,
)
from almamesh.yogas.factors import factors_for, favorability, grade_for
from almamesh.yogas.facts import say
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

# Parashari graha drishti by sign distance (BPHS, Drishti adhyaya): every
# graha aspects the 7th from itself; Mars adds 4/8, Jupiter 5/9, Saturn 3/10.
_ASPECT_DISTANCES: dict[PlanetName, frozenset[int]] = {
    MARS: frozenset({4, 7, 8}),
    JUPITER: frozenset({5, 7, 9}),
    SATURN: frozenset({3, 7, 10}),
}
_DEFAULT_ASPECTS = frozenset({7})


def sign_distance(from_sign: ZodiacSign, to_sign: ZodiacSign) -> int:
    """1-based inclusive count from one sign to another (1..12)."""
    return house_of_sign(to_sign, from_sign)


def aspects(planet: PlanetPosition, sign: ZodiacSign) -> bool:
    """Whole-sign Parashari graha drishti: does ``planet`` aspect ``sign``?"""
    distance = sign_distance(planet.sign, sign)
    return distance in _ASPECT_DISTANCES.get(planet.name, _DEFAULT_ASPECTS)


def beside(target: PlanetPosition, others: Iterable[PlanetPosition]) -> list[PlanetPosition]:
    """Those of ``others`` that share the target's sign."""
    return [p for p in others if p.sign == target.sign and p.name != target.name]


def watching(target: PlanetPosition, others: Iterable[PlanetPosition]) -> list[PlanetPosition]:
    """Those of ``others`` that aspect the target from another sign."""
    return [p for p in others if aspects(p, target.sign)]


def near(target: PlanetPosition, others: Sequence[PlanetPosition]) -> list[PlanetPosition]:
    """Those of ``others`` that share the target's sign, then those that aspect it."""
    return [*beside(target, others), *watching(target, others)]


def distinct(planets: Iterable[PlanetPosition]) -> list[PlanetPosition]:
    """Each planet once, in the order they come."""
    return list({planet.name: planet for planet in planets}.values())


def positions(chart: SiderealContext, names: Iterable[PlanetName]) -> list[PlanetPosition]:
    return [chart.planets[name] for name in names]


class Weakener(NamedTuple):
    """Something that, by the texts, cancels or softens a yoga in a chart that has it."""

    rule: str
    effect: YogaCancellationEffect
    source: str
    found: Callable[[SiderealContext], list[YogaFact]]  # empty = not in this chart


@dataclass(frozen=True, slots=True)
class YogaKind:
    """What is true of a yoga in every chart: its id, its name and what it is taken to mean."""

    key: str
    name: str
    category: str
    nature: YogaNature
    effects: str
    tradition: YogaTradition = "classical"
    weakeners: tuple[Weakener, ...] = ()


OVERALL_SHAPE = "nabhasa"


def is_overall_shape(yoga: YogaData) -> bool:
    """A Nabhasa yoga: made by all seven planets, and felt in every period (BPHS 35.50)."""
    return yoga.category == OVERALL_SHAPE


def is_cancelled(yoga: YogaData) -> bool:
    """The texts say this yoga does not count, because of something else in the chart."""
    return any(found.effect == "cancels" for found in yoga.cancellations)


class YogaFamily(NamedTuple):
    """One module's contribution: every yoga it can print, and the rules that find them."""

    kinds: tuple[YogaKind, ...]
    rules: tuple[NamedRule, ...]


def make_yoga(
    chart: SiderealContext, kind: YogaKind, formation_rules: Sequence[YogaFormationRule]
) -> YogaData:
    """Assemble a fully traced YogaData (grade + factors from real positions)."""
    planets = _by_name(chain.from_iterable(rule.planets for rule in formation_rules))
    houses = sorted(set(chain.from_iterable(rule.houses for rule in formation_rules)))
    involved = positions(chart, planets)
    net, max_favorable, max_unfavorable, strength_pct = favorability(involved, kind.nature)
    return YogaData(
        key=kind.key,
        name=kind.name,
        display_name=kind.name,
        category=kind.category,
        nature=kind.nature,
        tradition=kind.tradition,
        description=" ".join(rule.description for rule in formation_rules),
        effects=kind.effects,
        grade=grade_for(involved, kind.nature),
        strength_factors=factors_for(involved, kind.nature),
        net_marks=net,
        max_favorable=max_favorable,
        max_unfavorable=max_unfavorable,
        strength_pct=strength_pct,
        planets_involved=planets,
        houses_involved=houses,
        planetary_signature=_signature(planets, houses),
        formation_rules=list(formation_rules),
        cancellations=_cancellations(chart, kind),
    )


def _cancellations(chart: SiderealContext, kind: YogaKind) -> list[YogaCancellation]:
    return [
        YogaCancellation(
            rule=weakener.rule,
            effect=weakener.effect,
            description=say(facts),
            source=weakener.source,
            facts=facts,
        )
        for weakener in kind.weakeners
        if (facts := weakener.found(chart))
    ]


def _by_name(planets: Iterable[PlanetName]) -> list[PlanetName]:
    return sorted(set(planets), key=lambda planet: planet.value)


def _signature(planets: list[PlanetName], houses: list[int]) -> str:
    return "_".join([*(p.value for p in planets), *(f"h{h}" for h in houses)])


def formation(
    rule: str,
    source: str,
    facts: Sequence[YogaFact],
    who: Sequence[PlanetPosition],
    houses: Iterable[int] | None = None,
) -> YogaFormationRule:
    """A clause that holds: why, by which text, and the planets and houses it rests on.

    ``houses`` defaults to where the planets are.
    """
    return YogaFormationRule(
        rule=rule,
        description=say(facts),
        source=source,
        planets=_by_name(p.name for p in who),
        houses=sorted({p.house for p in who} if houses is None else set(houses)),
        facts=list(facts),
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


def helpful_planets(chart: SiderealContext) -> list[PlanetPosition]:
    """The natural benefics, always in the same order."""
    benefics = natural_benefics(chart)
    return [chart.planets[name] for name in PlanetName if name in benefics]


def harsh_planets(chart: SiderealContext) -> list[PlanetPosition]:
    """The natural malefics, always in the same order."""
    malefics = natural_malefics(chart)
    return [chart.planets[name] for name in PlanetName if name in malefics]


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
    return aspects(a, b.sign) and aspects(b, a.sign)


def sambandha(a: PlanetPosition, b: PlanetPosition) -> str | None:
    """Strongest classical relation between two grahas, or None."""
    if a.sign == b.sign:
        return "conjunction"
    if in_exchange(a, b):
        return "exchange"
    if _in_mutual_aspect(a, b):
        return "mutual_aspect"
    return None
