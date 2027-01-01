"""The frequency table: repeatable, and it names every yoga, even one that never formed."""

from __future__ import annotations

from almamesh.yogas.catalog import CATALOG
from tests.yoga_frequency import MAX_LATITUDE, count_yogas, made_up_births, table

FEW = 12


def test_the_same_births_are_drawn_every_time() -> None:
    assert list(made_up_births(FEW)) == list(made_up_births(FEW))


def test_births_cover_both_hemispheres_and_many_years() -> None:
    births = list(made_up_births(400))
    latitudes = [birth.latitude for birth in births]
    assert min(latitudes) < -0.9 * MAX_LATITUDE and max(latitudes) > 0.9 * MAX_LATITUDE
    assert len({birth.moment.year for birth in births}) > 80


def test_a_yoga_is_counted_once_for_each_chart_it_forms_in() -> None:
    counts = count_yogas(FEW)
    assert counts
    assert max(counts.values()) <= FEW


def test_the_table_has_a_row_for_every_yoga_in_the_catalogue() -> None:
    rows = table(count_yogas(FEW), FEW).splitlines()
    for kind in CATALOG:
        assert sum(f"| {kind.key} |" in row for row in rows) == 1, kind.key


def test_a_yoga_that_never_formed_is_marked() -> None:
    never = table({}, FEW)
    assert never.count("never") == len(CATALOG)
