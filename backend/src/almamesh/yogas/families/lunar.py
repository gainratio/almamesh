"""Yogas read from the Moon: Gajakesari, Sunapha/Anapha/Durudhara/Kemadruma, Adhi."""

from __future__ import annotations

from almamesh.schemas.astrology import PlanetPosition, SiderealContext, YogaData
from almamesh.yogas.lordship import sign_of_house
from almamesh.yogas.primitives import (
    JUPITER,
    MARS,
    MERCURY,
    MOON,
    SATURN,
    VENUS,
    YogaFamily,
    YogaKind,
    formation,
    make_yoga,
    occupants_of_sign,
    ordinal,
    sign_distance,
)

# BPHS 36.3-4 gives a stricter Gajakesari, which also asks for a benefic link to Jupiter.
_SRC_GAJAKESARI = "300IC 1; Phaladeepika 6.14 (as Kesari)"
_SRC_CHANDRA_QUARTET = "Phaladeepika 6.5; BPHS 37.7-13"
_SRC_ADHI = "BPHS 37.5; Phaladeepika 6.42"


_GAJAKESARI = YogaKind(
    "gajakesari",
    "Gajakesari Yoga",
    "auspicious",
    "supportive",
    "Lasting reputation, intelligence and virtuous standing",
)
_SUNAPHA = YogaKind(
    "sunapha", "Sunapha Yoga", "chandra", "supportive", "Self-earned prosperity and standing"
)
_ANAPHA = YogaKind("anapha", "Anapha Yoga", "chandra", "supportive", "Health, character and renown")
_DURUDHARA = YogaKind(
    "durudhara",
    "Durudhara Yoga",
    "chandra",
    "supportive",
    "Resources and supportive company on both sides",
)
_KEMADRUMA = YogaKind(
    "kemadruma",
    "Kemadruma Yoga",
    "dosha",
    "challenging",
    "An unsupported Moon: struggles unless cancelled elsewhere",
)
_ADHI = YogaKind(
    "adhi",
    "Adhi Yoga",
    "special",
    "supportive",
    "Leadership, prosperity and the defeat of opposition",
)


def rule_gajakesari(chart: SiderealContext) -> list[YogaData]:
    """Jupiter in a kendra (1/4/7/10) counted from the Moon (BPHS)."""
    moon, jupiter = chart.planets[MOON], chart.planets[JUPITER]
    distance = sign_distance(moon.sign, jupiter.sign)
    if distance not in (1, 4, 7, 10):
        return []
    description = f"Jupiter in the {ordinal(distance)} from the Moon"
    return [
        make_yoga(
            chart,
            _GAJAKESARI,
            display_name=f"Gajakesari Yoga ({description})",
            description="Jupiter in a kendra from the Moon",
            planets=[MOON, JUPITER],
            houses=[moon.house, jupiter.house],
            formation_rules=[
                formation(
                    "gajakesari.jupiter_kendra_from_moon",
                    description,
                    _SRC_GAJAKESARI,
                    [MOON, JUPITER],
                    [moon.house, jupiter.house],
                )
            ],
        )
    ]


_CHANDRA_COUNTABLE = (MARS, MERCURY, JUPITER, VENUS, SATURN)


def _chandra_quartet_emission(
    second: list[PlanetPosition],
    twelfth: list[PlanetPosition],
) -> tuple[YogaKind, str, list[PlanetPosition]]:
    if second and twelfth:
        return (
            _DURUDHARA,
            "Planets (other than the Sun) on both sides of the Moon",
            second + twelfth,
        )
    if second:
        return (
            _SUNAPHA,
            "A planet (other than the Sun) in the 2nd from the Moon",
            second,
        )
    if twelfth:
        return (
            _ANAPHA,
            "A planet (other than the Sun) in the 12th from the Moon",
            twelfth,
        )
    return (
        _KEMADRUMA,
        "No planet (other than the Sun) in the 2nd or 12th from the Moon",
        [],
    )


def rule_chandra_yogas(chart: SiderealContext) -> list[YogaData]:
    """Occupancy of the 2nd/12th from the Moon by non-Sun grahas (BPHS)."""
    moon = chart.planets[MOON]
    second = occupants_of_sign(chart, sign_of_house(2, moon.sign), _CHANDRA_COUNTABLE)
    twelfth = occupants_of_sign(chart, sign_of_house(12, moon.sign), _CHANDRA_COUNTABLE)
    kind, description, others = _chandra_quartet_emission(second, twelfth)
    planets = [MOON] + [p.name for p in others]
    houses = [moon.house] + [p.house for p in others]
    return [
        make_yoga(
            chart,
            kind,
            display_name=f"{kind.name} ({description})",
            description=description,
            planets=planets,
            houses=houses,
            formation_rules=[
                formation(f"chandra.{kind.key}", description, _SRC_CHANDRA_QUARTET, planets, houses)
            ],
        )
    ]


def rule_adhi(chart: SiderealContext) -> list[YogaData]:
    """All three natural benefics (Mer/Jup/Ven) in the 6th/7th/8th from Moon."""
    moon = chart.planets[MOON]
    trio = (MERCURY, JUPITER, VENUS)
    distances = {p: sign_distance(moon.sign, chart.planets[p].sign) for p in trio}
    if not all(d in (6, 7, 8) for d in distances.values()):
        return []
    description = "Mercury, Jupiter and Venus all in the 6th/7th/8th from the Moon"
    planets = list(trio)
    houses = [chart.planets[p].house for p in trio]
    return [
        make_yoga(
            chart,
            _ADHI,
            display_name=f"Adhi Yoga ({description})",
            description=description,
            planets=planets,
            houses=houses,
            formation_rules=[
                formation("adhi.benefics_678_from_moon", description, _SRC_ADHI, planets, houses)
            ],
        )
    ]


FAMILY = YogaFamily(
    kinds=(_GAJAKESARI, _SUNAPHA, _ANAPHA, _DURUDHARA, _KEMADRUMA, _ADHI),
    rules=(
        ("gajakesari", rule_gajakesari),
        ("chandra_yogas", rule_chandra_yogas),
        ("adhi", rule_adhi),
    ),
)
