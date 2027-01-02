"""Yoga rules, one module per family. Adding a family means adding it to ``FAMILIES``."""

from almamesh.yogas.families import (
    conjunctions,
    exchange,
    house_rulers,
    lunar,
    mahapurusha,
    nabhasa,
    nodal,
    occupancy,
    penury,
    raja,
    reversal,
    solar,
)

FAMILIES = (
    mahapurusha.FAMILY,
    lunar.FAMILY,
    conjunctions.FAMILY,
    solar.FAMILY,
    occupancy.FAMILY,
    raja.FAMILY,
    reversal.FAMILY,
    exchange.FAMILY,
    house_rulers.FAMILY,
    penury.FAMILY,
    nodal.FAMILY,
    nabhasa.FAMILY,
)
