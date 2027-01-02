"""Daridra Yoga: each form in chapter 42 of the Brihat Parashara Hora Shastra, and a near miss."""

from __future__ import annotations

from typing import NamedTuple

import pytest

from almamesh.constants.astrology import PlanetName, ZodiacSign
from almamesh.schemas.astrology import SiderealContext, YogaData
from tests.yoga_builders import Placement, make_chart
from tests.yoga_witnesses import yogas_in

SUN, MOON, MARS = PlanetName.SUN, PlanetName.MOON, PlanetName.MARS
MERCURY, JUPITER = PlanetName.MERCURY, PlanetName.JUPITER
VENUS, SATURN = PlanetName.VENUS, PlanetName.SATURN
RAHU, KETU = PlanetName.RAHU, PlanetName.KETU
Z = ZodiacSign

Moves = dict[PlanetName, Placement]


def _daridra(chart: SiderealContext) -> list[YogaData]:
    return [yoga for yoga in yogas_in(chart) if yoga.key == "daridra"]


def _forms(chart: SiderealContext) -> set[str]:
    """Which forms of the yoga this chart has."""
    return {
        rule.rule.removeprefix("daridra.")
        for yoga in _daridra(chart)
        for rule in yoga.formation_rules
    }


class Form(NamedTuple):
    name: str
    lagna: ZodiacSign
    placed: Moves
    near_miss: Moves  # the one move that takes the form away


# Aries rising: Mars rules the 1st and 8th, Venus the 2nd and 7th, Mercury the 6th,
# Jupiter the 9th and 12th, Saturn the 10th, and the Sun the 5th.
FORMS = (
    Form(
        "first_and_twelfth_swap",
        Z.ARIES,
        {MARS: Z.PISCES, JUPITER: Z.ARIES, VENUS: Z.LIBRA},
        {VENUS: Z.TAURUS},
    ),
    Form(
        "first_and_sixth_swap",
        Z.ARIES,
        {MARS: Z.VIRGO, MERCURY: Z.ARIES, VENUS: Z.LIBRA, RAHU: Z.LEO, KETU: Z.AQUARIUS},
        {VENUS: Z.TAURUS},
    ),
    Form(
        "ketu_with_rising_sign_or_moon",
        Z.ARIES,
        {MARS: Z.SCORPIO, KETU: Z.ARIES, RAHU: Z.LIBRA, SATURN: Z.AQUARIUS},
        {MARS: Z.SAGITTARIUS},
    ),
    Form(
        "ketu_with_rising_sign_or_moon",
        Z.ARIES,
        {MARS: Z.SCORPIO, MOON: Z.PISCES, SATURN: Z.AQUARIUS},
        {MOON: Z.AQUARIUS},
    ),
    Form(
        "first_ruler_hurt_and_second_ruler_weak",
        Z.ARIES,
        {MARS: Z.PISCES, KETU: Z.PISCES, RAHU: Z.VIRGO, VENUS: Z.CANCER},
        {VENUS: Z.TAURUS},
    ),
    Form(
        "first_ruler_with_hard_ruler",
        Z.ARIES,
        {MARS: Z.GEMINI, MERCURY: Z.GEMINI, JUPITER: Z.TAURUS, SATURN: Z.SAGITTARIUS},
        {JUPITER: Z.SAGITTARIUS},
    ),
    Form(
        "first_ruler_with_hard_ruler",
        Z.ARIES,
        {MARS: Z.GEMINI, MERCURY: Z.GEMINI, JUPITER: Z.TAURUS, SATURN: Z.SAGITTARIUS},
        {SATURN: Z.AQUARIUS},
    ),
    Form(
        "first_ruler_with_saturn",
        Z.ARIES,
        {MARS: Z.CAPRICORN, SATURN: Z.CAPRICORN, VENUS: Z.PISCES},
        {VENUS: Z.CAPRICORN},
    ),
    Form(
        "fifth_and_ninth_rulers_misplaced",
        Z.ARIES,
        {SUN: Z.VIRGO, JUPITER: Z.PISCES, VENUS: Z.PISCES, MARS: Z.LEO},
        {VENUS: Z.AQUARIUS},
    ),
    Form(
        "harsh_planet_rising",
        Z.ARIES,
        {SUN: Z.ARIES, VENUS: Z.LIBRA},
        {SUN: Z.TAURUS},
    ),
    Form(
        "hosts_of_hard_rulers_misplaced",
        Z.ARIES,
        {
            MARS: Z.AQUARIUS,
            MERCURY: Z.CAPRICORN,
            SATURN: Z.SCORPIO,
            RAHU: Z.SCORPIO,
            KETU: Z.TAURUS,
        },
        {SATURN: Z.SAGITTARIUS},
    ),
    # At 15 degrees of Aries the navamsa rising sign is Leo, which the Sun rules.
    Form(
        "rulers_of_both_rising_signs",
        Z.ARIES,
        {MARS: Z.VIRGO, SUN: Z.VIRGO, VENUS: Z.PISCES, RAHU: Z.LEO, KETU: Z.AQUARIUS},
        {VENUS: Z.AQUARIUS},
    ),
    Form(
        "helpful_and_harsh_misplaced",
        Z.ARIES,
        {
            SUN: Z.ARIES,
            MARS: Z.CANCER,
            SATURN: Z.CAPRICORN,
            MOON: Z.CAPRICORN,
            MERCURY: Z.PISCES,
            JUPITER: Z.VIRGO,
            VENUS: Z.SCORPIO,
            RAHU: Z.LEO,
            KETU: Z.AQUARIUS,
        },
        {JUPITER: Z.LIBRA},
    ),
    Form(
        "mars_and_saturn_in_second",
        Z.GEMINI,
        {MARS: Z.CANCER, SATURN: Z.CANCER, MERCURY: Z.LEO},
        {MERCURY: Z.CAPRICORN},
    ),
    Form(
        "sun_in_second_seen_by_saturn",
        Z.CANCER,
        {SUN: Z.LEO, SATURN: Z.AQUARIUS},
        {SATURN: Z.PISCES},
    ),
    Form(
        "saturn_in_second_seen_by_sun",
        Z.CANCER,
        {SATURN: Z.LEO, SUN: Z.AQUARIUS},
        {SUN: Z.PISCES},
    ),
)


