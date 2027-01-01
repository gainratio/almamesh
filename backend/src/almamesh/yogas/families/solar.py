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
    YogaFamily,
    YogaKind,
    formation,
    make_yoga,
    occupants_of_sign,
)

_SRC_SURYA_TRIO = "BPHS, Surya-yoga adhyaya (Vesi/Vasi/Ubhayachari)"


_SURYA_COUNTABLE = (MARS, MERCURY, JUPITER, VENUS, SATURN)


_EFFECTS = "Balanced fortunes, eloquence and supportive circumstances"
# BPHS 38.4: benefics here give good results and malefics the reverse, so "mixed".
_VESI = YogaKind("vesi", "Vesi Yoga", "surya", "mixed", _EFFECTS)
_VASI = YogaKind("vasi", "Vasi Yoga", "surya", "mixed", _EFFECTS)
_UBHAYACHARI = YogaKind("ubhayachari", "Ubhayachari Yoga", "surya", "mixed", _EFFECTS)


def rule_surya_yogas(chart: SiderealContext) -> list[YogaData]:
    """Occupancy of the 2nd/12th from the Sun by non-Moon grahas (BPHS)."""
    sun = chart.planets[SUN]
    second = occupants_of_sign(chart, sign_of_house(2, sun.sign), _SURYA_COUNTABLE)
    twelfth = occupants_of_sign(chart, sign_of_house(12, sun.sign), _SURYA_COUNTABLE)
    if second and twelfth:
        spec = (_UBHAYACHARI, "2nd and 12th", second + twelfth)
    elif second:
        spec = (_VESI, "2nd", second)
    elif twelfth:
        spec = (_VASI, "12th", twelfth)
    else:
        return []
    return [_surya_yoga(chart, sun, *spec)]


def _surya_yoga(
    chart: SiderealContext,
    sun: PlanetPosition,
    kind: YogaKind,
    side: str,
    others: list[PlanetPosition],
) -> YogaData:
    description = f"Planets (other than the Moon) in the {side} from the Sun"
    planets = [SUN] + [p.name for p in others]
    houses = [sun.house] + [p.house for p in others]
    return make_yoga(
        chart,
        kind,
        display_name=f"{kind.name} ({description})",
        description=description,
        planets=planets,
        houses=houses,
        formation_rules=[
            formation(f"surya.{kind.key}", description, _SRC_SURYA_TRIO, planets, houses)
        ],
    )


FAMILY = YogaFamily(kinds=(_VESI, _VASI, _UBHAYACHARI), rules=(("surya_yogas", rule_surya_yogas),))
