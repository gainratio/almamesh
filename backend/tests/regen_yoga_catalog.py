"""Rewrite ``testdata/yoga-catalog.json`` from the engine.

uv run python -m tests.regen_yoga_catalog
"""

from __future__ import annotations

import json
from pathlib import Path

from almamesh.yogas.catalog import catalog_document

TARGET = Path(__file__).parents[2] / "testdata" / "yoga-catalog.json"

if __name__ == "__main__":
    TARGET.write_text(json.dumps(catalog_document(), indent=2, ensure_ascii=False) + "\n")
