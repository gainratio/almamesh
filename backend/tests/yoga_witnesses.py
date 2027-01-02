"""Charts that, between them, form every yoga in the catalogue.

Random charts find the common yogas. Some Nabhasa shapes come up once in 400,000
births, so each of those has a real moment here instead. That also shows the sky
can make them: no rule is waiting for a position the planets never take.
"""

from __future__ import annotations

import random
from collections import defaultdict
from datetime import UTC, datetime
from functools import cache
from itertools import cycle

from almamesh.calculations import calculate_sidereal_context
from almamesh.constants.astrology import PlanetName, ZodiacSign
from almamesh.schemas.astrology import SiderealContext, YogaData
from almamesh.yogas.engine import create_yoga_engine
from almamesh.yogas.lordship import sign_of_house
from almamesh.yogas.primitives import CLASSICAL_SEVEN
from tests.yoga_builders import make_chart

RANDOM_CHARTS = 1500

# One birth for each Nabhasa yoga, all at 20 degrees north: the moment and the longitude.
LATITUDE = 20.0
REAL_BIRTHS: dict[str, tuple[datetime, float]] = {
    "ardha_chandra": (datetime(1984, 3, 28, 6, tzinfo=UTC), -170.0),
    "chakra": (datetime(2012, 1, 9, 12, tzinfo=UTC), -170.0),
    "dama": (datetime(1984, 12, 17, 12, tzinfo=UTC), -170.0),
    "danda": (datetime(1984, 12, 28, 18, tzinfo=UTC), -120.0),
    "gada": (datetime(1995, 11, 22, 6, tzinfo=UTC), -170.0),
    "gola": (datetime(1962, 2, 5, 12, tzinfo=UTC), -170.0),
    "hala": (datetime(1974, 11, 14, 0, tzinfo=UTC), -140.0),
    "ishu": (datetime(1984, 12, 28, 18, tzinfo=UTC), 50.0),
    "kamala": (datetime(2016, 3, 13, 12, tzinfo=UTC), -170.0),
    "kedara": (datetime(1985, 1, 1, 0, tzinfo=UTC), -170.0),
    "koota": (datetime(1984, 3, 28, 6, tzinfo=UTC), 110.0),
    "maala": (datetime(1993, 5, 29, 18, tzinfo=UTC), -170.0),
    "nabhasa_chapa": (datetime(1984, 3, 28, 6, tzinfo=UTC), -60.0),
    "nabhasa_chhatra": (datetime(1984, 3, 28, 6, tzinfo=UTC), 20.0),
    "nabhasa_musala": (datetime(1986, 2, 16, 12, tzinfo=UTC), -170.0),
    "nabhasa_sarpa": (datetime(1988, 7, 1, 6, tzinfo=UTC), -170.0),
    "nabhasa_shakata": (datetime(1981, 4, 5, 6, tzinfo=UTC), -170.0),
    "nala": (datetime(1981, 4, 11, 12, tzinfo=UTC), -170.0),
    "nauka": (datetime(1984, 3, 28, 6, tzinfo=UTC), -160.0),
    "pasha": (datetime(1984, 12, 29, 12, tzinfo=UTC), -170.0),
    "rajju": (datetime(1969, 11, 15, 18, tzinfo=UTC), -170.0),
    "samudra": (datetime(2012, 1, 9, 12, tzinfo=UTC), -130.0),
    "shakti": (datetime(1984, 12, 28, 18, tzinfo=UTC), -50.0),
    "shringataka": (datetime(1974, 11, 14, 0, tzinfo=UTC), -170.0),
    "shula": (datetime(1984, 10, 30, 6, tzinfo=UTC), -170.0),
    "vapi": (datetime(2016, 3, 13, 12, tzinfo=UTC), -160.0),
    "veena": (datetime(1986, 4, 21, 18, tzinfo=UTC), -170.0),
    "vihaga": (datetime(1981, 4, 5, 6, tzinfo=UTC), -100.0),
    "yuga": (datetime(1982, 11, 13, 18, tzinfo=UTC), -170.0),
    "yupa": (datetime(1984, 12, 28, 18, tzinfo=UTC), 150.0),
}


def real_chart(key: str) -> SiderealContext:
    """The chart of the real birth listed for this yoga."""
    moment, longitude = REAL_BIRTHS[key]
    return calculate_sidereal_context(moment, LATITUDE, longitude, reference_date=moment)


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


def adhi_in_one_sign() -> SiderealContext:
    """Adhi Yoga with all three helpers in the same sign, too rare for the random charts."""
    helpers = (PlanetName.MERCURY, PlanetName.JUPITER, PlanetName.VENUS)
    opposite = dict.fromkeys(helpers, ZodiacSign.LIBRA)
    return make_chart(ZodiacSign.ARIES, {PlanetName.MOON: ZodiacSign.ARIES, **opposite})


@cache
def every_yoga_seen() -> dict[str, list[YogaData]]:
    """Catalogue key -> every example of that yoga the witness charts formed."""
    seen: dict[str, list[YogaData]] = defaultdict(list)
    for chart in (*random_charts(), *map(real_chart, REAL_BIRTHS), adhi_in_one_sign()):
        for yoga in yogas_in(chart):
            seen[yoga.key].append(yoga)
    return dict(seen)
