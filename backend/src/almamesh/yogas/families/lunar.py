"""Yogas read from the Moon: Gajakesari, Shakata, Sunapha/Anapha/Durudhara/Kemadruma, Adhi.

The texts disagree on what stops Kemadruma. BPHS 37.11-13 asks that no planet be
with the Moon or in an angle of the chart. Phaladeepika 6.5 reports that others
excuse a Moon in an angle or with a planet, and planets in an angle from the Moon.
Raman (number 5) reports the same exceptions and uses them. All four count here,
each with its own source.
"""

from __future__ import annotations

from collections.abc import Iterable
from functools import partial

from almamesh.constants.astrology import PlanetName
from almamesh.schemas.astrology import PlanetPosition, SiderealContext, YogaData, YogaFact
from almamesh.yogas.books import (
    bphs,
    brihat_jataka,
    cite,
    jataka_parijata,
    phaladeepika,
    raman,
)
from almamesh.yogas.facts import counted_from, in_angles, in_angles_from, on_either_side, placed
from almamesh.yogas.lordship import DUSTHANA_HOUSES, KENDRA_HOUSES, sign_of_house
from almamesh.yogas.primitives import (
    JUPITER,
    MARS,
    MERCURY,
    MOON,
    SATURN,
    VENUS,
    Weakener,
    YogaFamily,
    YogaKind,
    formation,
    make_yoga,
    occupants_of_sign,
    positions,
    sign_distance,
)

# Phaladeepika calls it Kesari. BPHS 36.3-4 gives a stricter form, which also asks for a
# benefic link to Jupiter.
_SRC_GAJAKESARI = cite(raman("1"), phaladeepika(6, "14"))
# The Jataka Parijata leaves out the 12th. Another Shakata, all seven planets in the 1st and
# the 7th house, is a Nabhasa yoga.
_SRC_SHAKATA = cite(phaladeepika(6, "14"), raman("12"))
_SRC_BESIDE_MOON = cite(phaladeepika(6, "5"), bphs(37, "7-10"))
_SRC_KEMADRUMA = cite(phaladeepika(6, "5"), bphs(37, "11-13"))
_SRC_ADHI = cite(bphs(37, "5"), phaladeepika(6, "42"))


_GAJAKESARI = YogaKind(
    "gajakesari",
    "Gajakesari Yoga",
    "auspicious",
    "supportive",
    "Intelligence, a generous nature, and a good name that lasts",
)
_SUNAPHA = YogaKind(
    "sunapha",
    "Sunapha Yoga",
    "chandra",
    "supportive",
    "Money and standing earned by one's own work",
)
_ANAPHA = YogaKind(
    "anapha", "Anapha Yoga", "chandra", "supportive", "Good health, good manners, and a good name"
)
_DURUDHARA = YogaKind(
    "durudhara",
    "Durudhara Yoga",
    "chandra",
    "supportive",
    "Comfort, wealth, generosity, and loyal helpers",
)
# The planets that can sit beside the Moon and count.
_CHANDRA_COUNTABLE = (MARS, MERCURY, JUPITER, VENUS, SATURN)


def _someone_with_moon(chart: SiderealContext) -> list[YogaFact]:
    moon = chart.planets[MOON]
    who = occupants_of_sign(chart, moon.sign, _CHANDRA_COUNTABLE)
    return [placed([moon, *who])] if who else []


def _someone_in_angle(chart: SiderealContext) -> list[YogaFact]:
    who = [p for p in positions(chart, _CHANDRA_COUNTABLE) if p.house in KENDRA_HOUSES]
    return [in_angles(who)] if who else []


def _someone_in_angle_from_moon(chart: SiderealContext) -> list[YogaFact]:
    who = _counted_from_moon(chart, _CHANDRA_COUNTABLE, KENDRA_HOUSES - {1})
    return [in_angles_from(who, chart.planets[MOON])] if who else []


def _in_angle(name: PlanetName, chart: SiderealContext) -> list[YogaFact]:
    planet = chart.planets[name]
    return [in_angles([planet])] if planet.house in KENDRA_HOUSES else []


_moon_in_angle = partial(_in_angle, MOON)


def _counted_from_moon(
    chart: SiderealContext, names: Iterable[PlanetName], numbers: frozenset[int]
) -> list[PlanetPosition]:
    """The planets whose sign, counted from the Moon's own as the 1st, is one of ``numbers``."""
    moon = chart.planets[MOON]
    return [p for p in positions(chart, names) if sign_distance(moon.sign, p.sign) in numbers]


