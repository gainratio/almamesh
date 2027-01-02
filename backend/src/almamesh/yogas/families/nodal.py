"""Yogas of the Rahu-Ketu axis."""

from __future__ import annotations

from functools import partial

from almamesh.constants.astrology import PlanetName
from almamesh.schemas.astrology import SiderealContext, YogaData, YogaFact
from almamesh.yogas.books import RAMAN_APPENDIX
from almamesh.yogas.facts import placed
from almamesh.yogas.primitives import (
    CLASSICAL_SEVEN,
    NODES,
    Weakener,
    YogaFamily,
    YogaKind,
    formation,
    make_yoga,
    occupants_of_sign,
    positions,
)


def _strictly_within_arc(longitude: float, start: float, end: float) -> bool:
    span = (end - start) % 360.0
    offset = (longitude - start) % 360.0
    return 0.0 < offset < span


def _someone_with(node: PlanetName, chart: SiderealContext) -> list[YogaFact]:
    there = chart.planets[node]
    who = occupants_of_sign(chart, there.sign, CLASSICAL_SEVEN)
    return [placed([*who, there])] if who else []


def _lagna_after_rahu(chart: SiderealContext) -> list[YogaFact]:
    rahu, ketu = positions(chart, NODES)
    after = _strictly_within_arc(chart.lagna.longitude, rahu.longitude, ketu.longitude)
    return [YogaFact(kind="rising_sign_after_rahu")] if after else []


# Raman, Appendix I: it "does not find a place in the classical astrological
# literature", hence "modern". His note is also the source of what weakens it.
_KALA_SARPA = YogaKind(
    "kala_sarpa",
    "Kala Sarpa Yoga",
    "dosha",
    "challenging",
    "Setbacks and delays, but also hard work that can lead to the top",
    "modern",
    weakeners=(
        *(
            Weakener(
                f"kala_sarpa.with_{node.value}",
                "cancels",
                RAMAN_APPENDIX,
                partial(_someone_with, node),
            )
            for node in NODES
        ),
        Weakener("kala_sarpa.rising_sign", "softens", RAMAN_APPENDIX, _lagna_after_rahu),
    ),
)


def _all_on_one_side(chart: SiderealContext) -> bool:
    rahu, ketu = (node.longitude for node in positions(chart, NODES))
    after_rahu = [
        _strictly_within_arc(p.longitude, rahu, ketu) for p in positions(chart, CLASSICAL_SEVEN)
    ]
    after_ketu = [
        _strictly_within_arc(p.longitude, ketu, rahu) for p in positions(chart, CLASSICAL_SEVEN)
    ]
    return all(after_rahu) or all(after_ketu)


def rule_kala_sarpa(chart: SiderealContext) -> list[YogaData]:
    """All seven classical grahas on one side of the Rahu-Ketu axis."""
    if not _all_on_one_side(chart):
        return []
    fact = YogaFact(kind="one_side_of_nodes")
    nodes = positions(chart, NODES)
    why = formation("kala_sarpa.all_grahas_one_side", RAMAN_APPENDIX, [fact], nodes)
    return [make_yoga(chart, _KALA_SARPA, [why])]


FAMILY = YogaFamily(kinds=(_KALA_SARPA,), rules=(("kala_sarpa", rule_kala_sarpa),))
