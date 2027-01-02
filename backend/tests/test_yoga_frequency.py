"""The frequency table: repeatable, and it names every yoga, even one that never formed."""

from __future__ import annotations

from collections import Counter

from almamesh.yogas.catalog import CATALOG
from tests.yoga_frequency import MAX_LATITUDE, Tally, count_yogas, made_up_births, table

FEW = 12


def test_the_same_births_are_drawn_every_time() -> None:
    assert list(made_up_births(FEW)) == list(made_up_births(FEW))


def test_births_cover_both_hemispheres_and_many_years() -> None:
    births = list(made_up_births(400))
    latitudes = [birth.latitude for birth in births]
    assert min(latitudes) < -0.9 * MAX_LATITUDE and max(latitudes) > 0.9 * MAX_LATITUDE
    assert len({birth.moment.year for birth in births}) > 80


def test_a_yoga_is_counted_once_for_each_chart_it_forms_in() -> None:
    formed = count_yogas(FEW).formed
    assert formed
    assert max(formed.values()) <= FEW


def test_a_cancelled_yoga_forms_but_does_not_stand() -> None:
    formed, standing = count_yogas(FEW)
    assert 0 < formed["kemadruma"] - standing["kemadruma"]
    assert all(standing[key] <= charts for key, charts in formed.items())


def test_the_table_says_how_many_are_left_after_the_cancelled_ones() -> None:
    tally = Tally(Counter(kemadruma=6, raja=9), Counter(kemadruma=3, raja=9))
    rows = table(tally, FEW).splitlines()
    assert "| Raja Yoga | raja | supportive | 9 | 75.0% | |" in rows
    assert "| Kemadruma Yoga | kemadruma | challenging | 6 | 50.0% | 25.0% |" in rows


def test_the_table_has_a_row_for_every_yoga_in_the_catalogue() -> None:
    rows = table(count_yogas(FEW), FEW).splitlines()
    for kind in CATALOG:
        assert sum(f"| {kind.key} |" in row for row in rows) == 1, kind.key


def test_a_yoga_that_never_formed_is_marked() -> None:
    never = table(Tally(Counter(), Counter()), FEW)
    assert never.count("never") == len(CATALOG)
