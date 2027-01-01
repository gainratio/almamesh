"""Nabhasa yogas: the overall shape the seven planets make together.

The shapes are data: each Akriti yoga is the exact set of houses the planets
fill, looked up in one table. The nodes do not count.

Which group wins when several fit:
- Sankhya (how many signs are filled) counts only when no other Nabhasa yoga
  forms (BPHS 35.17; Brihat Jataka 12.10).
- Ashraya (one kind of sign) gives way to an Akriti shape made by the same
  planets (Brihat Jataka 12.12).
- All seven planets in one sign are Gola, not Ashraya (Bhattotpala on 12.12).

Two of the classical 32 are left out because they cannot happen. Vajra and Yava
need Mercury or Venus three signs away from the Sun; Mercury is never more than
28 degrees from it, Venus never more than 47. Varahamihira says the same
(Brihat Jataka 12.6).
"""

from __future__ import annotations

from typing import NamedTuple

from almamesh.constants.astrology import PlanetName
from almamesh.schemas.astrology import SiderealContext, YogaData, YogaNature
from almamesh.yogas.lordship import KENDRA_HOUSES, sign_index
from almamesh.yogas.primitives import (
    CLASSICAL_SEVEN,
    JUPITER,
    MARS,
    MERCURY,
    OVERALL_SHAPE,
    SATURN,
    SUN,
    VENUS,
    YogaFamily,
    YogaKind,
    formation,
    in_words,
    make_yoga,
    positions,
)

_SRC_AKRITI = "BPHS 35.9-15 (Akriti group); Brihat Jataka 12.4-9"
_SRC_DALA = "BPHS 35.8 (Dala group); Brihat Jataka 12.2"
_SRC_ASHRAYA = "BPHS 35.7 (Ashraya group); Brihat Jataka 12.2"
_SRC_SANKHYA = "BPHS 35.16-17 (Sankhya group); Brihat Jataka 12.10"

_Houses = frozenset[int]


def _kind(key: str, name: str, nature: YogaNature, effects: str) -> YogaKind:
    return YogaKind(key, name, OVERALL_SHAPE, nature, effects)


def _run(start: int, length: int) -> _Houses:
    """``length`` consecutive houses counted from ``start``."""
    return frozenset((start - 1 + step) % 12 + 1 for step in range(length))


def _every(step: int, start: int) -> _Houses:
    """Every ``step``-th house round the chart, beginning at ``start``."""
    return frozenset(range(start, 13, step))


_AKRITI: tuple[tuple[YogaKind, tuple[_Houses, ...]], ...] = (
    (
        _kind("gada", "Gada Yoga", "supportive", "Steady effort to earn, and learning"),
        tuple(frozenset({a, b}) for a, b in ((1, 4), (4, 7), (7, 10), (10, 1))),
    ),
    (
        _kind("nabhasa_shakata", "Nabhasa Shakata Yoga", "challenging", "Ups and downs in work"),
        (_every(6, 1),),
    ),
    (
        _kind("vihaga", "Vihaga Yoga", "mixed", "A life on the move, carrying messages"),
        (_every(6, 4),),
    ),
    (
        _kind("shringataka", "Shringataka Yoga", "mixed", "A fighting spirit and later comfort"),
        (_every(4, 1),),
    ),
    (
        _kind("hala", "Hala Yoga", "challenging", "Hard physical work for modest returns"),
        (_every(4, 2), _every(4, 3), _every(4, 4)),
    ),
    (
        _kind("kamala", "Kamala Yoga", "supportive", "Wealth, virtue and a wide name"),
        (_every(3, 1),),
    ),
    (
        _kind("vapi", "Vapi Yoga", "supportive", "Gathering and keeping wealth"),
        (_every(3, 2), _every(3, 3)),
    ),
    (_kind("yupa", "Yupa Yoga", "supportive", "A giving, religious turn of mind"), (_run(1, 4),)),
    (_kind("ishu", "Ishu Yoga", "mixed", "Hard trades, guarding and enforcing"), (_run(4, 4),)),
    (
        _kind("shakti", "Shakti Yoga", "challenging", "Money slow to come, skill in a fight"),
        (_run(7, 4),),
    ),
    (
        _kind("danda", "Danda Yoga", "challenging", "Serving others, far from one's own"),
        (_run(10, 4),),
    ),
    (
        _kind("nauka", "Nauka Yoga", "mixed", "A living from water, fame, a tight purse"),
        (_run(1, 7),),
    ),
    (
        _kind("koota", "Koota Yoga", "challenging", "Hard places and guarded dealings"),
        (_run(4, 7),),
    ),
    (
        _kind(
            "nabhasa_chhatra", "Nabhasa Chhatra Yoga", "supportive", "Sheltering one's own people"
        ),
        (_run(7, 7),),
    ),
    (
        _kind(
            "nabhasa_chapa", "Nabhasa Chapa Yoga", "mixed", "Keeping secrets, happiest in mid-life"
        ),
        (_run(10, 7),),
    ),
    (
        _kind(
            "ardha_chandra", "Ardha Chandra Yoga", "supportive", "Leading people and being liked"
        ),
        tuple(_run(start, 7) for start in range(1, 13) if start not in KENDRA_HOUSES),
    ),
    (_kind("chakra", "Chakra Yoga", "supportive", "High standing among others"), (_every(2, 1),)),
    (
        _kind("samudra", "Samudra Yoga", "supportive", "Lasting wealth and affection"),
        (_every(2, 2),),
    ),
)
_AKRITI_BY_HOUSES = {houses: kind for kind, shapes in _AKRITI for houses in shapes}

