"""Nabhasa yogas: the overall shape the seven planets make (BPHS 35.7-17).

The shapes are restated here as literals, independently of the engine's table,
so moving one house in either copy turns these red.
"""

from __future__ import annotations

import random
from datetime import UTC, datetime
from itertools import cycle

import pytest

from almamesh.calculations import calculate_sidereal_context
from almamesh.constants.astrology import PlanetName, ZodiacSign
from almamesh.reading.lords import yogas_of
from almamesh.schemas.astrology import SiderealContext
from almamesh.yogas.engine import create_yoga_engine
from almamesh.yogas.lordship import sign_of_house
from tests.yoga_builders import make_chart

SEVEN = (
    PlanetName.SUN,
    PlanetName.MOON,
    PlanetName.MARS,
    PlanetName.MERCURY,
    PlanetName.JUPITER,
    PlanetName.VENUS,
    PlanetName.SATURN,
)

AKRITI: dict[str, tuple[set[int], ...]] = {
    "gada": ({1, 4}, {4, 7}, {7, 10}, {10, 1}),
    "nabhasa_shakata": ({1, 7},),
    "vihaga": ({4, 10},),
    "shringataka": ({1, 5, 9},),
    "hala": ({2, 6, 10}, {3, 7, 11}, {4, 8, 12}),
    "kamala": ({1, 4, 7, 10},),
    "vapi": ({2, 5, 8, 11}, {3, 6, 9, 12}),
    "yupa": ({1, 2, 3, 4},),
    "ishu": ({4, 5, 6, 7},),
    "shakti": ({7, 8, 9, 10},),
    "danda": ({10, 11, 12, 1},),
    "nauka": ({1, 2, 3, 4, 5, 6, 7},),
    "koota": ({4, 5, 6, 7, 8, 9, 10},),
    "nabhasa_chhatra": ({7, 8, 9, 10, 11, 12, 1},),
    "nabhasa_chapa": ({10, 11, 12, 1, 2, 3, 4},),
    "ardha_chandra": (
        {2, 3, 4, 5, 6, 7, 8},
        {3, 4, 5, 6, 7, 8, 9},
        {5, 6, 7, 8, 9, 10, 11},
        {6, 7, 8, 9, 10, 11, 12},
        {8, 9, 10, 11, 12, 1, 2},
        {9, 10, 11, 12, 1, 2, 3},
        {11, 12, 1, 2, 3, 4, 5},
        {12, 1, 2, 3, 4, 5, 6},
    ),
    "chakra": ({1, 3, 5, 7, 9, 11},),
    "samudra": ({2, 4, 6, 8, 10, 12},),
}
SANKHYA = {7: "veena", 6: "dama", 5: "pasha", 4: "kedara", 3: "shula", 2: "yuga", 1: "gola"}
ASHRAYA = {"rajju", "nabhasa_musala", "nala"}
DALA = {"maala", "nabhasa_sarpa"}


def chart_in_houses(houses: list[int], lagna: ZodiacSign = ZodiacSign.ARIES) -> SiderealContext:
    """The seven planets dealt round ``houses`` in order, every house used."""
    deal = zip(SEVEN, cycle(houses), strict=False)
    return make_chart(lagna, {planet: sign_of_house(house, lagna) for planet, house in deal})


def nabhasa_keys(chart: SiderealContext) -> set[str]:
    yogas = create_yoga_engine(chart).evaluate_all_yogas()
    return {yoga.key for yoga in yogas if yoga.category == "nabhasa"}


SHAPES = [(key, sorted(shape)) for key, shapes in AKRITI.items() for shape in shapes]


@pytest.mark.parametrize(("key", "houses"), SHAPES)
@pytest.mark.parametrize("lagna", [ZodiacSign.ARIES, ZodiacSign.LEO, ZodiacSign.PISCES])
def test_each_shape_forms_from_its_own_houses(
    key: str, houses: list[int], lagna: ZodiacSign
) -> None:
    assert nabhasa_keys(chart_in_houses(houses, lagna)) & set(AKRITI) == {key}


@pytest.mark.parametrize(("key", "houses"), SHAPES)
def test_one_planet_outside_the_shape_breaks_it(key: str, houses: list[int]) -> None:
    outside = next(house for house in range(1, 13) if house not in houses)
    assert key not in nabhasa_keys(chart_in_houses([*houses, outside][-7:]))


@pytest.mark.parametrize(
    ("key", "signs"),
    [
        ("rajju", (ZodiacSign.ARIES, ZodiacSign.CANCER, ZodiacSign.LIBRA)),
        ("nabhasa_musala", (ZodiacSign.TAURUS, ZodiacSign.LEO, ZodiacSign.AQUARIUS)),
        ("nala", (ZodiacSign.GEMINI, ZodiacSign.SAGITTARIUS, ZodiacSign.PISCES)),
    ],
)
def test_planets_in_one_kind_of_sign_form_an_ashraya_yoga(
    key: str, signs: tuple[ZodiacSign, ...]
) -> None:
    chart = make_chart(signs[0], dict(zip(SEVEN, cycle(signs), strict=False)))
    assert nabhasa_keys(chart) == {key}


