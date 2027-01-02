"""The list of yoga rules the engine runs.

A rule states a formation condition exactly, with its source, or it does not
exist. ``docs/YOGAS.md`` lists every yoga we looked at: what is in, what was
merged into another yoga, and what was left out and why.
"""

from __future__ import annotations

from almamesh.yogas.families import FAMILIES

CLASSICAL_RULES = tuple(rule for family in FAMILIES for rule in family.rules)
