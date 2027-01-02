"""The catalogue: one entry per yoga the engine can print, and a version that moves with it."""

from __future__ import annotations

import hashlib
import json
import re
from datetime import UTC, datetime
from pathlib import Path

from almamesh.calculations import calculate_sidereal_context
from almamesh.constants.astrology import ZodiacSign
from almamesh.schemas.astrology import SiderealContext, YogaData
from almamesh.yogas.catalog import CATALOG, CATALOG_VERSION, catalog_document
from tests.yoga_builders import make_chart
from tests.yoga_witnesses import every_yoga_seen, random_charts, yogas_in

FIXTURE = Path(__file__).parents[2] / "testdata" / "yoga-catalog.json"

# Saved charts are recomputed when their catalogue version is behind. Adding,
# removing or redefining a yoga must therefore move BOTH values below.
PINNED_VERSION = 1
PINNED_KEYS_DIGEST = "01a0497db205c8bf"

# People see these lines, so the book has its full name: "Phaladeepika, chapter 6, verse 32".
CITATION = re.compile(
    r"(Brihat Parashara Hora Shastra|Phaladeepika|Brihat Jataka|Jataka Parijata), "
    r"chapter \d+, (verse \d+|verses \d+-\d+)"
    r"|B\. V\. Raman, Three Hundred Important Combinations, "
    r"(number \d+(, notes)?|numbers \d+-\d+|Appendix I)"
)


def test_every_yoga_in_the_catalogue_can_form() -> None:
    assert set(every_yoga_seen()) == {kind.key for kind in CATALOG}


def test_every_printed_yoga_is_the_catalogue_entry_it_claims_to_be() -> None:
    kinds = {kind.key: kind for kind in CATALOG}
    for key, examples in every_yoga_seen().items():
        kind = kinds[key]
        for yoga in examples:
            assert (yoga.name, yoga.category) == (kind.name, kind.category)
            assert (yoga.nature, yoga.tradition) == (kind.nature, kind.tradition)
            assert yoga.effects == kind.effects


def _every_source() -> set[str]:
    reasons = [
        rule.source
        for examples in every_yoga_seen().values()
        for yoga in examples
        for rule in yoga.formation_rules
    ]
    weakeners = [weakener.source for kind in CATALOG for weakener in kind.weakeners]
    return {source for cited in (*reasons, *weakeners) for source in cited.split("; ")}


def test_every_rule_names_its_book_in_full_and_the_place_in_it() -> None:
    assert sorted(s for s in _every_source() if not CITATION.fullmatch(s)) == []


def test_catalogue_keys_are_unique() -> None:
    keys = [kind.key for kind in CATALOG]
    assert len(keys) == len(set(keys))


def test_names_are_unique_too() -> None:
    names = [kind.name for kind in CATALOG]
    assert len(names) == len(set(names))


def test_a_yoga_never_prints_twice_in_one_chart() -> None:
    for chart in random_charts():
        printed = [(yoga.key, yoga.description) for yoga in yogas_in(chart)]
        assert len(printed) == len(set(printed))


def test_changing_the_catalogue_requires_a_new_version() -> None:
    digest = hashlib.sha256("\n".join(sorted(k.key for k in CATALOG)).encode()).hexdigest()[:16]
    assert (PINNED_VERSION, PINNED_KEYS_DIGEST) == (CATALOG_VERSION, digest), (
        "the list of yogas changed: raise CATALOG_VERSION so saved charts are recomputed, "
        "then update both pinned values here"
    )


def test_the_shared_catalogue_file_matches_the_engine() -> None:
    assert json.loads(FIXTURE.read_text()) == catalog_document(), (
        "run: uv run python -m tests.regen_yoga_catalog"
    )


def test_a_computed_chart_says_which_catalogue_it_used() -> None:
    born = datetime(1991, 3, 4, 5, 6, tzinfo=UTC)
    chart = calculate_sidereal_context(born, 51.5, -0.1, reference_date=born)
    assert chart.yoga_catalog_version == CATALOG_VERSION


def test_a_chart_saved_before_the_catalogue_existed_still_loads_and_reads_as_behind() -> None:
    payload = make_chart(ZodiacSign.ARIES).model_dump(mode="json")
    del payload["yoga_catalog_version"]
    assert SiderealContext.model_validate(payload).yoga_catalog_version < CATALOG_VERSION


def test_a_yoga_saved_before_the_new_fields_still_loads() -> None:
    yoga = yogas_in(make_chart(ZodiacSign.ARIES))[0].model_dump(mode="json")
    for field in ("key", "nature", "tradition"):
        del yoga[field]
    old = YogaData.model_validate(yoga)
    assert (old.key, old.nature, old.tradition) == ("", "mixed", "classical")
