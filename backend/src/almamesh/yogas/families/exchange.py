"""Links between houses through their lords: Parivartana and Dhana."""

from __future__ import annotations

from itertools import combinations

from almamesh.constants.astrology import PlanetName
from almamesh.schemas.astrology import PlanetPosition, SiderealContext, YogaData
from almamesh.yogas.lordship import DUSTHANA_HOUSES, house_lord
from almamesh.yogas.primitives import (
    CLASSICAL_SEVEN,
    formation,
    in_exchange,
    make_yoga,
    ordinal,
)

_SRC_PARIVARTANA = "Parivartana (exchange) sambandha; Maha/Khala/Dainya per the UK tradition"
_SRC_DHANA = "BPHS, Dhana-yoga adhyaya: associations of the 2nd/5th/9th/11th lords"


def _parivartana_subtype(houses: set[int]) -> tuple[str, str]:
    if houses & DUSTHANA_HOUSES:
        return "dainya", "Dainya"
    if 3 in houses:
        return "khala", "Khala"
    return "maha", "Maha"


def rule_parivartana(chart: SiderealContext) -> list[YogaData]:
    """Mutual sign exchange between two grahas (Maha/Khala/Dainya)."""
    return [
        _parivartana_yoga(chart, chart.planets[a], chart.planets[b])
        for a, b in combinations(CLASSICAL_SEVEN, 2)
        if in_exchange(chart.planets[a], chart.planets[b])
    ]


def _parivartana_yoga(chart: SiderealContext, a: PlanetPosition, b: PlanetPosition) -> YogaData:
    houses = {a.house, b.house}
    rule_key, label = _parivartana_subtype(houses)
    description = (
        f"{label} Parivartana: {a.name.value.capitalize()} and {b.name.value.capitalize()} "
        f"exchange signs (houses {' and '.join(ordinal(h) for h in sorted(houses))})"
    )
    return make_yoga(
        chart,
        name="Parivartana Yoga",
        display_name=f"Parivartana Yoga ({description})",
        category="special",
        description=description,
        effects="The two houses' agendas become interlocked and mutually felt",
        planets=[a.name, b.name],
        houses=sorted(houses),
        formation_rules=[
            formation(
                f"parivartana.{rule_key}",
                description,
                _SRC_PARIVARTANA,
                [a.name, b.name],
                sorted(houses),
            )
        ],
    )


_DHANA_PAIRS = ((2, 5), (2, 9), (2, 11), (5, 11), (9, 11))


# (rule id, human detail, planets, houses) — the shape one dhana relation emits.
_DhanaRelation = tuple[str, str, list[PlanetName], list[int]]


def _dhana_exchange_or_conjunction(
    lord_a: PlanetPosition, lord_b: PlanetPosition, house_a: int, house_b: int
) -> _DhanaRelation | None:
    if lord_a.name == lord_b.name:
        return None  # one graha lording both houses is no pair-relation
    if lord_a.house == house_b and lord_b.house == house_a:
        detail = f"lords of the {ordinal(house_a)} and {ordinal(house_b)} exchange houses"
        return "dhana.lords_exchange", detail, [lord_a.name, lord_b.name], [house_a, house_b]
    if lord_a.sign == lord_b.sign:
        detail = (
            f"{ordinal(house_a)} lord {lord_a.name.value.capitalize()} conjunct "
            f"{ordinal(house_b)} lord {lord_b.name.value.capitalize()}"
        )
        houses = [house_a, house_b, lord_a.house]
        return "dhana.lords_conjunction", detail, [lord_a.name, lord_b.name], houses
    return None


def _dhana_placement(
    lord: PlanetPosition, own_house: int, other_house: int
) -> _DhanaRelation | None:
    if lord.house != other_house:
        return None
    detail = (
        f"{ordinal(own_house)} lord {lord.name.value.capitalize()} in the {ordinal(other_house)}"
    )
    return "dhana.lord_placed", detail, [lord.name], sorted({own_house, other_house})


def _dhana_relation(chart: SiderealContext, house_a: int, house_b: int) -> _DhanaRelation | None:
    """Strongest dhana relation for one wealth-house pair, or None."""
    lagna = chart.lagna.sign
    lord_a = chart.planets[house_lord(house_a, lagna)]
    lord_b = chart.planets[house_lord(house_b, lagna)]
    return (
        _dhana_exchange_or_conjunction(lord_a, lord_b, house_a, house_b)
        or _dhana_placement(lord_a, house_a, house_b)
        or _dhana_placement(lord_b, house_b, house_a)
    )


def rule_dhana(chart: SiderealContext) -> list[YogaData]:
    """Associations among the wealth-house (2/5/9/11) lords (BPHS)."""
    out: list[YogaData] = []
    for house_a, house_b in _DHANA_PAIRS:
        relation = _dhana_relation(chart, house_a, house_b)
        if relation is None:
            continue
        rule_id, detail, planets, houses = relation
        out.append(_dhana_yoga(chart, rule_id, detail, planets, houses))
    return out


def _dhana_yoga(
    chart: SiderealContext,
    rule_id: str,
    detail: str,
    planets: list[PlanetName],
    houses: list[int],
) -> YogaData:
    return make_yoga(
        chart,
        name="Dhana Yoga",
        display_name=f"Dhana Yoga ({detail})",
        category="dhana",
        description=detail,
        effects="Wealth accumulation through the linked houses",
        planets=planets,
        houses=houses,
        formation_rules=[formation(rule_id, detail, _SRC_DHANA, planets, houses)],
    )
