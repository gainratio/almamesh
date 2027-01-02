"""Weakness turned round: Neecha Bhanga and Vipareeta Raja Yoga."""

from __future__ import annotations

from almamesh.constants.astrology import EXALTATION_SIGN, SIGN_LORDS, Dignity
from almamesh.schemas.astrology import (
    PlanetPosition,
    SiderealContext,
    YogaData,
    YogaFact,
    YogaFactKind,
    YogaFormationRule,
)
from almamesh.yogas.books import cite, jataka_parijata, phaladeepika, raman
from almamesh.yogas.facts import dignified, in_angles, in_angles_from, ruler_placed
from almamesh.yogas.lordship import DUSTHANA_HOUSES, KENDRA_HOUSES, house_lord
from almamesh.yogas.primitives import (
    CLASSICAL_SEVEN,
    MOON,
    YogaFamily,
    YogaKind,
    formation,
    make_yoga,
    positions,
    sign_distance,
)

_SRC_NEECHA_BHANGA = cite(phaladeepika(7, "26-29"), jataka_parijata(7, "13"))
_SRC_VIPAREETA = cite(phaladeepika(6, "57"), raman("105-107"))


_NEECHA_BHANGA = YogaKind(
    "neecha_bhanga",
    "Neecha Bhanga Raja Yoga",
    "raja",
    "supportive",
    "A weakness that is made good, and a rise to a high position",
)


def _vipareeta_kind(name: str, effects: str) -> YogaKind:
    key, full_name = f"vipareeta_{name.lower()}", f"{name} Vipareeta Raja Yoga"
    return YogaKind(key, full_name, "raja", "supportive", effects)


# The Phaladeepika 6.57 names for the 6th, 8th and 12th lords in a dusthana, and
# what its verses 63, 65 and 69 say of each.
_VIPAREETA = (
    (6, _vipareeta_kind("Harsha", "Happiness, good fortune, and getting the better of rivals")),
    (8, _vipareeta_kind("Sarala", "Courage, learning, and finishing what one starts")),
    (12, _vipareeta_kind("Vimala", "Saving money, independence, and a good name")),
)

_STRONGEST_IN = {sign: planet for planet, sign in EXALTATION_SIGN.items()}
# How the helper is tied to the weak planet's sign -> the id of that rule.
_KENDRA_RULE: dict[YogaFactKind, str] = {
    "rules_sign_of": "dispositor_in_kendra",
    "strongest_in_sign_of": "exaltation_lord_of_sign_in_kendra",
}


def _kendra_facts(chart: SiderealContext, pos: PlanetPosition) -> list[YogaFact]:
    """In a kendra from the lagna, from the Moon, from both, or from neither."""
    from_lagna = [in_angles([pos])] if pos.house in KENDRA_HOUSES else []
    if pos.name == MOON:  # counted from itself it would always be "in the 1st"
        return from_lagna
    return [*from_lagna, *_kendra_from_moon(chart.planets[MOON], pos)]


def _kendra_from_moon(moon: PlanetPosition, pos: PlanetPosition) -> list[YogaFact]:
    if pos.sign == moon.sign:
        return [YogaFact(kind="is_with", planets=[pos.name], other=MOON)]
    if sign_distance(moon.sign, pos.sign) in KENDRA_HOUSES:
        return [in_angles_from([pos], moon)]
    return []


def _from_kendra(
    chart: SiderealContext, deb: PlanetPosition, helper: PlanetPosition, tie: YogaFactKind
) -> YogaFormationRule | None:
    """A planet tied to the sign of the weak one cancels the weakness from a kendra."""
    in_kendra = _kendra_facts(chart, helper)
    if not in_kendra:
        return None
    tied = YogaFact(kind=tie, planets=[helper.name], other=deb.name)
    rule = f"neecha_bhanga.{_KENDRA_RULE[tie]}"
    return formation(rule, _SRC_NEECHA_BHANGA, [tied, *in_kendra], [deb, helper])


def _beside_exalted(deb: PlanetPosition, strong: PlanetPosition) -> YogaFormationRule | None:
    if strong.sign != deb.sign:
        return None
    rule = "neecha_bhanga.conjunct_exalted_planet"
    return formation(rule, _SRC_NEECHA_BHANGA, [dignified(strong)], [deb, strong])


def _bhanga_conditions(chart: SiderealContext, deb: PlanetPosition) -> list[YogaFormationRule]:
    """All neecha-bhanga conditions that hold for one debilitated graha."""
    dispositor = chart.planets[SIGN_LORDS[deb.sign]]
    found = [_from_kendra(chart, deb, dispositor, "rules_sign_of")]
    if deb.sign in _STRONGEST_IN:
        strong = chart.planets[_STRONGEST_IN[deb.sign]]
        found.append(_from_kendra(chart, deb, strong, "strongest_in_sign_of"))
        found.append(_beside_exalted(deb, strong))
    return [rule for rule in found if rule is not None]


def rule_neecha_bhanga(chart: SiderealContext) -> list[YogaData]:
    """Cancellation of debilitation: the weakness, then every condition that cancels it."""
    seven = positions(chart, CLASSICAL_SEVEN)
    debilitated = [p for p in seven if p.dignity is Dignity.DEBILITATED]
    return [
        make_yoga(chart, _NEECHA_BHANGA, [_weakness(deb), *conditions])
        for deb in debilitated
        if (conditions := _bhanga_conditions(chart, deb))
    ]


def _weakness(deb: PlanetPosition) -> YogaFormationRule:
    return formation("neecha_bhanga.debilitated", _SRC_NEECHA_BHANGA, [dignified(deb)], [deb])


def rule_vipareeta(chart: SiderealContext) -> list[YogaData]:
    """Dusthana lords placed in dusthanas: Harsha, Sarala and Vimala."""
    return [
        _vipareeta_yoga(chart, kind, house, lord)
        for house, kind in _VIPAREETA
        if (lord := chart.planets[house_lord(house, chart.lagna.sign)]).house in DUSTHANA_HOUSES
    ]


def _vipareeta_yoga(
    chart: SiderealContext, kind: YogaKind, house: int, lord: PlanetPosition
) -> YogaData:
    rule = kind.key.replace("_", ".")
    facts = [ruler_placed(lord, house)]
    why = formation(rule, _SRC_VIPAREETA, facts, [lord], [house, lord.house])
    return make_yoga(chart, kind, [why])


FAMILY = YogaFamily(
    kinds=(_NEECHA_BHANGA, *(kind for _, kind in _VIPAREETA)),
    rules=(
        ("neecha_bhanga", rule_neecha_bhanga),
        ("vipareeta", rule_vipareeta),
    ),
)