_KEMADRUMA = YogaKind(
    "kemadruma",
    "Kemadruma Yoga",
    "dosha",
    "challenging",
    "Hard times, money worries, and little support",
    weakeners=(
        Weakener(
            "kemadruma.with_moon",
            "cancels",
            cite(bphs(37, "11-13"), phaladeepika(6, "5"), brihat_jataka(13, "3")),
            _someone_with_moon,
        ),
        Weakener(
            "kemadruma.planet_in_angle",
            "cancels",
            cite(bphs(37, "11-13"), raman("5")),
            _someone_in_angle,
        ),
        Weakener(
            "kemadruma.angle_from_moon",
            "cancels",
            cite(phaladeepika(6, "5"), raman("5")),
            _someone_in_angle_from_moon,
        ),
        Weakener(
            "kemadruma.moon_in_angle",
            "cancels",
            cite(phaladeepika(6, "5"), brihat_jataka(13, "3")),
            _moon_in_angle,
        ),
    ),
)
_SHAKATA = YogaKind(
    "shakata",
    "Shakata Yoga",
    "dosha",
    "challenging",
    "Luck that comes and goes, and worry. What is lost can come back",
    weakeners=(
        Weakener("shakata.moon_in_angle", "cancels", phaladeepika(6, "14"), _moon_in_angle),
        Weakener(
            "shakata.jupiter_in_angle",
            "cancels",
            jataka_parijata(7, "108"),
            partial(_in_angle, JUPITER),
        ),
    ),
)
_ADHI = YogaKind(
    "adhi",
    "Adhi Yoga",
    "special",
    "supportive",
    "Leading others, lasting wealth, and looking after family",
)


def rule_gajakesari(chart: SiderealContext) -> list[YogaData]:
    """Jupiter in a kendra (1/4/7/10) counted from the Moon."""
    moon, jupiter = chart.planets[MOON], chart.planets[JUPITER]
    if sign_distance(moon.sign, jupiter.sign) not in KENDRA_HOUSES:
        return []
    together = moon.sign == jupiter.sign
    fact = placed([jupiter, moon]) if together else counted_from([jupiter], moon)
    rule = "gajakesari.jupiter_kendra_from_moon"
    why = formation(rule, _SRC_GAJAKESARI, [fact], [moon, jupiter])
    return [make_yoga(chart, _GAJAKESARI, [why])]


def rule_shakata(chart: SiderealContext) -> list[YogaData]:
    """The Moon in the 6th, 8th or 12th sign from Jupiter."""
    moon, jupiter = chart.planets[MOON], chart.planets[JUPITER]
    if sign_distance(jupiter.sign, moon.sign) not in DUSTHANA_HOUSES:
        return []
    fact = counted_from([moon], jupiter)
    why = formation("shakata.moon_from_jupiter", _SRC_SHAKATA, [fact], [moon, jupiter])
    return [make_yoga(chart, _SHAKATA, [why])]


def rule_chandra_yogas(chart: SiderealContext) -> list[YogaData]:
    """Occupancy of the 2nd/12th from the Moon by non-Sun grahas."""
    moon = chart.planets[MOON]
    after = occupants_of_sign(chart, sign_of_house(2, moon.sign), _CHANDRA_COUNTABLE)
    before = occupants_of_sign(chart, sign_of_house(12, moon.sign), _CHANDRA_COUNTABLE)
    if after and before:
        return [_chandra_yoga(chart, _DURUDHARA, before, after)]
    if after:
        return [_chandra_yoga(chart, _SUNAPHA, [], after)]
    if before:
        return [_chandra_yoga(chart, _ANAPHA, before, [])]
    return [_kemadruma(chart)]


def _chandra_yoga(
    chart: SiderealContext,
    kind: YogaKind,
    before: list[PlanetPosition],
    after: list[PlanetPosition],
) -> YogaData:
    facts = on_either_side(MOON, before, after)
    who = [chart.planets[MOON], *before, *after]
    why = formation(f"chandra.{kind.key}", _SRC_BESIDE_MOON, facts, who)
    return make_yoga(chart, kind, [why])


def _kemadruma(chart: SiderealContext) -> YogaData:
    alone = YogaFact(kind="nobody_beside", other=MOON)
    why = formation("chandra.kemadruma", _SRC_KEMADRUMA, [alone], [chart.planets[MOON]])
    return make_yoga(chart, _KEMADRUMA, [why])


_ADHI_TRIO = (MERCURY, JUPITER, VENUS)


def rule_adhi(chart: SiderealContext) -> list[YogaData]:
    """All three natural benefics (Mer/Jup/Ven) in the 6th/7th/8th from Moon."""
    trio = _counted_from_moon(chart, _ADHI_TRIO, frozenset({6, 7, 8}))
    if len(trio) < len(_ADHI_TRIO):
        return []
    fact = counted_from(trio, chart.planets[MOON])
    why = formation("adhi.benefics_678_from_moon", _SRC_ADHI, [fact], trio)
    return [make_yoga(chart, _ADHI, [why])]


FAMILY = YogaFamily(
    kinds=(_GAJAKESARI, _SHAKATA, _SUNAPHA, _ANAPHA, _DURUDHARA, _KEMADRUMA, _ADHI),
    rules=(
        ("gajakesari", rule_gajakesari),
        ("shakata", rule_shakata),
        ("chandra_yogas", rule_chandra_yogas),
        ("adhi", rule_adhi),
    ),
)
