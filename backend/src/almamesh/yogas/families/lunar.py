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
    formation,
    make_yoga,
    occupants_of_sign,
    ordinal,
    sign_distance,
)

_SRC_GAJAKESARI = "BPHS, Chandra-yoga adhyaya (Gajakesari)"
_SRC_CHANDRA_QUARTET = "BPHS, Chandra-yoga adhyaya (Sunapha/Anapha/Durudhara/Kemadruma)"
_SRC_ADHI = "BPHS, Chandra-yoga adhyaya (Adhi yoga)"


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
            name="Gajakesari Yoga",
            display_name=f"Gajakesari Yoga ({description})",
            category="auspicious",
            description="Jupiter in a kendra from the Moon",
            effects="Lasting reputation, intelligence and virtuous standing",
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
) -> tuple[str, str, str, list[PlanetPosition]]:
    if second and twelfth:
        return (
            "Durudhara Yoga",
            "chandra.durudhara",
            "Planets (other than the Sun) on both sides of the Moon",
            second + twelfth,
        )
    if second:
        return (
            "Sunapha Yoga",
            "chandra.sunapha",
            "A planet (other than the Sun) in the 2nd from the Moon",
            second,
        )
    if twelfth:
        return (
            "Anapha Yoga",
            "chandra.anapha",
            "A planet (other than the Sun) in the 12th from the Moon",
            twelfth,
        )
    return (
        "Kemadruma Yoga",
        "chandra.kemadruma",
        "No planet (other than the Sun) in the 2nd or 12th from the Moon",
        [],
    )


def rule_chandra_yogas(chart: SiderealContext) -> list[YogaData]:
    """Occupancy of the 2nd/12th from the Moon by non-Sun grahas (BPHS)."""
    moon = chart.planets[MOON]
    second = occupants_of_sign(chart, sign_of_house(2, moon.sign), _CHANDRA_COUNTABLE)
    twelfth = occupants_of_sign(chart, sign_of_house(12, moon.sign), _CHANDRA_COUNTABLE)
    name, rule_id, description, others = _chandra_quartet_emission(second, twelfth)
    effects = {
        "Sunapha Yoga": "Self-earned prosperity and standing",
        "Anapha Yoga": "Health, character and renown",
        "Durudhara Yoga": "Resources and supportive company on both sides",
        "Kemadruma Yoga": "An unsupported Moon: struggles unless cancelled elsewhere",
    }[name]
    planets = [MOON] + [p.name for p in others]
    houses = [moon.house] + [p.house for p in others]
    category = "dosha" if name == "Kemadruma Yoga" else "chandra"
    return [
        make_yoga(
            chart,
            name=name,
            display_name=f"{name} ({description})",
            category=category,
            description=description,
            effects=effects,
            planets=planets,
            houses=houses,
            formation_rules=[
                formation(rule_id, description, _SRC_CHANDRA_QUARTET, planets, houses)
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
            name="Adhi Yoga",
            display_name=f"Adhi Yoga ({description})",
            category="special",
            description=description,
            effects="Leadership, prosperity and the defeat of opposition",
            planets=planets,
            houses=houses,
            formation_rules=[
                formation("adhi.benefics_678_from_moon", description, _SRC_ADHI, planets, houses)
            ],
        )
    ]
