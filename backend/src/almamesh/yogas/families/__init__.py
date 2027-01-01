"""Yoga rules, one module per family. Adding a family means adding it to ``FAMILIES``."""

from almamesh.yogas.families import (
    conjunctions,
    exchange,
    lunar,
    mahapurusha,
    nabhasa,
    nodal,
    occupancy,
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
    nodal.FAMILY,
    nabhasa.FAMILY,
)
