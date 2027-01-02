"""Daridra Yoga: chapter 42 of the Brihat Parashara Hora Shastra, "Combinations for Penury".

The chapter lists many forms. A chart that has several of them gets one yoga, with a
reason for each. Where Raman words a form more strictly (numbers 144-153), what he asks
for must hold too. ``docs/YOGAS.md`` lists the verses that are left out, and why.

The chapter calls the rulers of the 2nd and 7th houses marakas.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable, Sequence
from dataclasses import dataclass
from functools import partial
from itertools import chain
from typing import NamedTuple

from almamesh.constants.astrology import SIGN_LORDS, Dignity, PlanetName
from almamesh.navamsa import navamsa_sign
from almamesh.schemas.astrology import PlanetPosition, SiderealContext, YogaData, YogaFact
from almamesh.yogas.books import bphs, cite, jataka_parijata, raman
from almamesh.yogas.facts import (
    dignified,
    in_angles,
    misplaced_hosts,
    placed,
    reaching,
    right_after,
    right_before,
    ruler_placed,
    rules,
    swapped,
)
from almamesh.yogas.lordship import (
    DUSTHANA_HOUSES,
    KENDRA_HOUSES,
    TRIKONA_HOUSES,
    house_lord,
    sign_of_house,
)
from almamesh.yogas.primitives import (
    CLASSICAL_SEVEN,
    JUPITER,
    MARS,
    MERCURY,
    MOON,
    SATURN,
    SUN,
    VENUS,
    Weakener,
    YogaFamily,
    YogaKind,
    aspects,
    beside,
    distinct,
    formation,
    harsh_planets,
    helpful_planets,
    make_yoga,
    near,
    occupants_of_sign,
    positions,
    watching,
)

KETU = PlanetName.KETU
_HARD_HOUSES = tuple(sorted(DUSTHANA_HOUSES))
_MARAKA_HOUSES = (2, 7)


@dataclass(frozen=True, slots=True)
class _Cast:
    """The chart as the verses talk about it: who rules what, who helps and who harms."""

    chart: SiderealContext
    ruler: dict[int, PlanetPosition]
    helpful: list[PlanetPosition]
    harsh: list[PlanetPosition]

    def rulers(self, houses: Iterable[int]) -> list[PlanetPosition]:
        return distinct(self.ruler[house] for house in houses)

    def ruling(self, planet: PlanetPosition, houses: Iterable[int]) -> YogaFact:
        """Which of these houses the planet rules."""
        return rules(planet.name, [h for h in houses if self.ruler[h].name == planet.name])


class _Found(NamedTuple):
    facts: list[YogaFact]
    who: list[PlanetPosition]


class _Form(NamedTuple):
    """One verse: its id, where it is written, and what finds it in a chart."""

    rule: str
    source: str
    find: Callable[[_Cast], _Found | None]


_Near = Callable[[PlanetPosition, Sequence[PlanetPosition]], list[PlanetPosition]]


def _read(chart: SiderealContext) -> _Cast:
    ruler = {house: chart.planets[house_lord(house, chart.lagna.sign)] for house in range(1, 13)}
    return _Cast(chart, ruler, helpful_planets(chart), harsh_planets(chart))


def _marakas_near(cast: _Cast, *targets: PlanetPosition, how: _Near = near) -> _Found | None:
    """Every target has a maraka with it, or looking at it. One for each is reason enough."""
    found = [how(target, cast.rulers(_MARAKA_HOUSES))[:1] for target in targets]
    if not all(found):
        return None
    marakas = distinct(chain.from_iterable(found))
    ruled = [cast.ruling(maraka, _MARAKA_HOUSES) for maraka in marakas]
    return _Found([*ruled, *chain.from_iterable(map(reaching, found, targets))], marakas)


def _unhelped(cast: _Cast, target: PlanetPosition) -> list[YogaFact]:
    """Said when no benefic is with the target or aspects it. Empty when one does."""
    if near(target, cast.helpful):
        return []
    return [YogaFact(kind="no_helper_near", other=target.name)]


def _all_in(planets: Iterable[PlanetPosition], houses: Iterable[int]) -> bool:
    return {planet.house for planet in planets} <= set(houses)


def _first_ruler_swapped_with(house: int, cast: _Cast) -> _Found | None:
    """Verses 2 and 3: the rulers of the 1st and the 12th (or 6th) in each other's houses."""
    first, other = cast.ruler[1], cast.ruler[house]
    marakas = _marakas_near(cast, other)
    if (first.house, other.house) != (house, 1) or marakas is None:
        return None
    return _Found([swapped(first, other), *marakas.facts], [first, other, *marakas.who])


