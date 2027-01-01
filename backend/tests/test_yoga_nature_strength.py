"""What "strong" means for a difficult yoga: one rule, in factors.py.

Strength always answers one question: how firmly does this pattern show? Each
mark says whether a factor adds to the pattern (+1) or takes from it (-1). A
planet in good shape adds to a supportive yoga and takes from a challenging one,
so "strong" on a challenging yoga never means "the planets are doing well".
"""

from __future__ import annotations

from typing import get_args

import pytest

from almamesh.constants.astrology import PlanetName, ZodiacSign
from almamesh.schemas.astrology import PlanetPosition, YogaData, YogaNature
from almamesh.yogas.engine import create_yoga_engine
from almamesh.yogas.factors import band_for_pct, factors_for, favorability, grade_for
from tests.yoga_builders import make_chart

NATURES: tuple[YogaNature, ...] = get_args(YogaNature)


def _mars(sign: ZodiacSign, lagna: ZodiacSign) -> PlanetPosition:
    return make_chart(lagna, {PlanetName.MARS: sign}).planets[PlanetName.MARS]


WELL_PLACED = _mars(ZodiacSign.CAPRICORN, ZodiacSign.ARIES)  # exalted, in the 10th
BADLY_PLACED = _mars(ZodiacSign.CANCER, ZodiacSign.LEO)  # debilitated, in the 12th


def test_a_well_placed_planet_adds_to_a_supportive_yoga_and_takes_from_a_challenging_one() -> None:
    assert favorability([WELL_PLACED], "supportive")[3] == 83.33
    assert favorability([WELL_PLACED], "challenging")[3] == 16.67


def test_a_badly_placed_planet_weakens_a_supportive_yoga_and_strengthens_a_challenging_one() -> (
    None
):
    assert favorability([BADLY_PLACED], "supportive")[3] == 16.67
    assert favorability([BADLY_PLACED], "challenging")[3] == 83.33


def test_a_mixed_yoga_is_read_like_a_supportive_one() -> None:
    for position in (WELL_PLACED, BADLY_PLACED):
        assert favorability([position], "mixed") == favorability([position], "supportive")
        assert factors_for([position], "mixed") == factors_for([position], "supportive")


@pytest.mark.parametrize("nature", NATURES)
@pytest.mark.parametrize("position", [WELL_PLACED, BADLY_PLACED])
def test_the_number_can_be_worked_out_from_the_marks_printed_beside_it(
    position: PlanetPosition, nature: YogaNature
) -> None:
    net, most, least, pct = favorability([position], nature)
    assert net == sum(factor.mark for factor in factors_for([position], nature))
    assert pct == round(100 * (net + least) / (most + least), 2)
    assert grade_for([position], nature) == band_for_pct(pct)


def test_the_scale_of_a_challenging_yoga_has_its_ends_swapped() -> None:
    # The Moon can be combust (an extra way down) but never retrograde.
    moon = make_chart(ZodiacSign.ARIES).planets[PlanetName.MOON]
    assert favorability([moon], "supportive")[1:3] == (2, 3)
    assert favorability([moon], "challenging")[1:3] == (3, 2)


def _kemadruma(moon: ZodiacSign, lagna: ZodiacSign) -> YogaData:
    others = (p for p in PlanetName if p not in {PlanetName.MOON, PlanetName.RAHU, PlanetName.KETU})
    chart = make_chart(lagna, {PlanetName.MOON: moon, **dict.fromkeys(others, ZodiacSign.CANCER)})
    yogas = create_yoga_engine(chart).evaluate_all_yogas()
    return next(yoga for yoga in yogas if yoga.key == "kemadruma")


def test_kemadruma_is_weak_when_the_moon_is_exalted_in_a_kendra() -> None:
    yoga = _kemadruma(ZodiacSign.TAURUS, ZodiacSign.TAURUS)
    # Two marks down on a scale of -2 to +3: the very bottom.
    assert (yoga.net_marks, yoga.strength_pct, yoga.grade) == (-2, 0.0, "weak")
    assert {(f.value, f.mark) for f in yoga.strength_factors} == {
        ("exalted", -1),
        ("kendra (house 1)", -1),
    }


def test_kemadruma_is_strong_when_the_moon_is_debilitated_in_a_dusthana() -> None:
    yoga = _kemadruma(ZodiacSign.SCORPIO, ZodiacSign.ARIES)
    # Two marks up on a scale of -2 to +3: (2 + 2) / 5.
    assert (yoga.net_marks, yoga.strength_pct, yoga.grade) == (2, 80.0, "strong")
    assert all(factor.mark == 1 for factor in yoga.strength_factors)
