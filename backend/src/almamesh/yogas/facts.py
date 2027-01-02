"""Why a yoga is in the chart: facts as data, and the plain English made from them.

A rule hands back facts ("Mars rules the 5th house"), never a finished line. The
web app says the same facts in the reader's language. Here they become the English
that the AI prompts read.
"""

from __future__ import annotations

from collections.abc import Sequence
from typing import Final, NamedTuple

from almamesh.constants.astrology import Dignity, PlanetName
from almamesh.schemas.astrology import PlanetPosition, YogaFact, YogaFactKind
from almamesh.yogas.lordship import house_of_sign

ENGLISH: Final[dict[YogaFactKind, str]] = {
    "is_in_house": "{planets} is in the {houses} house",
    "share_house": "{planets} are together in the {houses} house",
    "are_in_houses": "{planets} are in the {houses} houses",
    "is_at_home": "{planets} is in its own sign in the {houses} house",
    "is_exalted": "{planets} is in its strongest sign in the {houses} house",
    "is_debilitated": "{planets} is in its weakest sign in the {houses} house",
    "is_in_friends_sign": "{planets} is in a friendly planet's sign in the {houses} house",
    "is_in_rivals_sign": "{planets} is in an unfriendly planet's sign in the {houses} house",
    "is_in_angle": "{planets} is in an angle of the chart (the {houses} house)",
    "share_angle": "{planets} are in an angle of the chart (the {houses} house)",
    "are_in_angles": "{planets} are in angles of the chart (the {houses} houses)",
    "is_in_angle_from": "{planets} is in an angle from {other} (the {houses} sign from it)",
    "share_angle_from": "{planets} are in an angle from {other} (the {houses} sign from it)",
    "are_in_angles_from": "{planets} are in angles from {other} (the {houses} signs from it)",
    "are_outside_angles": "{planets} are outside the four angles of the chart "
    "(the 1st, 4th, 7th, and 10th houses)",
    "every_angle_filled": "there is a planet in each of the four angles of the chart "
    "(the 1st, 4th, 7th, and 10th houses)",
    "is_with": "{planets} is in the same sign as {other}",
    "are_with": "{planets} are in the same sign as {other}",
    "is_from": "{planets} is in the {houses} sign from {other}",
    "share_from": "{planets} are in the {houses} sign from {other}",
    "are_from": "{planets} are in the {houses} signs from {other}",
    "is_right_after": "{planets} is in the sign right after {other}",
    "are_right_after": "{planets} are in the sign right after {other}",
    "is_right_before": "{planets} is in the sign right before {other}",
    "are_right_before": "{planets} are in the sign right before {other}",
    "nobody_beside": "no planet is in the sign right before or right after {other} "
    "(the Sun, Rahu, and Ketu do not count)",
    "is_helpful": "{planets} is a helpful planet",
    "are_helpful": "{planets} are helpful planets",
    "is_harsh": "{planets} is a harsh planet",
    "are_harsh": "{planets} are harsh planets",
    "rules_house": "{planets} rules the {houses} house",
    "rules_houses": "{planets} rules the {houses} houses",
    "ruler_is_in": "{planets} rules the {house[0]} house and is in the {house[1]} house",
    "ruler_is_home": "{planets} rules the {houses} house and is in it",
    "rules_sign_of": "{planets} rules the sign {other} is in",
    "host_of_hard_rulers": "{planets} rules the signs that the rulers of the 6th, 8th, and 12th "
    "houses are in, and is in one of those houses itself, with a harsh planet beside it or "
    "looking at it",
    "hosts_of_hard_rulers": "{planets} rule the signs that the rulers of the 6th, 8th, and 12th "
    "houses are in, and each of them is in one of those houses itself, with a harsh planet beside "
    "it or looking at it",
    "navamsa_ruler_is_in": "{planets} rules the rising sign of the navamsa (the chart of ninth "
    "parts) and is in the {houses} house",
    "strongest_in_sign_of": "the sign {other} is in is where {planets} is strongest",
    "swap_signs": "{planets} are in each other's signs, which ties the {houses} houses together",
    "look_at_each_other": "{planets} look at each other (a mutual aspect)",
    "looks_at": "{planets} looks at {other} (an aspect)",
    "look_at": "{planets} look at {other} (an aspect)",
    "looks_at_house": "{planets} looks at the {houses} house (an aspect)",
    "look_at_house": "{planets} look at the {houses} house (an aspect)",
    "does_not_look_at_house": "{planets} does not look at the {houses} house",
    "no_helper_near": "no helpful planet is with {other} or looks at it",
    "helpful_in_hard_houses": "the helpful planets are all in the difficult houses, "
    "the 6th, 8th, and 12th ({planets})",
    "harsh_in_good_houses": "the harsh planets are all in the good houses, "
    "the 1st, 4th, 5th, 7th, 9th, and 10th ({planets})",
    "only_helpful_in_house": "only helpful planets are in the {houses} house ({planets})",
    "only_helpful_from": "only helpful planets are in the {houses} sign from {other} ({planets})",
    "only_helpful_both_sides": "only helpful planets are on both sides of the rising sign "
    "({planets})",
    "only_harsh_both_sides": "only harsh planets are on both sides of the rising sign ({planets})",
    "one_side_of_nodes": "all seven planets, from the Sun to Saturn, are on one side of the "
    "line between Rahu and Ketu",
    "rising_sign_after_rahu": "the rising sign is on the side that runs from Rahu to Ketu",
    "fill_houses": "the seven planets fill the {houses} houses and no others",
    "spread_over_signs": "the seven planets are spread over {count} signs",
    "all_in_one_sign": "all seven planets are in one sign",
    "all_in_movable_signs": "all seven planets are in movable signs "
    "(Aries, Cancer, Libra, and Capricorn)",
    "all_in_fixed_signs": "all seven planets are in fixed signs "
    "(Taurus, Leo, Scorpio, and Aquarius)",
    "all_in_dual_signs": "all seven planets are in dual signs "
    "(Gemini, Virgo, Sagittarius, and Pisces)",
}

