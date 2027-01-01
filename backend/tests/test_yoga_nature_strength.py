"""What "strong" means for a difficult yoga (factors.py, one rule).

Strength always answers one question: how firmly does this pattern show? A
supportive yoga shows more when its planets are in good shape. A challenging
yoga shows more when they are in poor shape, so the same marks are read from
the other end of the same scale.
"""

from __future__ import annotations

import pytest

from almamesh.constants.astrology import PlanetName, ZodiacSign
from almamesh.schemas.astrology import PlanetPosition, YogaData
from almamesh.yogas.engine import create_yoga_engine
from almamesh.yogas.factors import band_for_pct, favorability, grade_for
from tests.yoga_builders import make_chart


def _planet(sign: ZodiacSign, lagna: ZodiacSign) -> PlanetPosition:
    return make_chart(lagna, {PlanetName.MARS: sign}).planets[PlanetName.MARS]


WELL_PLACED = _planet(ZodiacSign.CAPRICORN, ZodiacSign.ARIES)  # exalted in the 10th
BADLY_PLACED = _planet(ZodiacSign.CANCER, ZodiacSign.LEO)  # debilitated in the 12th


def test_a_well_placed_planet_makes_a_challenging_yoga_weaker() -> None:
    assert favorability([WELL_PLACED], "challenging")[3] < 50 < favorability([WELL_PLACED])[3]


def test_a_badly_placed_planet_makes_a_challenging_yoga_stronger() -> None:
    assert favorability([BADLY_PLACED], "challenging")[3] > 50 > favorability([BADLY_PLACED])[3]


@pytest.mark.parametrize("position", [WELL_PLACED, BADLY_PLACED])
def test_both_readings_use_one_scale_and_one_ledger(position: PlanetPosition) -> None:
    good = favorability([position], "supportive")
    hard = favorability([position], "challenging")
    assert good[:3] == hard[:3], "the marks describe the planets and do not change"
    assert good[3] + hard[3] == pytest.approx(100.0, abs=0.01)


@pytest.mark.parametrize("position", [WELL_PLACED, BADLY_PLACED])
def test_a_mixed_yoga_reads_like_a_supportive_one(position: PlanetPosition) -> None:
    assert favorability([position], "mixed") == favorability([position], "supportive")


@pytest.mark.parametrize("nature", ["supportive", "challenging", "mixed"])
@pytest.mark.parametrize("position", [WELL_PLACED, BADLY_PLACED])
def test_the_word_always_comes_from_the_number(position: PlanetPosition, nature: str) -> None:
    pct = favorability([position], nature)[3]  # type: ignore[arg-type]
    assert grade_for([position], nature) == band_for_pct(pct)  # type: ignore[arg-type]


def _kemadruma(moon: ZodiacSign, lagna: ZodiacSign) -> YogaData:
    away = {
        planet: ZodiacSign.CANCER
        for planet in (PlanetName.SUN, PlanetName.MARS, PlanetName.MERCURY, PlanetName.JUPITER)
    }
    chart = make_chart(
        lagna,
        {
            **away,
            PlanetName.MOON: moon,
            PlanetName.VENUS: ZodiacSign.CANCER,
            PlanetName.SATURN: ZodiacSign.CANCER,
        },
    )
    yogas = create_yoga_engine(chart).evaluate_all_yogas()
    return next(yoga for yoga in yogas if yoga.key == "kemadruma")


def test_kemadruma_bites_less_when_the_moon_is_exalted_in_a_kendra() -> None:
    comfortable = _kemadruma(ZodiacSign.TAURUS, ZodiacSign.TAURUS)
    struggling = _kemadruma(ZodiacSign.SCORPIO, ZodiacSign.ARIES)
    assert comfortable.strength_pct < 50 < struggling.strength_pct


def test_the_planet_condition_is_still_printed_as_it_is() -> None:
    yoga = _kemadruma(ZodiacSign.TAURUS, ZodiacSign.TAURUS)
    assert yoga.net_marks == sum(factor.mark for factor in yoga.strength_factors) > 0
