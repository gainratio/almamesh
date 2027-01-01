"""Yogas of the Rahu-Ketu axis."""

from __future__ import annotations

from almamesh.constants.astrology import PlanetName
from almamesh.schemas.astrology import SiderealContext, YogaData
from almamesh.yogas.primitives import CLASSICAL_SEVEN, YogaFamily, YogaKind, formation, make_yoga

_SRC_KALA_SARPA = "Traditional dosha (post-BPHS nibandha): all grahas hemmed by the nodal axis"


# No classical text in our sources names this yoga, hence "modern".
_KALA_SARPA = YogaKind(
    "kala_sarpa",
    "Kala Sarpa Yoga",
    "dosha",
    "challenging",
    "Concentrated karmic pressure along the nodal axis",
    "modern",
)


def _strictly_within_arc(longitude: float, start: float, end: float) -> bool:
    span = (end - start) % 360.0
    offset = (longitude - start) % 360.0
    return 0.0 < offset < span


def _kala_sarpa_side(chart: SiderealContext) -> str | None:
    """Which nodal arc holds all seven grahas, or None."""
    rahu, ketu = chart.planets[PlanetName.RAHU], chart.planets[PlanetName.KETU]
    longitudes = [chart.planets[p].longitude for p in CLASSICAL_SEVEN]
    for side, start, end in (
        ("Rahu-to-Ketu", rahu.longitude, ketu.longitude),
        ("Ketu-to-Rahu", ketu.longitude, rahu.longitude),
    ):
        if all(_strictly_within_arc(lon, start, end) for lon in longitudes):
            return side
    return None


def rule_kala_sarpa(chart: SiderealContext) -> list[YogaData]:
    """All seven classical grahas on one side of the Rahu-Ketu axis."""
    side = _kala_sarpa_side(chart)
    if side is None:
        return []
    rahu, ketu = chart.planets[PlanetName.RAHU], chart.planets[PlanetName.KETU]
    description = f"All seven grahas within the {side} arc of the nodal axis"
    return [
        make_yoga(
            chart,
            _KALA_SARPA,
            display_name=f"Kala Sarpa Yoga ({description})",
            description=description,
            planets=[PlanetName.RAHU, PlanetName.KETU],
            houses=[rahu.house, ketu.house],
            formation_rules=[
                formation(
                    "kala_sarpa.all_grahas_one_side",
                    description,
                    _SRC_KALA_SARPA,
                    [PlanetName.RAHU, PlanetName.KETU],
                    [rahu.house, ketu.house],
                )
            ],
        )
    ]


FAMILY = YogaFamily(kinds=(_KALA_SARPA,), rules=(("kala_sarpa", rule_kala_sarpa),))