def test_ashraya_gives_way_to_a_shape_made_by_the_same_planets() -> None:
    # All four movable signs from a movable lagna are the four kendras: Kamala (BJ 12.12).
    assert nabhasa_keys(chart_in_houses([1, 4, 7, 10])) == {"kamala"}


def test_all_planets_in_one_sign_are_gola_and_not_ashraya() -> None:
    assert nabhasa_keys(chart_in_houses([3])) == {"gola"}


MAALA = {
    PlanetName.MERCURY: ZodiacSign.ARIES,
    PlanetName.VENUS: ZodiacSign.CANCER,
    PlanetName.JUPITER: ZodiacSign.LIBRA,
    PlanetName.SUN: ZodiacSign.TAURUS,
    PlanetName.MARS: ZodiacSign.LEO,
    PlanetName.SATURN: ZodiacSign.AQUARIUS,
    PlanetName.MOON: ZodiacSign.PISCES,
}


def test_three_benefics_alone_in_three_kendras_form_maala() -> None:
    assert nabhasa_keys(make_chart(ZodiacSign.ARIES, MAALA)) == {"maala"}


def test_one_malefic_in_a_kendra_breaks_maala() -> None:
    chart = make_chart(ZodiacSign.ARIES, {**MAALA, PlanetName.MARS: ZodiacSign.CAPRICORN})
    assert "maala" not in nabhasa_keys(chart)


def test_two_benefics_sharing_a_kendra_break_maala() -> None:
    chart = make_chart(ZodiacSign.ARIES, {**MAALA, PlanetName.VENUS: ZodiacSign.ARIES})
    assert "maala" not in nabhasa_keys(chart)


def test_three_malefics_alone_in_three_kendras_form_sarpa() -> None:
    placements = {
        PlanetName.SUN: ZodiacSign.ARIES,
        PlanetName.MARS: ZodiacSign.CANCER,
        PlanetName.SATURN: ZodiacSign.LIBRA,
        PlanetName.MERCURY: ZodiacSign.TAURUS,
        PlanetName.VENUS: ZodiacSign.PISCES,
        PlanetName.JUPITER: ZodiacSign.LEO,
        PlanetName.MOON: ZodiacSign.SAGITTARIUS,
    }
    assert nabhasa_keys(make_chart(ZodiacSign.ARIES, placements)) == {"nabhasa_sarpa"}


# Sign counts on houses that make no other Nabhasa shape.
@pytest.mark.parametrize(
    "houses", [[2, 3, 5, 6, 8, 9, 12], [2, 3, 5, 6, 8, 9], [2, 3, 5, 6, 8], [2, 3, 5, 9], [2, 3, 5]]
)
def test_sign_count_names_the_yoga_when_no_shape_forms(houses: list[int]) -> None:
    assert nabhasa_keys(chart_in_houses(houses)) == {SANKHYA[len(houses)]}


def test_two_signs_form_yuga() -> None:
    assert nabhasa_keys(chart_in_houses([2, 3])) == {"yuga"}


def _random_chart(rng: random.Random) -> SiderealContext:
    signs = rng.sample(list(ZodiacSign), rng.randint(1, 7))
    return make_chart(rng.choice(list(ZodiacSign)), {planet: rng.choice(signs) for planet in SEVEN})


def test_nabhasa_groups_never_contradict_each_other() -> None:
    rng = random.Random(35)
    for _ in range(3000):
        keys = nabhasa_keys(_random_chart(rng))
        sankhya = keys & set(SANKHYA.values())
        assert keys, "the seven planets always make some overall shape"
        assert len(sankhya) <= 1
        assert not sankhya or keys == sankhya, "a sign-count yoga stands alone (BPHS 35.17)"
        assert len(keys & set(AKRITI)) <= 1
        assert not (keys & ASHRAYA and keys & set(AKRITI)), "ashraya gives way (BJ 12.12)"
        assert len(keys & DALA) <= 1


def test_the_nodes_never_count_towards_a_nabhasa_shape() -> None:
    chart = chart_in_houses([1, 7])
    moved = chart.model_copy(deep=True)
    rahu = moved.planets[PlanetName.RAHU]
    moved.planets[PlanetName.RAHU] = rahu.model_copy(
        update={"house": 3, "sign": ZodiacSign.GEMINI, "longitude": 75.0}
    )
    assert nabhasa_keys(moved) == nabhasa_keys(chart) == {"nabhasa_shakata"}


def test_a_nabhasa_yoga_is_not_tied_to_one_planets_period() -> None:
    # BPHS 35.50: its results are felt through every dasha, so no period "activates" it.
    born = datetime(1991, 3, 4, 5, 6, tzinfo=UTC)
    natal = calculate_sidereal_context(born, 51.5, -0.1, reference_date=born)
    shapes = [yoga for yoga in natal.yogas if yoga.category == "nabhasa"]
    others = [yoga for yoga in natal.yogas if yoga.category != "nabhasa"]
    assert shapes and others
    assert all(yoga.dasha_activation is None for yoga in shapes)
    assert all(yoga.dasha_activation is not None for yoga in others)
    for graha in PlanetName:
        assert not {yoga.name for yoga in shapes} & set(yogas_of(natal, graha))
