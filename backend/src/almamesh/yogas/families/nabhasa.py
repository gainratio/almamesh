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
from almamesh.schemas.astrology import (
    SiderealContext,
    YogaData,
    YogaFact,
    YogaFactKind,
    YogaNature,
)
from almamesh.yogas.books import bphs, brihat_jataka, cite
from almamesh.yogas.facts import placed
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
    make_yoga,
    positions,
)

_SRC_AKRITI = cite(bphs(35, "9-15"), brihat_jataka(12, "4-9"))
_SRC_DALA = cite(bphs(35, "8"), brihat_jataka(12, "2"))
_SRC_ASHRAYA = cite(bphs(35, "7"), brihat_jataka(12, "2"))
_SRC_SANKHYA = cite(bphs(35, "16-17"), brihat_jataka(12, "10"))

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
        _kind("gada", "Gada Yoga", "supportive", "Hard work that pays, and learning"),
        tuple(frozenset({a, b}) for a, b in ((1, 4), (4, 7), (7, 10), (10, 1))),
    ),
    (
        _kind(
            "nabhasa_shakata",
            "Nabhasa Shakata Yoga",
            "challenging",
            "Hard work for little money, and few friends",
        ),
        (_every(6, 1),),
    ),
    (
        _kind(
            "vihaga",
            "Vihaga Yoga",
            "mixed",
            "Always being on the move, carrying messages, and quarrels",
        ),
        (_every(6, 4),),
    ),
    (
        _kind(
            "shringataka", "Shringataka Yoga", "mixed", "Liking a fight, with happiness and wealth"
        ),
        (_every(4, 1),),
    ),
    (
        _kind("hala", "Hala Yoga", "challenging", "Farm work, little money, and worry"),
        (_every(4, 2), _every(4, 3), _every(4, 4)),
    ),
    (
        _kind("kamala", "Kamala Yoga", "supportive", "Wealth, a good character, and fame"),
        (_every(3, 1),),
    ),
    (
        _kind("vapi", "Vapi Yoga", "supportive", "Saving up wealth that lasts, and happiness"),
        (_every(3, 2), _every(3, 3)),
    ),
    (
        _kind("yupa", "Yupa Yoga", "supportive", "A spiritual life, religious duties, and respect"),
        (_run(1, 4),),
    ),
    (
        _kind(
            "ishu",
            "Ishu Yoga",
            "mixed",
            "Rough trades, such as making weapons or guarding prisoners",
        ),
        (_run(4, 4),),
    ),
    (
        _kind(
            "shakti", "Shakti Yoga", "challenging", "Little money or success, but skill in a fight"
        ),
        (_run(7, 4),),
    ),
    (
        _kind(
            "danda",
            "Danda Yoga",
            "challenging",
            "Little money, being far from family, and serving others",
        ),
        (_run(10, 4),),
    ),
    (
        _kind(
            "nauka",
            "Nauka Yoga",
            "mixed",
            "Wealth, fame, and a living made from water, but being mean with money",
        ),
        (_run(1, 7),),
    ),
    (
        _kind(
            "koota", "Koota Yoga", "challenging", "Little money, cunning, and life in rough places"
        ),
        (_run(4, 7),),
    ),
    (
        _kind(
            "nabhasa_chhatra",
            "Nabhasa Chhatra Yoga",
            "supportive",
            "Kindness to one's own people, with the happiest years first and last",
        ),
        (_run(7, 7),),
    ),
    (
        _kind(
            "nabhasa_chapa",
            "Nabhasa Chapa Yoga",
            "mixed",
            "Secrets, wandering, and bad luck, but happy middle years",
        ),
        (_run(10, 7),),
    ),
    (
        _kind(
            "ardha_chandra",
            "Ardha Chandra Yoga",
            "supportive",
            "Leading others, being well liked, and wealth",
        ),
        tuple(_run(start, 7) for start in range(1, 13) if start not in KENDRA_HOUSES),
    ),
    (
        _kind("chakra", "Chakra Yoga", "supportive", "The highest rank, above other leaders"),
        (_every(2, 1),),
    ),
    (
        _kind("samudra", "Samudra Yoga", "supportive", "Great and lasting wealth, and being loved"),
        (_every(2, 2),),
    ),
)
_AKRITI_BY_HOUSES = {houses: kind for kind, shapes in _AKRITI for houses in shapes}

# Indexed by sign number modulo 3: movable, fixed, dual.
_ASHRAYA: tuple[tuple[YogaKind, YogaFactKind], ...] = (
    (
        _kind(
            "rajju", "Rajju Yoga", "mixed", "Travel and earning far from home, with a hard streak"
        ),
        "all_in_movable_signs",
    ),
    (
        _kind(
            "nabhasa_musala",
            "Nabhasa Musala Yoga",
            "supportive",
            "Honour, wisdom, wealth, and a firm character",
        ),
        "all_in_fixed_signs",
    ),
    (
        _kind("nala", "Nala Yoga", "supportive", "Great skill, saving money, and helping family"),
        "all_in_dual_signs",
    ),
)

