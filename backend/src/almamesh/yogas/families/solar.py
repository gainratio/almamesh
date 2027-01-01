"""Yogas read from the Sun: Vesi, Vasi and Ubhayachari."""

from __future__ import annotations

from almamesh.schemas.astrology import PlanetPosition, SiderealContext, YogaData
from almamesh.yogas.lordship import sign_of_house
from almamesh.yogas.primitives import (
    JUPITER,
    MARS,
    MERCURY,
    SATURN,
    SUN,
    VENUS,
    formation,
    make_yoga,
    occupants_of_sign,
)

_SRC_SURYA_TRIO = "BPHS, Surya-yoga adhyaya (Vesi/Vasi/Ubhayachari)"


_SURYA_COUNTABLE = (MARS, MERCURY, JUPITER, VENUS, SATURN)


def rule_surya_yogas(chart: SiderealContext) -> list[YogaData]:
    """Occupancy of the 2nd/12th from the Sun by non-Moon grahas (BPHS)."""
    sun = chart.planets[SUN]
    second = occupants_of_sign(chart, sign_of_house(2, sun.sign), _SURYA_COUNTABLE)
    twelfth = occupants_of_sign(chart, sign_of_house(12, sun.sign), _SURYA_COUNTABLE)
    if second and twelfth:
        spec = ("Ubhayachari Yoga", "surya.ubhayachari", second + twelfth)
    elif second:
        spec = ("Vesi Yoga", "surya.vesi", second)
    elif twelfth:
        spec = ("Vasi Yoga", "surya.vasi", twelfth)
    else:
        return []
    return [_surya_yoga(chart, sun, *spec)]


def _surya_yoga(
    chart: SiderealContext,
    sun: PlanetPosition,
    name: str,
    rule_id: str,
    others: list[PlanetPosition],
) -> YogaData:
    sides = {"surya.vesi": "2nd", "surya.vasi": "12th", "surya.ubhayachari": "2nd and 12th"}
    description = f"Planets (other than the Moon) in the {sides[rule_id]} from the Sun"
    planets = [SUN] + [p.name for p in others]
    houses = [sun.house] + [p.house for p in others]
    return make_yoga(
        chart,
        name=name,
        display_name=f"{name} ({description})",
        category="surya",
        description=description,
        effects="Balanced fortunes, eloquence and supportive circumstances",
        planets=planets,
        houses=houses,
        formation_rules=[formation(rule_id, description, _SRC_SURYA_TRIO, planets, houses)],
    )
