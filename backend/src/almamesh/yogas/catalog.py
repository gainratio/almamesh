"""Every yoga the engine can print, and the version number of that list."""

from __future__ import annotations

from dataclasses import asdict

from almamesh.yogas.families import FAMILIES
from almamesh.yogas.primitives import YogaKind

CATALOG = tuple(kind for family in FAMILIES for kind in family.kinds)

# Raise by one whenever a yoga is added, removed or redefined. A saved chart whose
# version is lower is recomputed from its birth details the next time it is opened.
CATALOG_VERSION = 1


def _entry(kind: YogaKind) -> dict[str, object]:
    weakeners = [{"rule": w.rule, "effect": w.effect, "source": w.source} for w in kind.weakeners]
    return {**asdict(kind), "weakeners": weakeners}


def catalog_document() -> dict[str, object]:
    """The catalogue as plain data, for ``testdata/yoga-catalog.json`` and the web tests."""
    return {"version": CATALOG_VERSION, "yogas": [_entry(kind) for kind in CATALOG]}