def _ketu_with_rising_sign_or_moon(cast: _Cast) -> _Found | None:
    """Verse 4: Ketu in the 1st house or with the Moon, and the 1st ruler in the 8th."""
    first = cast.ruler[1]
    ketu, moon = positions(cast.chart, (KETU, MOON))
    company = [ketu] if ketu.house == 1 else [moon, ketu]
    if first.house != 8 or len({planet.sign for planet in company}) > 1:
        return None
    return _Found([ruler_placed(first, 1), placed(company)], [first, *company])


def _in_weak_sign(planet: PlanetPosition) -> YogaFact | None:
    """Debilitated, or in the sign of a natural enemy."""
    # ``almamesh.strength`` loads the chart engine, and that reads the yoga catalogue first.
    from almamesh.strength.friendship import Relationship, natural_relationship

    if planet.dignity is Dignity.DEBILITATED:
        return dignified(planet)
    if natural_relationship(planet.name, SIGN_LORDS[planet.sign]) is not Relationship.ENEMY:
        return None
    return YogaFact(kind="is_in_rivals_sign", planets=[planet.name], houses=[planet.house])


def _first_ruler_hurt_and_second_ruler_weak(cast: _Cast) -> _Found | None:
    """Verse 5: the 1st ruler with a malefic in a dusthana, the 2nd ruler in a weak sign."""
    first, second = cast.ruler[1], cast.ruler[2]
    harsh, weak = beside(first, cast.harsh), _in_weak_sign(second)
    if first.house not in DUSTHANA_HOUSES or not harsh or weak is None:
        return None
    facts = [ruler_placed(first, 1), *reaching(harsh, first), rules(second.name, [2]), weak]
    return _Found(facts, [first, *harsh, second])


def _first_ruler_with_hard_ruler(cast: _Cast) -> _Found | None:
    """Verse 6 and Raman 149: the 1st ruler with a dusthana ruler, seen by a malefic only."""
    first = cast.ruler[1]
    company = beside(first, cast.rulers(_HARD_HOUSES))
    seen_by = watching(first, cast.harsh)
    alone = _unhelped(cast, first)
    if not (company and seen_by and alone):
        return None
    ruled = [cast.ruling(planet, _HARD_HOUSES) for planet in company]
    together = placed([first, *company])
    facts = [rules(first.name, [1]), *ruled, together, *reaching(seen_by, first), *alone]
    return _Found(facts, [first, *company, *seen_by])


def _first_ruler_with_saturn(cast: _Cast) -> _Found | None:
    """Verse 6, the other half: the 1st ruler with Saturn, and no benefic to help."""
    first, saturn = cast.ruler[1], cast.chart.planets[SATURN]
    alone = _unhelped(cast, first)
    if not (beside(first, [saturn]) and alone):
        return None
    return _Found([rules(first.name, [1]), placed([first, saturn]), *alone], [first, saturn])


def _fifth_and_ninth_rulers_misplaced(cast: _Cast) -> _Found | None:
    """Verse 7: the 5th ruler in the 6th and the 9th ruler in the 12th, one seen by a maraka."""
    fifth, ninth = cast.ruler[5], cast.ruler[9]
    marakas = _marakas_near(cast, fifth, how=watching) or _marakas_near(cast, ninth, how=watching)
    if (fifth.house, ninth.house) != (6, 12) or marakas is None:
        return None
    facts = [ruler_placed(fifth, 5), ruler_placed(ninth, 9), *marakas.facts]
    return _Found(facts, [fifth, ninth, *marakas.who])


def _rising_with_a_maraka(cast: _Cast, planet: PlanetPosition) -> _Found | None:
    marakas = _marakas_near(cast, planet)
    if planet.house != 1 or planet in cast.rulers((9, 10)) or marakas is None:
        return None
    return _Found([placed([planet]), *marakas.facts], [planet, *marakas.who])


