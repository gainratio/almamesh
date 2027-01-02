"""Golden for three made-up people whose planet period began on the day they were born.

For them the engine writes the birth date into the chart, as that period's start. The frontend
test birthDateStaysHere.test.tsx sends every AI request of the app with these dashas and this
period reading, and looks for it.

Regenerate (only on an intentional engine change):
    uv run python -m tests.fixtures.regen_running_since_birth_golden
"""

from __future__ import annotations

import json
from datetime import date, datetime, timedelta
from pathlib import Path

from almamesh.predictive import compute_predictive_contexts
from almamesh.snapshot import compute_stamped_chart
from tests.test_chart_golden import FIXED_REFERENCE_DATE, _canonicalize

GOLDEN_PATH = Path(__file__).parent / "fixtures" / "running_since_birth_golden_de421.json"

TOKYO = (35.6895, 139.6917)
TOKYO_OFFSET = timedelta(hours=9)
# The reading covers the week that starts at the reference date: the chat's "this week".
READING_END = date(2025, 1, 7)

BIRTHS = (
    "2019-11-09T17:45:00+00:00",  # five years old; Mercury runs from birth to 2031
    "2016-01-06T01:56:00+00:00",  # Jupiter ended on the day of birth; Saturn runs to 2035
    "2024-12-12T09:10:00+00:00",  # three weeks old; the periods inside Venus began at birth too
)


def golden_person(iso_birth: str) -> object:
    """The parts of one person's chart that hold the birth date."""
    birth = datetime.fromisoformat(iso_birth)
    chart = compute_stamped_chart(birth, *TOKYO, reference_date=FIXED_REFERENCE_DATE)
    contexts = compute_predictive_contexts(
        birth, *TOKYO, FIXED_REFERENCE_DATE, civil_offset=TOKYO_OFFSET, reading_end=READING_END
    )
    parts = {"dashas": chart.dashas, "period_reading": contexts.period_reading}
    return _canonicalize({name: part.model_dump(mode="json") for name, part in parts.items()})


def test_running_since_birth_matches_golden() -> None:
    golden = json.loads(GOLDEN_PATH.read_text())
    assert {iso_birth: golden_person(iso_birth) for iso_birth in BIRTHS} == golden
