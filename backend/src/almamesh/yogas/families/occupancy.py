"""Yogas made by which houses hold benefics or malefics."""

from __future__ import annotations

from almamesh.constants.astrology import SIGN_LORDS, Dignity, PlanetName, ZodiacSign
from almamesh.schemas.astrology import (
    PlanetPosition,
    SiderealContext,
    YogaData,
    YogaFact,
    YogaFactKind,
    YogaFormationRule,
)
from almamesh.yogas.books import bphs, cite, phaladeepika, raman
from almamesh.yogas.facts import dignified, looking_at, placed
from almamesh.yogas.lordship import KENDRA_HOUSES, sign_of_house
from almamesh.yogas.primitives import (
    CLASSICAL_SEVEN,
    JUPITER,
    MARS,
    MERCURY,
    MOON,
    SUN,
    VENUS,
    Weakener,
    YogaFamily,
    YogaKind,
    aspects,
    formation,
    hemming_kind,
    make_yoga,
    natural_benefics,
    occupants_of_sign,
    positions,
)

_SRC_AMALA = cite(bphs(36, "5-6"), phaladeepika(6, "19"))
_SRC_KARTARI = phaladeepika(6, "8")
# A house does well when helpful planets or its own lord are in it or aspect it.
_SRC_HOUSE_HELPED = phaladeepika(15, "1")
_SRC_CHATUSSAGARA = raman("8")
_SRC_SARASWATI = cite(phaladeepika(6, "26"), raman("161"))


_AMALA = YogaKind(
    "amala",
    "Amala Yoga",
    "auspicious",
    "supportive",
    "A kind, honest character and a good name",
)
_SHUBHA_KARTARI = YogaKind(
    "shubha_kartari",
    "Shubha Kartari Yoga",
    "auspicious",
    "supportive",
    "Safety, good health, and a happy life",
)


def _helpers_of_first_house(chart: SiderealContext) -> list[PlanetPosition]:
    """The benefics, and the ruler of the rising sign."""
    helpers = natural_benefics(chart) | {chart.lagna.sign_lord}
    return [p for p in chart.planets.values() if p.name in helpers]


def _helper_in_first_house(chart: SiderealContext) -> list[YogaFact]:
    who = [p for p in _helpers_of_first_house(chart) if p.house == 1]
    return [placed(who)] if who else []


def _helper_sees_first_house(chart: SiderealContext) -> list[YogaFact]:
    who = [p for p in _helpers_of_first_house(chart) if aspects(p, chart.lagna.sign)]
    return [looking_at(who, 1)] if who else []


_PAPA_KARTARI = YogaKind(
    "papa_kartari",
    "Papa Kartari Yoga",
    "dosha",
    "challenging",
    "Pressure from all sides, money worries, and unhappiness",
    weakeners=(
        Weakener("kartari.helper_in_first", "softens", _SRC_HOUSE_HELPED, _helper_in_first_house),
        Weakener(
            "kartari.helper_sees_first", "softens", _SRC_HOUSE_HELPED, _helper_sees_first_house
        ),
    ),
)
_CHATUSSAGARA = YogaKind(
    "chatussagara",
    "Chatussagara Yoga",
    "special",
    "supportive",
    "A good name that travels far, good health, and wealth",
)
_SARASWATI = YogaKind(
    "saraswati",
    "Saraswati Yoga",
    "auspicious",
    "supportive",
    "Learning, writing, and the arts, with respect and wealth",
)


def _helpful_tenth(chart: SiderealContext, start: ZodiacSign) -> list[PlanetPosition]:
    """Everyone in the 10th from ``start``, when all of them are benefics."""
    who = occupants_of_sign(chart, sign_of_house(10, start), list(PlanetName))
    return who if who and hemming_kind(who, natural_benefics(chart)) else []


def _amala_clause(
    who: list[PlanetPosition], kind: YogaFactKind, origin: PlanetName | None
) -> YogaFormationRule:
    fact = YogaFact(kind=kind, planets=[p.name for p in who], houses=[10], other=origin)
    return formation("amala.benefic_only_10th", _SRC_AMALA, [fact], who)


