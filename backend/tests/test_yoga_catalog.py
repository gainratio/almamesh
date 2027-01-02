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

# A book and a place in it: "BPHS 35.8", "Phaladeepika 6.1-4", "300IC 24", "BPHS ch. 34".
CITATION = re.compile(r"(BPHS|Phaladeepika|300IC|Brihat Jataka|Jataka Parijata) (ch\. )?\d+")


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


def test_everything_that_weakens_a_yoga_is_cited_too() -> None:
    sources = {weakener.source for kind in CATALOG for weakener in kind.weakeners}
    assert {s for s in sources if not CITATION.match(s)} == {"300IC Appendix I"}


def test_every_classical_yoga_says_where_in_which_book_its_rule_is() -> None:
    uncited = {
        rule.source
        for examples in every_yoga_seen().values()
        for yoga in examples
        if yoga.tradition == "classical"
        for rule in yoga.formation_rules
        if not CITATION.match(rule.source)
    }
    assert uncited == set()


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
