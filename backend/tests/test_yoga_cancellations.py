"""A difficult yoga is never shown without what cancels or softens it in this chart."""

from __future__ import annotations

from almamesh.constants.astrology import PlanetName, ZodiacSign
from almamesh.reading.lords import yogas_of
from almamesh.schemas.astrology import SiderealContext, YogaData
from almamesh.yogas.catalog import CATALOG
from tests.yoga_builders import Placement, make_chart
from tests.yoga_witnesses import every_yoga_seen, yogas_in

SUN, MOON, MARS = PlanetName.SUN, PlanetName.MOON, PlanetName.MARS
MERCURY, JUPITER = PlanetName.MERCURY, PlanetName.JUPITER
VENUS, SATURN = PlanetName.VENUS, PlanetName.SATURN
RAHU, KETU = PlanetName.RAHU, PlanetName.KETU
Z = ZodiacSign


def _the(key: str, chart: SiderealContext) -> YogaData:
    (yoga,) = (yoga for yoga in yogas_in(chart) if yoga.key == key)
    return yoga


def _said(yoga: YogaData) -> list[tuple[str, str]]:
    return [(c.effect, c.description) for c in yoga.cancellations]


# --- Kemadruma: BPHS 37.11-13; Phaladeepika 6.5; Brihat Jataka 13.3; Raman 5 ------------

# Aries rising, the Moon alone in the 3rd house, every other planet out of its reach.
_LONELY_MOON: dict[PlanetName, Placement] = {
    MOON: Z.GEMINI,
    SUN: Z.LEO,
    MARS: Z.LEO,
    MERCURY: Z.LEO,
    JUPITER: Z.LEO,
    VENUS: Z.LEO,
    SATURN: Z.AQUARIUS,
    RAHU: Z.LEO,
    KETU: Z.AQUARIUS,
}


def _kemadruma(lagna: ZodiacSign = Z.ARIES, **moved: ZodiacSign) -> YogaData:
    moves = {PlanetName(name): sign for name, sign in moved.items()}
    return _the("kemadruma", make_chart(lagna, {**_LONELY_MOON, **moves}))


def test_kemadruma_stands_when_nothing_cancels_it() -> None:
    assert _said(_kemadruma()) == []


def test_a_planet_with_the_moon_cancels_kemadruma() -> None:
    assert _said(_kemadruma(mars=Z.GEMINI)) == [
        ("cancels", "The Moon and Mars are together in the 3rd house.")
    ]


def test_a_planet_in_an_angle_of_the_chart_cancels_kemadruma() -> None:
    assert _said(_kemadruma(jupiter=Z.LIBRA)) == [
        ("cancels", "Jupiter is in an angle of the chart (the 7th house).")
    ]


def test_a_planet_in_an_angle_from_the_moon_cancels_kemadruma() -> None:
    assert _said(_kemadruma(saturn=Z.VIRGO)) == [
        ("cancels", "Saturn is in an angle from the Moon (the 4th sign from it).")
    ]


def test_the_moon_in_an_angle_of_the_chart_cancels_kemadruma() -> None:
    assert _said(_kemadruma(lagna=Z.GEMINI, saturn=Z.LIBRA)) == [
        ("cancels", "The Moon is in an angle of the chart (the 1st house).")
    ]


def test_the_sun_and_the_nodes_do_not_cancel_kemadruma() -> None:
    assert _said(_kemadruma(sun=Z.GEMINI, rahu=Z.LIBRA, ketu=Z.ARIES)) == []


# --- Shakata: Phaladeepika 6.14; Jataka Parijata 7.108; Raman 12 ---------------------------


def _shakata(moon: ZodiacSign, jupiter: ZodiacSign, lagna: ZodiacSign = Z.ARIES) -> list[YogaData]:
    chart = make_chart(lagna, {MOON: moon, JUPITER: jupiter})
    return [yoga for yoga in yogas_in(chart) if yoga.key == "shakata"]


def test_shakata_is_the_moon_in_the_6th_8th_or_12th_sign_from_jupiter() -> None:
    from_jupiter_in_gemini = {sign for sign in Z if _shakata(moon=sign, jupiter=Z.GEMINI)}
    assert from_jupiter_in_gemini == {Z.SCORPIO, Z.CAPRICORN, Z.TAURUS}


def test_shakata_says_where_the_moon_is_and_stands_away_from_the_angles() -> None:
    (yoga,) = _shakata(moon=Z.SCORPIO, jupiter=Z.GEMINI)
    assert yoga.description == "The Moon is in the 6th sign from Jupiter."
    assert _said(yoga) == []


def test_the_moon_in_an_angle_of_the_chart_cancels_shakata() -> None:
    (yoga,) = _shakata(moon=Z.CAPRICORN, jupiter=Z.GEMINI)
    assert _said(yoga) == [("cancels", "The Moon is in an angle of the chart (the 10th house).")]


def test_jupiter_in_an_angle_of_the_chart_cancels_shakata() -> None:
    (yoga,) = _shakata(moon=Z.VIRGO, jupiter=Z.LIBRA)
    assert _said(yoga) == [("cancels", "Jupiter is in an angle of the chart (the 7th house).")]


# --- Kala Sarpa: Raman, Appendix I --------------------------------------------------------

_BEHIND_RAHU: dict[PlanetName, Placement] = {
    RAHU: (Z.ARIES, 5.0),
    KETU: (Z.LIBRA, 5.0),
    SUN: Z.TAURUS,
    MOON: Z.GEMINI,
    MARS: Z.CANCER,
    MERCURY: Z.TAURUS,
    JUPITER: Z.LEO,
    VENUS: Z.VIRGO,
    SATURN: Z.LEO,
}


