"""Yogas read from the Sun: Vesi, Vasi and Ubhayachari, each in its three forms."""

from __future__ import annotations

from typing import NamedTuple

from almamesh.constants.astrology import PlanetName
from almamesh.schemas.astrology import PlanetPosition, SiderealContext, YogaData
from almamesh.yogas.books import bphs, cite, phaladeepika
from almamesh.yogas.facts import helpful_or_harsh, on_either_side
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
    hemming_kind,
    make_yoga,
    natural_benefics,
    occupants_of_sign,
)

_SRC_SURYA_TRIO = cite(bphs(38, "1-4"), phaladeepika(6, "8-10"))

_SURYA_COUNTABLE = (MARS, MERCURY, JUPITER, VENUS, SATURN)


class _Forms(NamedTuple):
    """One yoga, by who forms it. BPHS 38.4: harsh planets turn its results round."""

    helpful: YogaKind
    harsh: YogaKind
    both: YogaKind

    def formed_by(self, who: list[PlanetPosition], helpful: set[PlanetName]) -> YogaKind:
        by_kind = {True: self.helpful, False: self.harsh, None: self.both}
        return by_kind[hemming_kind(who, helpful)]


def _forms(key: str, name: str, good: str, hard: str) -> _Forms:
    weakened = "Helpful and harsh planets form it together, which weakens the good side"
    return _Forms(
        helpful=YogaKind(f"shubha_{key}", f"Shubha {name}", "surya", "supportive", good),
        harsh=YogaKind(f"papa_{key}", f"Papa {name}", "surya", "challenging", hard),
        both=YogaKind(key, name, "surya", "mixed", f"{good}. {weakened}"),
    )


_VESI = _forms(
    "vesi",
    "Vesi Yoga",
    good="Being truthful and content, with little money",
    hard="Speaking badly of others and keeping the wrong company",
)
_VASI = _forms(
    "vasi",
    "Vasi Yoga",
    good="Skill, generosity, learning, and a good name",
    hard="Saying one thing and doing another, and keeping the wrong company",
)
_UBHAYACHARI = _forms(
    "ubhayachari",
    "Ubhayachari Yoga",
    good="High standing and happiness",
    hard="Worry about one's good name, and little money, learning, or luck",
)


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
    forms: _Forms,
    before: list[PlanetPosition],
    after: list[PlanetPosition],
) -> YogaData:
    who = [*before, *after]
    helpful = natural_benefics(chart)
    kind = forms.formed_by(who, helpful)
    facts = [*on_either_side(SUN, before, after), *helpful_or_harsh(who, helpful)]
    why = formation(f"surya.{kind.key}", _SRC_SURYA_TRIO, facts, [chart.planets[SUN], *who])
    return make_yoga(chart, kind, [why])


FAMILY = YogaFamily(
    kinds=(*_VESI, *_VASI, *_UBHAYACHARI), rules=(("surya_yogas", rule_surya_yogas),)
)