def _harsh_planet_rising(cast: _Cast) -> _Found | None:
    """Verse 8: a malefic in the 1st that rules neither the 9th nor the 10th, with a maraka."""
    return next(filter(None, (_rising_with_a_maraka(cast, planet) for planet in cast.harsh)), None)


def _hosts_of_hard_rulers_misplaced(cast: _Cast) -> _Found | None:
    """Verse 9: the dispositors of the dusthana rulers in dusthanas, hurt by malefics."""
    guests = cast.rulers(_HARD_HOUSES)
    hosts = distinct(cast.chart.planets[SIGN_LORDS[guest.sign]] for guest in guests)
    hurt = all(near(host, cast.harsh) for host in hosts)
    if not (hurt and _all_in(hosts, _HARD_HOUSES)):
        return None
    return _Found([misplaced_hosts(hosts)], hosts)


def _rulers_of_both_rising_signs(cast: _Cast) -> _Found | None:
    """Verse 11 and Raman 153: the rulers of the lagna and the navamsa lagna in dusthanas."""
    first = cast.ruler[1]
    second = cast.chart.planets[SIGN_LORDS[navamsa_sign(cast.chart.lagna.longitude)]]
    marakas = _marakas_near(cast, first, second)
    if first.name == second.name or not _all_in([first, second], _HARD_HOUSES) or not marakas:
        return None
    rising = YogaFact(kind="navamsa_ruler_is_in", planets=[second.name], houses=[second.house])
    return _Found([ruler_placed(first, 1), rising, *marakas.facts], [first, second, *marakas.who])


def _without_nodes(planets: Iterable[PlanetPosition]) -> list[PlanetPosition]:
    return [planet for planet in planets if planet.name in CLASSICAL_SEVEN]


def _helpful_and_harsh_misplaced(cast: _Cast) -> _Found | None:
    """Verse 12: every benefic in a dusthana, every malefic in a kendra or trikona."""
    helpful, harsh = _without_nodes(cast.helpful), _without_nodes(cast.harsh)
    if not (_all_in(helpful, _HARD_HOUSES) and _all_in(harsh, KENDRA_HOUSES | TRIKONA_HOUSES)):
        return None
    facts = [
        YogaFact(kind="helpful_in_hard_houses", planets=[p.name for p in helpful]),
        YogaFact(kind="harsh_in_good_houses", planets=[p.name for p in harsh]),
    ]
    return _Found(facts, [*helpful, *harsh])


def _mars_and_saturn_in_second(cast: _Cast) -> _Found | None:
    """Verses 16-17. With Mercury looking at them the text promises great wealth instead."""
    mars, saturn, mercury = positions(cast.chart, (MARS, SATURN, MERCURY))
    if not _all_in([mars, saturn], [2]) or aspects(mercury, mars.sign):
        return None
    unseen = YogaFact(kind="does_not_look_at_house", planets=[MERCURY], houses=[2])
    return _Found([placed([mars, saturn]), unseen], [mars, saturn])


def _in_second_seen_by(watcher: PlanetName, sitter: PlanetName, cast: _Cast) -> _Found | None:
    """Verses 17-18: the Sun in the 2nd seen by Saturn, or Saturn there seen by the Sun."""
    there, looking = positions(cast.chart, (sitter, watcher))
    if there.house != 2 or not watching(there, [looking]):
        return None
    return _Found([placed([there]), *reaching([looking], there)], [there, looking])


