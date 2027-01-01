"""Yogas made by which houses hold benefics or malefics."""

from __future__ import annotations

from almamesh.constants.astrology import SIGN_LORDS, Dignity, PlanetName, ZodiacSign
from almamesh.schemas.astrology import PlanetPosition, SiderealContext, YogaData, YogaFormationRule
from almamesh.yogas.lordship import KENDRA_HOUSES, sign_of_house
from almamesh.yogas.primitives import (
    CLASSICAL_SEVEN,
    JUPITER,
    MARS,
    MERCURY,
    MOON,
    SUN,
    VENUS,
    YogaFamily,
    YogaKind,
    formation,
    hemming_kind,
    make_yoga,
    natural_benefics,
    occupants_of_sign,
)

_SRC_AMALA = "Phaladeepika (Amala yoga); benefic/malefic nature per BPHS ch. 3"
_SRC_KARTARI = "Phaladeepika (Shubha/Papa Kartari)"
_SRC_CHATUSSAGARA = "300IC (Chatussagara: all four kendras occupied)"
_SRC_SARASWATI = "Phaladeepika (Saraswati yoga)"


_AMALA = YogaKind(
    "amala",
    "Amala Yoga",
    "auspicious",
    "supportive",
    "Lasting, unblemished reputation through righteous deeds",
)
_SHUBHA_KARTARI = YogaKind(
    "shubha_kartari",
    "Shubha Kartari Yoga",
    "auspicious",
    "supportive",
    "Protection and support around the self",
)
_PAPA_KARTARI = YogaKind(
    "papa_kartari",
    "Papa Kartari Yoga",
    "dosha",
    "challenging",
    "Pressure and constraint around the self",
)
_CHATUSSAGARA = YogaKind(
    "chatussagara",
    "Chatussagara Yoga",
    "special",
    "supportive",
    "Stability and renown spanning the four quarters",
)
_SARASWATI = YogaKind(
    "saraswati",
    "Saraswati Yoga",
    "auspicious",
    "supportive",
    "Learning, eloquence and creative intelligence",
)


def _benefic_only_tenth(
    chart: SiderealContext, benefics: set[PlanetName], ref_sign: ZodiacSign
) -> list[PlanetPosition]:
    """Occupants of the 10th from ``ref_sign`` IF all are benefic, else []."""
    occupants = occupants_of_sign(chart, sign_of_house(10, ref_sign), list(PlanetName))
    if occupants and hemming_kind(occupants, benefics) is True:
        return occupants
    return []


def _amala_reference(
    chart: SiderealContext,
    benefics: set[PlanetName],
    ref_name: str,
    ref_sign: ZodiacSign,
) -> tuple[YogaFormationRule, list[PlanetPosition]] | None:
    """The Amala formation for one reference (Lagna/Moon), or None."""
    occupants = _benefic_only_tenth(chart, benefics, ref_sign)
    if not occupants:
        return None
    trace = formation(
        "amala.benefic_only_10th",
        f"Only benefics in the 10th from {ref_name}",
        _SRC_AMALA,
        [p.name for p in occupants],
        [p.house for p in occupants],
    )
    return trace, occupants


def _amala_yoga(
    chart: SiderealContext, fired: list[YogaFormationRule], involved: list[PlanetPosition]
) -> YogaData:
    return make_yoga(
        chart,
        _AMALA,
        display_name="Amala Yoga (a stainless 10th: benefics only)",
        description="The 10th from Lagna or Moon occupied by benefics alone",
        planets=[p.name for p in involved],
        houses=[p.house for p in involved],
        formation_rules=fired,
    )


def rule_amala(chart: SiderealContext) -> list[YogaData]:
    """Only natural benefics occupying the 10th from Lagna or from the Moon."""
    benefics = natural_benefics(chart)
    references = (("Lagna", chart.lagna.sign), ("Moon", chart.planets[MOON].sign))
    fired: list[YogaFormationRule] = []
    involved: list[PlanetPosition] = []
    for ref_name, ref_sign in references:
        if (result := _amala_reference(chart, benefics, ref_name, ref_sign)) is not None:
            fired.append(result[0])
            involved.extend(result[1])
    if not fired:
        return []
    return [_amala_yoga(chart, fired, involved)]