# Indexed by sign number modulo 3: movable, fixed, dual.
_ASHRAYA = (
    (_kind("rajju", "Rajju Yoga", "mixed", "Travel, and earning away from home"), "movable"),
    (
        _kind("nabhasa_musala", "Nabhasa Musala Yoga", "supportive", "Standing and firmness"),
        "fixed",
    ),
    (_kind("nala", "Nala Yoga", "supportive", "Skill, charm and care with money"), "dual"),
)

_MAALA = _kind("maala", "Maala Yoga", "supportive", "Comfort and ease")
_SARPA = _kind(
    "nabhasa_sarpa", "Nabhasa Sarpa Yoga", "challenging", "Hardship and leaning on others"
)
# The Moon is ignored on both sides (Garga, quoted by Bhattotpala on 12.2).
_BENEFIC_TRIO = (MERCURY, JUPITER, VENUS)
_MALEFIC_TRIO = (SUN, MARS, SATURN)

# Indexed by the number of signs filled, less one.
_SANKHYA = (
    _kind("gola", "Gola Yoga", "challenging", "Strength with little to spend"),
    _kind("yuga", "Yuga Yoga", "challenging", "Going one's own way, at a cost"),
    _kind("shula", "Shula Yoga", "mixed", "A sharp, brave and restless nature"),
    _kind("kedara", "Kedara Yoga", "supportive", "Being useful to many, work with land"),
    _kind("pasha", "Pasha Yoga", "mixed", "Skill and talk, with many ties"),
    _kind("dama", "Dama Yoga", "supportive", "Fair earnings and helping others"),
    _kind("veena", "Veena Yoga", "supportive", "Love of music and the arts, and leading others"),
)


class _Shape(NamedTuple):
    kind: YogaKind
    detail: str
    source: str
    planets: tuple[PlanetName, ...] = CLASSICAL_SEVEN


def _akriti(chart: SiderealContext) -> _Shape | None:
    houses = frozenset(p.house for p in positions(chart, CLASSICAL_SEVEN))
    kind = _AKRITI_BY_HOUSES.get(houses)
    if kind is None:
        return None
    detail = f"The seven planets fill exactly houses {in_words(sorted(houses))}"
    return _Shape(kind, detail, _SRC_AKRITI)


def _ashraya(chart: SiderealContext) -> _Shape | None:
    signs = {sign_index(p.sign) for p in positions(chart, CLASSICAL_SEVEN)}
    qualities = {sign % len(_ASHRAYA) for sign in signs}
    if len(signs) == 1 or len(qualities) > 1:
        return None
    kind, quality = _ASHRAYA[qualities.pop()]
    return _Shape(kind, f"All seven planets are in {quality} signs", _SRC_ASHRAYA)


def _alone_in_three_kendras(
    chart: SiderealContext, trio: tuple[PlanetName, ...], rivals: tuple[PlanetName, ...]
) -> bool:
    filled = {p.house for p in positions(chart, trio)} & KENDRA_HOUSES
    return len(filled) == len(trio) and not any(
        p.house in KENDRA_HOUSES for p in positions(chart, rivals)
    )


def _dala(chart: SiderealContext) -> _Shape | None:
    if _alone_in_three_kendras(chart, _BENEFIC_TRIO, _MALEFIC_TRIO):
        detail = "Mercury, Jupiter and Venus hold three kendras, with no malefic in any kendra"
        return _Shape(_MAALA, detail, _SRC_DALA, _BENEFIC_TRIO)
    if _alone_in_three_kendras(chart, _MALEFIC_TRIO, _BENEFIC_TRIO):
        detail = "The Sun, Mars and Saturn hold three kendras, with no benefic in any kendra"
        return _Shape(_SARPA, detail, _SRC_DALA, _MALEFIC_TRIO)
    return None


def _sankhya(chart: SiderealContext) -> _Shape:
    filled = len({p.sign for p in positions(chart, CLASSICAL_SEVEN)})
    signs = "1 sign" if filled == 1 else f"{filled} signs"
    return _Shape(_SANKHYA[filled - 1], f"The seven planets fill {signs}", _SRC_SANKHYA)


def _emit(chart: SiderealContext, shape: _Shape) -> YogaData:
    houses = [p.house for p in positions(chart, shape.planets)]
    return make_yoga(
        chart,
        shape.kind,
        display_name=f"{shape.kind.name} ({shape.detail})",
        description=shape.detail,
        planets=shape.planets,
        houses=houses,
        formation_rules=[
            formation(
                f"nabhasa.{shape.kind.key}", shape.detail, shape.source, shape.planets, houses
            )
        ],
    )


def rule_nabhasa(chart: SiderealContext) -> list[YogaData]:
    """Every Nabhasa yoga of the chart, after the texts' own order of precedence."""
    formed = [shape for shape in (_akriti(chart) or _ashraya(chart), _dala(chart)) if shape]
    return [_emit(chart, shape) for shape in formed or [_sankhya(chart)]]


FAMILY = YogaFamily(
    kinds=(
        *(kind for kind, _ in _AKRITI),
        *(kind for kind, _ in _ASHRAYA),
        _MAALA,
        _SARPA,
        *_SANKHYA,
    ),
    rules=(("nabhasa", rule_nabhasa),),
)