_NAMES: Final[dict[PlanetName | None, str]] = {
    **{name: name.value.capitalize() for name in PlanetName},
    PlanetName.SUN: "the Sun",
    PlanetName.MOON: "the Moon",
    None: "",
}
_ORDINALS: Final = {1: "1st", 2: "2nd", 3: "3rd"}


def in_words(items: Sequence[str]) -> str:
    """``["1st", "4th", "7th"]`` -> ``"1st, 4th, and 7th"``."""
    if len(items) < 3:
        return " and ".join(items)
    return f"{', '.join(items[:-1])}, and {items[-1]}"


def _clause(fact: YogaFact) -> str:
    ordinals = [_ORDINALS.get(house, f"{house}th") for house in fact.houses]
    return ENGLISH[fact.kind].format(
        planets=in_words([_NAMES[name] for name in fact.planets]),
        houses=in_words(ordinals),
        house=ordinals,
        other=_NAMES[fact.other],
        count=len(ordinals),
    )


def say(facts: Sequence[YogaFact]) -> str:
    """The facts as one plain English sentence."""
    *before, last = [_clause(fact) for fact in facts]
    sentence = f"{', '.join(before)}, and {last}" if before else last
    return f"{sentence[0].upper()}{sentence[1:]}."


_KIND_OF_DIGNITY: Final[dict[Dignity, YogaFactKind]] = {
    Dignity.OWN: "is_at_home",
    Dignity.EXALTED: "is_exalted",
    Dignity.DEBILITATED: "is_debilitated",
}


def dignified(position: PlanetPosition) -> YogaFact:
    """The planet is in its own, its strongest or its weakest sign."""
    kind = _KIND_OF_DIGNITY[position.dignity]
    return YogaFact(kind=kind, planets=[position.name], houses=[position.house])


class _Wording(NamedTuple):
    """The three ways to say one thing: a planet, several in one place, several in several."""

    one: YogaFactKind
    together: YogaFactKind
    apart: YogaFactKind


_IN_HOUSES = _Wording("is_in_house", "share_house", "are_in_houses")
_FROM = _Wording("is_from", "share_from", "are_from")
_IN_ANGLES = _Wording("is_in_angle", "share_angle", "are_in_angles")
_IN_ANGLES_FROM = _Wording("is_in_angle_from", "share_angle_from", "are_in_angles_from")