def test_kala_sarpa_stands_when_nothing_cancels_it() -> None:
    chart = make_chart(Z.SAGITTARIUS, _BEHIND_RAHU)
    assert _said(_the("kala_sarpa", chart)) == []


def test_a_planet_in_the_same_sign_as_a_node_cancels_kala_sarpa() -> None:
    with_rahu = make_chart(Z.SAGITTARIUS, {**_BEHIND_RAHU, MARS: (Z.ARIES, 20.0)})
    assert _said(_the("kala_sarpa", with_rahu)) == [
        ("cancels", "Mars and Rahu are together in the 5th house.")
    ]
    with_ketu = make_chart(Z.SAGITTARIUS, {**_BEHIND_RAHU, VENUS: (Z.LIBRA, 2.0)})
    assert _said(_the("kala_sarpa", with_ketu)) == [
        ("cancels", "Venus and Ketu are together in the 11th house.")
    ]


def test_a_rising_sign_between_rahu_and_ketu_softens_kala_sarpa() -> None:
    chart = make_chart(Z.CANCER, _BEHIND_RAHU)
    assert _said(_the("kala_sarpa", chart)) == [
        ("softens", "The rising sign is on the side that runs from Rahu to Ketu.")
    ]


# --- Papa Kartari: Phaladeepika 15.1 says what helps a house -------------------------------

# Aries rising, Saturn behind and Mars ahead of it; nobody sees the 1st house.
_HEMMED: dict[PlanetName, Placement] = {
    SATURN: Z.PISCES,
    MARS: Z.TAURUS,
    SUN: Z.SCORPIO,
    MOON: Z.SCORPIO,
    MERCURY: Z.SCORPIO,
    JUPITER: Z.CANCER,
    VENUS: Z.SCORPIO,
    RAHU: Z.SCORPIO,
    KETU: Z.TAURUS,
}


def test_papa_kartari_stands_when_no_helpful_planet_reaches_the_first_house() -> None:
    assert _said(_the("papa_kartari", make_chart(Z.ARIES, _HEMMED))) == []


def test_a_helpful_planet_in_the_first_house_softens_papa_kartari() -> None:
    chart = make_chart(Z.ARIES, {**_HEMMED, JUPITER: Z.ARIES})
    assert _said(_the("papa_kartari", chart)) == [("softens", "Jupiter is in the 1st house.")]


def test_a_helpful_planet_looking_at_the_first_house_softens_papa_kartari() -> None:
    chart = make_chart(Z.ARIES, {**_HEMMED, JUPITER: Z.LEO})
    assert _said(_the("papa_kartari", chart)) == [
        ("softens", "Jupiter looks at the 1st house (an aspect).")
    ]


def test_the_ruler_of_the_first_house_softens_papa_kartari_even_when_it_is_harsh() -> None:
    hemmed_by_others = {**_HEMMED, MARS: Z.LIBRA}
    chart = make_chart(Z.ARIES, hemmed_by_others)
    assert _said(_the("papa_kartari", chart)) == [
        ("softens", "Mars looks at the 1st house (an aspect).")
    ]


# --- What holds for all of them -------------------------------------------------------------


# We looked, and the texts give no rule that cancels or softens these.
NO_RULE_IN_THE_TEXTS = {
    "parivartana_dainya",
    "papa_vesi",
    "papa_vasi",
    "papa_ubhayachari",
    "nabhasa_shakata",
    "nabhasa_sarpa",
    "hala",
    "shakti",
    "danda",
    "koota",
    "gola",
    "yuga",
}


def test_every_difficult_yoga_knows_what_weakens_it_or_is_listed_as_having_no_such_rule() -> None:
    difficult = {kind.key for kind in CATALOG if kind.nature == "challenging"}
    weakened = {kind.key for kind in CATALOG if kind.weakeners}
    assert difficult - weakened == NO_RULE_IN_THE_TEXTS
    assert weakened <= difficult


def test_everything_that_weakens_a_yoga_is_seen_in_some_chart_and_says_what_it_should() -> None:
    declared = {(kind.key, w.rule, w.effect, w.source) for kind in CATALOG for w in kind.weakeners}
    seen = {
        (yoga.key, c.rule, c.effect, c.source)
        for examples in every_yoga_seen().values()
        for yoga in examples
        for c in yoga.cancellations
    }
    assert seen == declared


def test_a_cancelled_yoga_is_listed_after_the_ones_that_stand() -> None:
    chart = make_chart(Z.ARIES, {**_HEMMED, JUPITER: Z.LIBRA, MOON: Z.CANCER})
    cancelled = [
        any(c.effect == "cancels" for c in yoga.cancellations)
        for yoga in yogas_in(chart)
        if yoga.category != "nabhasa"
    ]
    assert cancelled == sorted(cancelled)
    assert set(cancelled) == {False, True}


def _moon_yogas(**moved: ZodiacSign) -> list[str]:
    """What the period reading says about the Moon's yogas."""
    moves = {PlanetName(name): sign for name, sign in moved.items()}
    chart = make_chart(Z.ARIES, {**_LONELY_MOON, **moves})
    return yogas_of(chart.model_copy(update={"yogas": yogas_in(chart)}), MOON)


def test_the_period_reading_marks_a_challenging_yoga_and_leaves_out_a_cancelled_one() -> None:
    assert _moon_yogas() == ["Kemadruma Yoga (challenging)"]
    with_mars = _moon_yogas(mars=Z.GEMINI)
    assert with_mars
    assert not any("Kemadruma" in name for name in with_mars)