_MAALA = _kind("maala", "Maala Yoga", "supportive", "Happiness, good food, and comfort")
_SARPA = _kind(
    "nabhasa_sarpa",
    "Nabhasa Sarpa Yoga",
    "challenging",
    "Hardship, little money, and depending on others",
)
# The Moon is ignored on both sides (Garga, quoted by Bhattotpala on 12.2).
_BENEFIC_TRIO = (MERCURY, JUPITER, VENUS)
_MALEFIC_TRIO = (SUN, MARS, SATURN)

# Indexed by the number of signs filled, less one.
_SANKHYA = (
    _kind(
        "gola", "Gola Yoga", "challenging", "Strength, but little money or learning, and sadness"
    ),
    _kind(
        "yuga", "Yuga Yoga", "challenging", "Going against custom, little money, and being left out"
    ),
    _kind("shula", "Shula Yoga", "mixed", "Sharpness and courage, but little money"),
    _kind(
        "kedara", "Kedara Yoga", "supportive", "Being useful to many people, farming, and wealth"
    ),
    _kind(
        "pasha", "Pasha Yoga", "mixed", "Skill at work and many helpers, but also being tied down"
    ),
    _kind("dama", "Dama Yoga", "supportive", "Helping others, and wealth earned honestly"),
    _kind(
        "veena", "Veena Yoga", "supportive", "Love of music and dance, skill, and leading others"
    ),
)


class _Shape(NamedTuple):
    kind: YogaKind
    facts: list[YogaFact]
    source: str
    planets: tuple[PlanetName, ...] = CLASSICAL_SEVEN


def _houses_filled(chart: SiderealContext) -> list[int]:
    return sorted({p.house for p in positions(chart, CLASSICAL_SEVEN)})


def _akriti(chart: SiderealContext) -> _Shape | None:
    houses = _houses_filled(chart)
    kind = _AKRITI_BY_HOUSES.get(frozenset(houses))
    if kind is None:
        return None
    return _Shape(kind, [YogaFact(kind="fill_houses", houses=houses)], _SRC_AKRITI)


def _ashraya(chart: SiderealContext) -> _Shape | None:
    signs = {sign_index(p.sign) for p in positions(chart, CLASSICAL_SEVEN)}
    qualities = {sign % len(_ASHRAYA) for sign in signs}
    if len(signs) == 1 or len(qualities) > 1:
        return None
    kind, quality = _ASHRAYA[qualities.pop()]
    return _Shape(kind, [YogaFact(kind=quality)], _SRC_ASHRAYA)


def _alone_in_three_kendras(
    chart: SiderealContext,
    kind: YogaKind,
    trio: tuple[PlanetName, ...],
    rivals: tuple[PlanetName, ...],
) -> _Shape | None:
    who = positions(chart, trio)
    filled = {p.house for p in who} & KENDRA_HOUSES
    if len(filled) < len(trio) or any(p.house in KENDRA_HOUSES for p in positions(chart, rivals)):
        return None
    rivals_out = YogaFact(kind="are_outside_angles", planets=list(rivals))
    return _Shape(kind, [placed(who), rivals_out], _SRC_DALA, trio)


def _dala(chart: SiderealContext) -> _Shape | None:
    return _alone_in_three_kendras(
        chart, _MAALA, _BENEFIC_TRIO, _MALEFIC_TRIO
    ) or _alone_in_three_kendras(chart, _SARPA, _MALEFIC_TRIO, _BENEFIC_TRIO)


def _sankhya(chart: SiderealContext) -> _Shape:
    houses = _houses_filled(chart)  # one sign is one house, so this also counts signs
    kind: YogaFactKind = "all_in_one_sign" if len(houses) == 1 else "spread_over_signs"
    fact = YogaFact(kind=kind, houses=houses)
    return _Shape(_SANKHYA[len(houses) - 1], [fact], _SRC_SANKHYA)


def _emit(chart: SiderealContext, shape: _Shape) -> YogaData:
    rule = f"nabhasa.{shape.kind.key}"
    why = formation(rule, shape.source, shape.facts, positions(chart, shape.planets))
    return make_yoga(chart, shape.kind, [why])


def rule_nabhasa(chart: SiderealContext) -> list[YogaData]:
    """Every Nabhasa yoga of the chart, after the texts' own order of precedence."""
    formed = list(filter(None, (_akriti(chart) or _ashraya(chart), _dala(chart))))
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
