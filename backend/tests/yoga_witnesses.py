"""Charts that, between them, form every yoga in the catalogue.

Random charts find the common yogas; the Nabhasa shapes are dealt out by hand
because some of them (all seven planets in one sign) almost never come up.
"""

from __future__ import annotations

import random
from collections import defaultdict
from functools import cache
from itertools import cycle

from almamesh.constants.astrology import PlanetName, ZodiacSign
from almamesh.schemas.astrology import SiderealContext, YogaData
from almamesh.yogas.engine import create_yoga_engine
from almamesh.yogas.lordship import sign_of_house
from almamesh.yogas.primitives import CLASSICAL_SEVEN
from tests.yoga_builders import make_chart

RANDOM_CHARTS = 1500

# Each list of houses makes one Nabhasa shape when the seven planets fill it in turn.
SHAPE_HOUSES: tuple[tuple[int, ...], ...] = (
    (1, 4),
    (1, 7),
    (4, 10),
    (1, 5, 9),
    (2, 6, 10),
    (1, 4, 7, 10),
    (2, 5, 8, 11),
    (1, 2, 3, 4),
    (4, 5, 6, 7),
    (7, 8, 9, 10),
    (10, 11, 12, 1),
    (1, 2, 3, 4, 5, 6, 7),
    (4, 5, 6, 7, 8, 9, 10),
    (7, 8, 9, 10, 11, 12, 1),
    (10, 11, 12, 1, 2, 3, 4),
    (2, 3, 4, 5, 6, 7, 8),
    (1, 3, 5, 7, 9, 11),
    (2, 4, 6, 8, 10, 12),
    (1,),
    (2, 3),
    (2, 3, 5),
)
ONE_KIND_OF_SIGN = (
    (ZodiacSign.ARIES, ZodiacSign.CANCER, ZodiacSign.LIBRA),
    (ZodiacSign.TAURUS, ZodiacSign.LEO, ZodiacSign.AQUARIUS),
    (ZodiacSign.GEMINI, ZodiacSign.SAGITTARIUS, ZodiacSign.PISCES),
)


def yogas_in(chart: SiderealContext) -> list[YogaData]:
    return create_yoga_engine(chart).evaluate_all_yogas()


def chart_in_houses(
    houses: tuple[int, ...] | list[int], lagna: ZodiacSign = ZodiacSign.ARIES
) -> SiderealContext:
    """The seven planets dealt round ``houses`` in order, every house used."""
    deal = zip(CLASSICAL_SEVEN, cycle(houses), strict=False)
    return make_chart(lagna, {planet: sign_of_house(house, lagna) for planet, house in deal})


def chart_in_signs(signs: tuple[ZodiacSign, ...]) -> SiderealContext:
    """The seven planets dealt round ``signs``, with the first sign rising."""
    return make_chart(signs[0], dict(zip(CLASSICAL_SEVEN, cycle(signs), strict=False)))


@cache
def random_charts(count: int = RANDOM_CHARTS) -> tuple[SiderealContext, ...]:
    rng = random.Random(300)
    signs = list(ZodiacSign)
    return tuple(
        make_chart(
            rng.choice(signs),
            {planet: (rng.choice(signs), rng.uniform(0, 29.9)) for planet in PlanetName},
        )
        for _ in range(count)
    )


@cache
def every_yoga_seen() -> dict[str, list[YogaData]]:
    """Catalogue key -> every example of that yoga the witness charts formed."""
    shapes = [chart_in_houses(houses) for houses in SHAPE_HOUSES]
    shapes += [chart_in_signs(signs) for signs in ONE_KIND_OF_SIGN]
    seen: dict[str, list[YogaData]] = defaultdict(list)
    for chart in (*random_charts(), *shapes):
        for yoga in yogas_in(chart):
            seen[yoga.key].append(yoga)
    return dict(seen)