def rule_kartari(chart: SiderealContext) -> list[YogaData]:
    """Lagna hemmed by pure benefics (Shubha) or pure malefics (Papa)."""
    twelfth = occupants_of_sign(chart, sign_of_house(12, chart.lagna.sign), list(PlanetName))
    second = occupants_of_sign(chart, sign_of_house(2, chart.lagna.sign), list(PlanetName))
    if not twelfth or not second:
        return []
    kind = hemming_kind(twelfth + second, natural_benefics(chart))
    if kind is None:
        return []
    return [_kartari_yoga(chart, twelfth + second, shubha=kind)]


def _kartari_yoga(
    chart: SiderealContext, occupants: list[PlanetPosition], *, shubha: bool
) -> YogaData:
    kind = _SHUBHA_KARTARI if shubha else _PAPA_KARTARI
    side = "shubha" if shubha else "papa"
    hemmed_by = "benefics" if shubha else "malefics"
    description = f"The lagna hemmed: only {hemmed_by} occupy the 12th and 2nd"
    planets = [p.name for p in occupants]
    return make_yoga(
        chart,
        kind,
        display_name=f"{kind.name} ({description})",
        description=description,
        planets=planets,
        houses=[2, 12],
        formation_rules=[formation(f"kartari.{side}", description, _SRC_KARTARI, planets, [2, 12])],
    )


def _kendra_occupants(chart: SiderealContext) -> list[PlanetPosition]:
    return [chart.planets[p] for p in CLASSICAL_SEVEN if chart.planets[p].house in KENDRA_HOUSES]


def rule_chatussagara(chart: SiderealContext) -> list[YogaData]:
    """Every kendra from lagna occupied by at least one classical graha."""
    in_kendras = _kendra_occupants(chart)
    if {p.house for p in in_kendras} != set(KENDRA_HOUSES):
        return []
    description = "All four kendras (1/4/7/10) occupied by grahas"
    planets = [p.name for p in in_kendras]
    return [
        make_yoga(
            chart,
            _CHATUSSAGARA,
            display_name=f"Chatussagara Yoga ({description})",
            description=description,
            planets=planets,
            houses=sorted(KENDRA_HOUSES),
            formation_rules=[
                formation(
                    "chatussagara.all_kendras_occupied",
                    description,
                    _SRC_CHATUSSAGARA,
                    planets,
                    sorted(KENDRA_HOUSES),
                )
            ],
        )
    ]


# BPHS naisargika-maitri, Jupiter's row: friends are Sun, Moon, Mars.
_JUPITER_NAISARGIKA_FRIENDS = frozenset({SUN, MOON, MARS})
_SARASWATI_HOUSES = frozenset({1, 2, 4, 5, 7, 9, 10})


def _jupiter_dignified_for_saraswati(jupiter: PlanetPosition) -> bool:
    if jupiter.dignity in (Dignity.OWN, Dignity.EXALTED):
        return True
    return SIGN_LORDS[jupiter.sign] in _JUPITER_NAISARGIKA_FRIENDS


def _saraswati_trio(chart: SiderealContext) -> list[PlanetPosition] | None:
    """The Mer/Jup/Ven trio when Saraswati's placement + dignity clauses hold."""
    trio = [chart.planets[p] for p in (MERCURY, JUPITER, VENUS)]
    if not all(p.house in _SARASWATI_HOUSES for p in trio):
        return None
    if not _jupiter_dignified_for_saraswati(chart.planets[JUPITER]):
        return None
    return trio


def rule_saraswati(chart: SiderealContext) -> list[YogaData]:
    """Jup/Ven/Mer in kendra, trikona or the 2nd, with dignified Jupiter."""
    trio = _saraswati_trio(chart)
    if trio is None:
        return []
    description = (
        "Mercury, Jupiter and Venus in kendra/trikona/2nd with Jupiter in "
        "own, exaltation or a friend's sign"
    )
    planets = [p.name for p in trio]
    houses = [p.house for p in trio]
    return [
        make_yoga(
            chart,
            _SARASWATI,
            display_name=f"Saraswati Yoga ({description})",
            description=description,
            planets=planets,
            houses=houses,
            formation_rules=[
                formation(
                    "saraswati.benefics_kendra_trikona_2nd",
                    description,
                    _SRC_SARASWATI,
                    planets,
                    houses,
                )
            ],
        )
    ]


FAMILY = YogaFamily(
    kinds=(_AMALA, _SHUBHA_KARTARI, _PAPA_KARTARI, _CHATUSSAGARA, _SARASWATI),
    rules=(
        ("amala", rule_amala),
        ("kartari", rule_kartari),
        ("chatussagara", rule_chatussagara),
        ("saraswati", rule_saraswati),
    ),
)
