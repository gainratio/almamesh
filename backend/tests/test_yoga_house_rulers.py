"""The yogas of a house whose ruler is in the 6th, 8th or 12th: Phaladeepika 6.57."""

from __future__ import annotations

import pytest

from almamesh.constants.astrology import PlanetName, ZodiacSign
from almamesh.schemas.astrology import SiderealContext, YogaData
from almamesh.yogas.lordship import house_lord, sign_of_house
from tests.yoga_builders import Placement, make_chart
from tests.yoga_witnesses import yogas_in

MOON, MARS, MERCURY = PlanetName.MOON, PlanetName.MARS, PlanetName.MERCURY
JUPITER, VENUS, SATURN = PlanetName.JUPITER, PlanetName.VENUS, PlanetName.SATURN
Z = ZodiacSign

# The book names twelve. For the 6th, 8th and 12th it gives good meanings, and the
# app has those as Harsha, Sarala and Vimala.
KEYS = {
    1: "avayoga",
    2: "nihsva",
    3: "mriti",
    4: "kuhu",
    5: "pamara",
    7: "dushkriti",
    9: "nirbhagya",
    10: "duryoga",
    11: "daridra_eleventh",
}
HARD_HOUSES = {6, 8, 12}


def _found(chart: SiderealContext) -> dict[str, YogaData]:
    return {yoga.key: yoga for yoga in yogas_in(chart) if yoga.key in KEYS.values()}


def _ruler_in(house: int, place: int, lagna: ZodiacSign) -> SiderealContext:
    """The ruler of ``house`` moved to the house ``place``."""
    return make_chart(lagna, {house_lord(house, lagna): sign_of_house(place, lagna)})


@pytest.mark.parametrize("house", KEYS)
def test_a_ruler_in_a_hard_house_makes_the_yoga_of_its_own_house(house: int) -> None:
    for lagna in (Z.ARIES, Z.CANCER, Z.SAGITTARIUS):
        for place in range(1, 13):
            found = KEYS[house] in _found(_ruler_in(house, place, lagna))
            assert found is (place in HARD_HOUSES), (lagna, place)


def test_the_ruler_of_a_hard_house_makes_none_of_these() -> None:
    """Leo rising: the Moon rules only the 12th house, and is in it."""
    chart = make_chart(Z.LEO, {MOON: Z.CANCER, MARS: Z.LEO})
    of_the_moon = [yoga.key for yoga in yogas_in(chart) if yoga.planets_involved == [MOON]]
    assert of_the_moon == ["vipareeta_vimala"]


def test_a_planet_that_rules_two_houses_makes_a_yoga_for_each() -> None:
    found = _found(make_chart(Z.TAURUS, {SATURN: Z.SAGITTARIUS}))
    assert found["nirbhagya"].description == "Saturn rules the 9th house and is in the 8th house."
    assert found["duryoga"].description == "Saturn rules the 10th house and is in the 8th house."


# --- What the same book says helps a house: 15.1, 15.5 and 15.9 -------------------------

# Aries rising: Saturn rules the 10th house and is in the 6th. Nobody reaches the 10th.
_ALONE: dict[PlanetName, Placement] = {SATURN: Z.VIRGO, VENUS: Z.LEO}


def _duryoga(**moved: ZodiacSign) -> list[tuple[str, str]]:
    moves = {PlanetName(name): sign for name, sign in moved.items()}
    yoga = _found(make_chart(Z.ARIES, {**_ALONE, **moves}))["duryoga"]
    return [(c.effect, c.description) for c in yoga.cancellations]


def test_the_yoga_stands_when_nothing_helps_the_house() -> None:
    assert _duryoga() == []


def test_a_helpful_planet_looking_at_the_house_cancels_it() -> None:
    assert _duryoga(jupiter=Z.TAURUS) == [
        ("cancels", "Jupiter looks at the 10th house (an aspect).")
    ]


def test_a_harsh_planet_looking_at_the_house_does_not() -> None:
    assert _duryoga(mars=Z.CANCER) == []


def test_a_helpful_planet_in_the_house_softens_it() -> None:
    assert _duryoga(jupiter=Z.CAPRICORN) == [("softens", "Jupiter is in the 10th house.")]


def test_the_ruler_looking_at_its_own_house_softens_it_even_when_it_is_harsh() -> None:
    assert _duryoga(saturn=Z.SCORPIO) == [
        ("softens", "Saturn looks at the 10th house (an aspect).")
    ]


@pytest.mark.parametrize(
    ("lagna", "ruler", "sign", "key", "said"),
    [
        (Z.ARIES, MARS, Z.SCORPIO, "avayoga", "Mars is in its own sign in the 8th house."),
        (Z.TAURUS, SATURN, Z.LIBRA, "duryoga", "Saturn is in its strongest sign in the 6th house."),
    ],
)
def test_a_ruler_that_is_strong_there_softens_it(
    lagna: ZodiacSign, ruler: PlanetName, sign: ZodiacSign, key: str, said: str
) -> None:
    yoga = _found(make_chart(lagna, {ruler: sign, JUPITER: Z.PISCES, VENUS: Z.ARIES}))[key]
    assert ("softens", said) in [(c.effect, c.description) for c in yoga.cancellations]


def test_a_helpful_ruler_that_looks_at_its_own_house_counts_once() -> None:
    """Virgo rising: Jupiter rules the 4th, is in the 8th, and looks at the 4th from there."""
    yoga = _found(make_chart(Z.VIRGO, {JUPITER: Z.ARIES, MERCURY: Z.SCORPIO}))["kuhu"]
    said = [c.description for c in yoga.cancellations]
    assert said == ["Jupiter looks at the 4th house (an aspect)."]
