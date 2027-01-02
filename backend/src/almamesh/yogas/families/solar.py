"""Yogas read from the Sun: Vesi, Vasi and Ubhayachari."""

from __future__ import annotations

from almamesh.schemas.astrology import PlanetPosition, SiderealContext, YogaData
from almamesh.yogas.books import bphs, cite, phaladeepika
from almamesh.yogas.facts import right_after, right_before
from almamesh.yogas.lordship import sign_of_house
from almamesh.yogas.primitives import (
    JUPITER,
    MARS,
    MERCURY,
    SATURN,
    SUN,
    VENUS,
    YogaFamily,
    YogaKind,
    formation,
    make_yoga,
    occupants_of_sign,
)

_SRC_SURYA_TRIO = cite(bphs(38, "1-4"), phaladeepika(6, "8"))


_SURYA_COUNTABLE = (MARS, MERCURY, JUPITER, VENUS, SATURN)


def _kind(key: str, name: str, effects: str) -> YogaKind:
    """BPHS 38.4: benefics here give good results and malefics the reverse, so "mixed"."""
    turned_round = f"{effects}; the opposite when harsh planets form it"
    return YogaKind(key, name, "surya", "mixed", turned_round)


_VESI = _kind("vesi", "Vesi Yoga", "Being truthful and content, with little money")
_VASI = _kind("vasi", "Vasi Yoga", "Skill, generosity, learning, and a good name")
_UBHAYACHARI = _kind("ubhayachari", "Ubhayachari Yoga", "High standing and happiness")


def rule_surya_yogas(chart: SiderealContext) -> list[YogaData]:
    """Occupancy of the 2nd/12th from the Sun by non-Moon grahas."""
    sun = chart.planets[SUN]
    after = occupants_of_sign(chart, sign_of_house(2, sun.sign), _SURYA_COUNTABLE)
    before = occupants_of_sign(chart, sign_of_house(12, sun.sign), _SURYA_COUNTABLE)
    if after and before:
        return [_surya_yoga(chart, _UBHAYACHARI, before, after)]
    if after:
        return [_surya_yoga(chart, _VESI, [], after)]
    return [_surya_yoga(chart, _VASI, before, [])] if before else []


def _surya_yoga(
    chart: SiderealContext,
    kind: YogaKind,
    before: list[PlanetPosition],
    after: list[PlanetPosition],
) -> YogaData:
    facts = [right_before(before, SUN)] if before else []
    facts += [right_after(after, SUN)] if after else []
    who = [chart.planets[SUN], *before, *after]
    why = formation(f"surya.{kind.key}", _SRC_SURYA_TRIO, facts, who)
    return make_yoga(chart, kind, [why])


FAMILY = YogaFamily(kinds=(_VESI, _VASI, _UBHAYACHARI), rules=(("surya_yogas", rule_surya_yogas),))
