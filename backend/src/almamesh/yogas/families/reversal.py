"""Weakness turned round: Neecha Bhanga and Vipareeta Raja Yoga."""

from __future__ import annotations

from almamesh.constants.astrology import EXALTATION_SIGN, SIGN_LORDS, Dignity, PlanetName
from almamesh.schemas.astrology import PlanetPosition, SiderealContext, YogaData, YogaFormationRule
from almamesh.yogas.lordship import DUSTHANA_HOUSES, KENDRA_HOUSES, house_lord
from almamesh.yogas.primitives import (
    CLASSICAL_SEVEN,
    MOON,
    formation,
    make_yoga,
    ordinal,
    positions,
    sign_distance,
)

_SRC_NEECHA_BHANGA = "Neecha-bhanga conditions per Phaladeepika and Jataka Parijata"
_SRC_VIPAREETA = "UK: Vipareeta Raja Yoga (Harsha/Sarala/Vimala - dusthana lords in dusthanas)"


def _in_kendra_from(chart: SiderealContext, pos: PlanetPosition) -> list[str]:
    """References (Lagna/Moon) from which ``pos`` sits in a kendra."""
    refs: list[str] = []
    if pos.house in KENDRA_HOUSES:
        refs.append("Lagna")
    if sign_distance(chart.planets[MOON].sign, pos.sign) in (1, 4, 7, 10):
        refs.append("Moon")
    return refs


def _bhanga_dispositor(chart: SiderealContext, deb: PlanetPosition) -> YogaFormationRule | None:
    dispositor = chart.planets[SIGN_LORDS[deb.sign]]
    refs = _in_kendra_from(chart, dispositor)
    if not refs:
        return None
    return formation(
        "neecha_bhanga.dispositor_in_kendra",
        f"Dispositor {dispositor.name.value.capitalize()} of debilitated "
        f"{deb.name.value.capitalize()} is in a kendra ({ordinal(dispositor.house)}) "
        f"from {' and '.join(refs)}",
        _SRC_NEECHA_BHANGA,
        [deb.name, dispositor.name],
        [deb.house, dispositor.house],
    )


def _bhanga_exaltation_lord(
    chart: SiderealContext, deb: PlanetPosition
) -> YogaFormationRule | None:
    occupant_name = next((p for p, sign in EXALTATION_SIGN.items() if sign == deb.sign), None)
    if occupant_name is None:
        return None
    occupant = chart.planets[occupant_name]
    refs = _in_kendra_from(chart, occupant)
    if not refs:
        return None
    return formation(
        "neecha_bhanga.exaltation_lord_of_sign_in_kendra",
        f"{occupant.name.value.capitalize()} (exalted in {deb.sign.value}, the "
        f"debilitation sign) is in a kendra ({ordinal(occupant.house)}) "
        f"from {' and '.join(refs)}",
        _SRC_NEECHA_BHANGA,
        [deb.name, occupant.name],
        [deb.house, occupant.house],
    )


def _is_exalted_companion(pos: PlanetPosition, deb: PlanetPosition) -> bool:
    return pos.name != deb.name and pos.sign == deb.sign and pos.dignity is Dignity.EXALTED


def _exalted_companions(chart: SiderealContext, deb: PlanetPosition) -> list[PlanetName]:
    return [p.name for p in positions(chart, CLASSICAL_SEVEN) if _is_exalted_companion(p, deb)]


def _bhanga_conjunct_exalted(
    chart: SiderealContext, deb: PlanetPosition
) -> YogaFormationRule | None:
    exalted = _exalted_companions(chart, deb)
    if not exalted:
        return None
    names = ", ".join(p.value.capitalize() for p in exalted)
    return formation(
        "neecha_bhanga.conjunct_exalted_planet",
        f"Debilitated {deb.name.value.capitalize()} is conjunct exalted {names}",
        _SRC_NEECHA_BHANGA,
        [deb.name, *exalted],
        [deb.house],
    )


def _bhanga_conditions(chart: SiderealContext, deb: PlanetPosition) -> list[YogaFormationRule]:
    """All neecha-bhanga conditions that hold for one debilitated graha."""
    candidates = (
        _bhanga_dispositor(chart, deb),
        _bhanga_exaltation_lord(chart, deb),
        _bhanga_conjunct_exalted(chart, deb),
    )
    return [rule for rule in candidates if rule is not None]


def rule_neecha_bhanga(chart: SiderealContext) -> list[YogaData]:
    """Cancellation of debilitation — every fired condition traced explicitly."""
    out: list[YogaData] = []
    for planet in CLASSICAL_SEVEN:
        deb = chart.planets[planet]
        if deb.dignity is not Dignity.DEBILITATED:
            continue
        if conditions := _bhanga_conditions(chart, deb):
            out.append(_neecha_bhanga_yoga(chart, deb, conditions))
    return out


def _neecha_bhanga_yoga(
    chart: SiderealContext, deb: PlanetPosition, conditions: list[YogaFormationRule]
) -> YogaData:
    planets = sorted({name for rule in conditions for name in rule.planets}, key=lambda p: p.value)
    houses = sorted({house for rule in conditions for house in rule.houses})
    return make_yoga(
        chart,
        name="Neecha Bhanga Raja Yoga",
        display_name=(
            f"Neecha Bhanga Raja Yoga (debilitated {deb.name.value.capitalize()} cancelled: "
            f"{len(conditions)} condition(s))"
        ),
        category="raja",
        description=f"Debilitation of {deb.name.value.capitalize()} is cancelled",
        effects="Weakness transformed into eventual rise",
        planets=planets,
        houses=houses,
        formation_rules=conditions,
    )


_VIPAREETA_SUBTYPES = ((6, "harsha", "Harsha"), (8, "sarala", "Sarala"), (12, "vimala", "Vimala"))


def rule_vipareeta(chart: SiderealContext) -> list[YogaData]:
    """Dusthana lords placed in dusthanas: Harsha/Sarala/Vimala (UK)."""
    out: list[YogaData] = []
    for house, rule_key, label in _VIPAREETA_SUBTYPES:
        lord = chart.planets[house_lord(house, chart.lagna.sign)]
        if lord.house not in DUSTHANA_HOUSES:
            continue
        out.append(_vipareeta_yoga(chart, house, rule_key, label, lord))
    return out


def _vipareeta_yoga(
    chart: SiderealContext, house: int, rule_key: str, label: str, lord: PlanetPosition
) -> YogaData:
    description = (
        f"{label}: the {ordinal(house)} lord {lord.name.value.capitalize()} "
        f"placed in the {ordinal(lord.house)} (dusthana)"
    )
    return make_yoga(
        chart,
        name="Vipareeta Raja Yoga",
        display_name=f"Vipareeta Raja Yoga ({description})",
        category="raja",
        description=description,
        effects="Rise precipitated through adversity and its reversal",
        planets=[lord.name],
        houses=[house, lord.house],
        formation_rules=[
            formation(
                f"vipareeta.{rule_key}",
                description,
                _SRC_VIPAREETA,
                [lord.name],
                [house, lord.house],
            )
        ],
    )