def rule_amala(chart: SiderealContext) -> list[YogaData]:
    """Only natural benefics occupying the 10th from Lagna or from the Moon."""
    starts: tuple[tuple[ZodiacSign, YogaFactKind, PlanetName | None], ...] = (
        (chart.lagna.sign, "only_helpful_in_house", None),
        (chart.planets[MOON].sign, "only_helpful_from", MOON),
    )
    why = [
        _amala_clause(who, kind, origin)
        for start, kind, origin in starts
        if (who := _helpful_tenth(chart, start))
    ]
    return [make_yoga(chart, _AMALA, why)] if why else []


def _both_sides_of_lagna(chart: SiderealContext) -> list[PlanetPosition]:
    """Everyone in the 12th and the 2nd, when both houses are occupied."""
    twelfth, second = (
        occupants_of_sign(chart, sign_of_house(house, chart.lagna.sign), list(PlanetName))
        for house in (12, 2)
    )
    return [*twelfth, *second] if twelfth and second else []


def rule_kartari(chart: SiderealContext) -> list[YogaData]:
    """Lagna hemmed by pure benefics (Shubha) or pure malefics (Papa)."""
    who = _both_sides_of_lagna(chart)
    helpful = hemming_kind(who, natural_benefics(chart)) if who else None
    if helpful is None:
        return []
    return [_shubha_kartari(chart, who) if helpful else _papa_kartari(chart, who)]


def _shubha_kartari(chart: SiderealContext, who: list[PlanetPosition]) -> YogaData:
    fact = YogaFact(kind="only_helpful_both_sides", planets=[p.name for p in who])
    return make_yoga(
        chart, _SHUBHA_KARTARI, [formation("kartari.shubha", _SRC_KARTARI, [fact], who)]
    )


def _papa_kartari(chart: SiderealContext, who: list[PlanetPosition]) -> YogaData:
    fact = YogaFact(kind="only_harsh_both_sides", planets=[p.name for p in who])
    return make_yoga(chart, _PAPA_KARTARI, [formation("kartari.papa", _SRC_KARTARI, [fact], who)])


def _kendra_occupants(chart: SiderealContext) -> list[PlanetPosition]:
    return [chart.planets[p] for p in CLASSICAL_SEVEN if chart.planets[p].house in KENDRA_HOUSES]


def rule_chatussagara(chart: SiderealContext) -> list[YogaData]:
    """Every kendra from lagna occupied by at least one classical graha."""
    who = _kendra_occupants(chart)
    if {p.house for p in who} != KENDRA_HOUSES:
        return []
    fact = YogaFact(kind="every_angle_filled")
    why = formation("chatussagara.all_kendras_occupied", _SRC_CHATUSSAGARA, [fact], who)
    return [make_yoga(chart, _CHATUSSAGARA, [why])]


# BPHS naisargika-maitri, Jupiter's row: friends are Sun, Moon, Mars.
_JUPITER_NAISARGIKA_FRIENDS = frozenset({SUN, MOON, MARS})
_SARASWATI_HOUSES = frozenset({1, 2, 4, 5, 7, 9, 10})


def _jupiter_strength(jupiter: PlanetPosition) -> YogaFact | None:
    """Jupiter in its own, its exaltation or a natural friend's sign, or None."""
    if jupiter.dignity in (Dignity.OWN, Dignity.EXALTED):
        return dignified(jupiter)
    if SIGN_LORDS[jupiter.sign] in _JUPITER_NAISARGIKA_FRIENDS:
        return YogaFact(kind="is_in_friends_sign", planets=[JUPITER], houses=[jupiter.house])
    return None


def rule_saraswati(chart: SiderealContext) -> list[YogaData]:
    """Jup/Ven/Mer in kendra, trikona or the 2nd, with dignified Jupiter."""
    trio = positions(chart, (MERCURY, JUPITER, VENUS))
    strength = _jupiter_strength(chart.planets[JUPITER])
    if strength is None or not all(p.house in _SARASWATI_HOUSES for p in trio):
        return []
    rule = "saraswati.benefics_kendra_trikona_2nd"
    why = formation(rule, _SRC_SARASWATI, [placed(trio), strength], trio)
    return [make_yoga(chart, _SARASWATI, [why])]


FAMILY = YogaFamily(
    kinds=(_AMALA, _SHUBHA_KARTARI, _PAPA_KARTARI, _CHATUSSAGARA, _SARASWATI),
    rules=(
        ("amala", rule_amala),
        ("kartari", rule_kartari),
        ("chatussagara", rule_chatussagara),
        ("saraswati", rule_saraswati),
    ),
)