_FORMS = (
    _Form(
        "first_and_twelfth_swap",
        cite(bphs(42, "2"), raman("144")),
        partial(_first_ruler_swapped_with, 12),
    ),
    _Form(
        "first_and_sixth_swap",
        cite(bphs(42, "3"), raman("145")),
        partial(_first_ruler_swapped_with, 6),
    ),
    _Form("ketu_with_rising_sign_or_moon", bphs(42, "4"), _ketu_with_rising_sign_or_moon),
    _Form(
        "first_ruler_hurt_and_second_ruler_weak",
        bphs(42, "5"),
        _first_ruler_hurt_and_second_ruler_weak,
    ),
    _Form(
        "first_ruler_with_hard_ruler",
        cite(bphs(42, "6"), raman("149")),
        _first_ruler_with_hard_ruler,
    ),
    _Form("first_ruler_with_saturn", bphs(42, "6"), _first_ruler_with_saturn),
    _Form("fifth_and_ninth_rulers_misplaced", bphs(42, "7"), _fifth_and_ninth_rulers_misplaced),
    _Form("harsh_planet_rising", cite(bphs(42, "8"), raman("152")), _harsh_planet_rising),
    _Form("hosts_of_hard_rulers_misplaced", bphs(42, "9"), _hosts_of_hard_rulers_misplaced),
    _Form(
        "rulers_of_both_rising_signs",
        cite(bphs(42, "11"), raman("153")),
        _rulers_of_both_rising_signs,
    ),
    _Form("helpful_and_harsh_misplaced", bphs(42, "12"), _helpful_and_harsh_misplaced),
    _Form("mars_and_saturn_in_second", bphs(42, "16-18"), _mars_and_saturn_in_second),
    _Form(
        "sun_in_second_seen_by_saturn",
        bphs(42, "16-18"),
        partial(_in_second_seen_by, SATURN, SUN),
    ),
    _Form(
        "saturn_in_second_seen_by_sun",
        bphs(42, "16-18"),
        partial(_in_second_seen_by, SUN, SATURN),
    ),
)


# --- "Exceptions to the Daridra yoga", Jataka Parijata 7.80 ------------------------------


def _seen_in_an_angle(chart: SiderealContext, name: PlanetName) -> list[YogaFact]:
    jupiter, planet = positions(chart, (JUPITER, name))
    if planet.house not in KENDRA_HOUSES or not watching(planet, [jupiter]):
        return []
    return [in_angles([planet]), *reaching([jupiter], planet)]


def _jupiter_sees_an_angle(chart: SiderealContext) -> list[YogaFact]:
    """The Moon or Venus in a kendra, aspected by Jupiter."""
    return [*_seen_in_an_angle(chart, MOON), *_seen_in_an_angle(chart, VENUS)]


def _jupiter_sees_a_helped_moon(chart: SiderealContext) -> list[YogaFact]:
    """The Moon with a benefic, or between two of them, aspected by Jupiter."""
    moon, jupiter = positions(chart, (MOON, JUPITER))
    company = _with_a_helper(chart, moon) or _between_helpers(chart, moon)
    if not (company and watching(moon, [jupiter])):
        return []
    return [*company, *reaching([jupiter], moon)]


def _with_a_helper(chart: SiderealContext, moon: PlanetPosition) -> list[YogaFact]:
    company = beside(moon, helpful_planets(chart))
    return [placed([moon, *company])] if company else []


def _between_helpers(chart: SiderealContext, moon: PlanetPosition) -> list[YogaFact]:
    helpful = [planet.name for planet in helpful_planets(chart)]
    before, after = (
        occupants_of_sign(chart, sign_of_house(house, moon.sign), helpful) for house in (12, 2)
    )
    return [right_before(before, MOON), right_after(after, MOON)] if before and after else []


_SRC_EXCEPTIONS = jataka_parijata(7, "80")
_DARIDRA = YogaKind(
    "daridra",
    "Daridra Yoga",
    "dosha",
    "challenging",
    "Money that is hard to earn or hard to keep",
    weakeners=(
        Weakener(
            "daridra.jupiter_sees_an_angle", "cancels", _SRC_EXCEPTIONS, _jupiter_sees_an_angle
        ),
        Weakener(
            "daridra.jupiter_sees_a_helped_moon",
            "cancels",
            _SRC_EXCEPTIONS,
            _jupiter_sees_a_helped_moon,
        ),
    ),
)


def rule_daridra(chart: SiderealContext) -> list[YogaData]:
    """One yoga for the chart, with a reason for every verse that fits it."""
    cast = _read(chart)
    why = [
        formation(f"daridra.{form.rule}", form.source, found.facts, found.who)
        for form in _FORMS
        if (found := form.find(cast))
    ]
    return [make_yoga(chart, _DARIDRA, why)] if why else []


FAMILY = YogaFamily(kinds=(_DARIDRA,), rules=(("daridra", rule_daridra),))