@pytest.mark.parametrize("form", FORMS, ids=lambda form: form.name)
def test_each_form_is_found_and_goes_away_when_one_planet_moves(form: Form) -> None:
    assert form.name in _forms(make_chart(form.lagna, form.placed))
    assert form.name not in _forms(make_chart(form.lagna, {**form.placed, **form.near_miss}))


def test_a_tenth_ruler_rising_is_not_a_harsh_planet_rising() -> None:
    chart = make_chart(Z.ARIES, {SATURN: Z.ARIES, VENUS: Z.LIBRA, SUN: Z.LEO})
    assert "harsh_planet_rising" not in _forms(chart)


def test_several_forms_make_one_yoga_with_a_reason_for_each() -> None:
    placed: Moves = {SUN: Z.ARIES, MARS: Z.CAPRICORN, SATURN: Z.CAPRICORN, VENUS: Z.LIBRA}
    (yoga,) = _daridra(make_chart(Z.ARIES, placed))
    assert [rule.rule for rule in yoga.formation_rules] == [
        "daridra.first_ruler_with_saturn",
        "daridra.harsh_planet_rising",
    ]


def test_a_chart_without_any_form_has_no_daridra_yoga() -> None:
    assert _daridra(make_chart(Z.LIBRA)) == []


# --- What lifts it: Jataka Parijata 7.80 ------------------------------------------------

_SUN_RISING: Moves = {SUN: Z.ARIES, VENUS: Z.LIBRA, JUPITER: Z.VIRGO, MOON: Z.LEO}


def _lifted_by(**moved: ZodiacSign) -> list[tuple[str, str]]:
    moves = {PlanetName(name): sign for name, sign in moved.items()}
    (yoga,) = _daridra(make_chart(Z.ARIES, {**_SUN_RISING, **moves}))
    return [(found.effect, found.description) for found in yoga.cancellations]


def test_daridra_stands_when_jupiter_helps_neither_the_moon_nor_venus() -> None:
    assert _lifted_by() == []


def test_jupiter_looking_at_venus_in_an_angle_cancels_daridra() -> None:
    assert _lifted_by(jupiter=Z.GEMINI) == [
        (
            "cancels",
            "Venus is in an angle of the chart (the 7th house), "
            "and Jupiter looks at Venus (an aspect).",
        )
    ]


def test_jupiter_looking_at_the_moon_in_an_angle_cancels_daridra() -> None:
    assert _lifted_by(moon=Z.CANCER, jupiter=Z.PISCES) == [
        (
            "cancels",
            "The Moon is in an angle of the chart (the 4th house), "
            "and Jupiter looks at the Moon (an aspect).",
        )
    ]


def test_jupiter_looking_at_a_moon_with_a_helpful_planet_cancels_daridra() -> None:
    assert _lifted_by(moon=Z.LEO, mercury=Z.LEO, jupiter=Z.SAGITTARIUS) == [
        (
            "cancels",
            "The Moon and Mercury are together in the 5th house, "
            "and Jupiter looks at the Moon (an aspect).",
        )
    ]


def test_jupiter_looking_at_a_moon_between_helpful_planets_cancels_daridra() -> None:
    assert _lifted_by(moon=Z.VIRGO, mercury=Z.LEO, jupiter=Z.PISCES) == [
        (
            "cancels",
            "Mercury is in the sign right before the Moon, "
            "Venus is in the sign right after the Moon, "
            "and Jupiter looks at the Moon (an aspect).",
        )
    ]