def _where(wording: _Wording, who: Sequence[PlanetPosition], places: set[int]) -> YogaFact:
    kind = wording.one if len(who) == 1 else wording.together
    if len(places) > 1:
        kind = wording.apart
    return YogaFact(kind=kind, planets=[p.name for p in who], houses=sorted(places))


def _where_from(
    wording: _Wording, who: Sequence[PlanetPosition], origin: PlanetPosition
) -> YogaFact:
    """Counted in signs from ``origin``, whose own sign is the 1st."""
    fact = _where(wording, who, {house_of_sign(p.sign, origin.sign) for p in who})
    return fact.model_copy(update={"other": origin.name})


def placed(who: Sequence[PlanetPosition]) -> YogaFact:
    """The house or houses these planets are in."""
    return _where(_IN_HOUSES, who, {p.house for p in who})


def counted_from(who: Sequence[PlanetPosition], origin: PlanetPosition) -> YogaFact:
    return _where_from(_FROM, who, origin)


def in_angles(who: Sequence[PlanetPosition]) -> YogaFact:
    return _where(_IN_ANGLES, who, {p.house for p in who})


def in_angles_from(who: Sequence[PlanetPosition], origin: PlanetPosition) -> YogaFact:
    return _where_from(_IN_ANGLES_FROM, who, origin)


def rules(planet: PlanetName, houses: Sequence[int]) -> YogaFact:
    kind: YogaFactKind = "rules_house" if len(houses) == 1 else "rules_houses"
    return YogaFact(kind=kind, planets=[planet], houses=list(houses))


def ruler_placed(ruler: PlanetPosition, house: int) -> YogaFact:
    """The ruler of ``house``, and the house it is in."""
    if ruler.house == house:
        return YogaFact(kind="ruler_is_home", planets=[ruler.name], houses=[house])
    return YogaFact(kind="ruler_is_in", planets=[ruler.name], houses=[house, ruler.house])


def _by_number(
    one: YogaFactKind,
    several: YogaFactKind,
    who: Sequence[PlanetPosition],
    other: PlanetName | None = None,
) -> YogaFact:
    kind = one if len(who) == 1 else several
    return YogaFact(kind=kind, planets=[p.name for p in who], other=other)


def _if_any(
    one: YogaFactKind,
    several: YogaFactKind,
    who: Sequence[PlanetPosition],
    other: PlanetName | None = None,
) -> list[YogaFact]:
    return [_by_number(one, several, who, other)] if who else []


def on_either_side(
    other: PlanetName, before: Sequence[PlanetPosition], after: Sequence[PlanetPosition]
) -> list[YogaFact]:
    """Who is in the signs right before and right after ``other``."""
    return [
        *_if_any("is_right_before", "are_right_before", before, other),
        *_if_any("is_right_after", "are_right_after", after, other),
    ]


def looking_at(who: Sequence[PlanetPosition], house: int) -> YogaFact:
    fact = _by_number("looks_at_house", "look_at_house", who)
    return fact.model_copy(update={"houses": [house]})


def reaching(who: Sequence[PlanetPosition], target: PlanetPosition) -> list[YogaFact]:
    """Who is in the target's sign, and who looks at it from another sign."""
    beside = [p for p in who if p.sign == target.sign]
    afar = [p for p in who if p.sign != target.sign]
    return [
        *_if_any("is_with", "are_with", beside, target.name),
        *_if_any("looks_at", "look_at", afar, target.name),
    ]


def misplaced_hosts(hosts: Sequence[PlanetPosition]) -> YogaFact:
    """Planets that rule the signs the dusthana rulers are in, and sit in dusthanas themselves."""
    return _by_number("host_of_hard_rulers", "hosts_of_hard_rulers", hosts)


def swapped(a: PlanetPosition, b: PlanetPosition) -> YogaFact:
    """The two planets are in each other's signs."""
    houses = sorted((a.house, b.house))
    return YogaFact(kind="swap_signs", planets=[a.name, b.name], houses=houses)


def helpful_or_harsh(who: Sequence[PlanetPosition], helpful: set[PlanetName]) -> list[YogaFact]:
    """Which of these planets are helpful in this chart, and which are harsh."""
    good, hard = ([p for p in who if (p.name in helpful) is kind] for kind in (True, False))
    return [
        *_if_any("is_helpful", "are_helpful", good),
        *_if_any("is_harsh", "are_harsh", hard),
    ]
