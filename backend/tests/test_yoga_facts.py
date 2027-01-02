"""Why a yoga is in the chart: facts as data, and the plain English made from them."""

from __future__ import annotations

import re
from typing import get_args

import pytest

from almamesh.constants.astrology import PlanetName
from almamesh.schemas.astrology import YogaData, YogaFact, YogaFactKind
from almamesh.yogas.facts import ENGLISH, rules, say
from tests.regen_yoga_catalog import REASONS, reasons_document
from tests.yoga_witnesses import every_yoga_seen

SUN, MOON, MARS = PlanetName.SUN, PlanetName.MOON, PlanetName.MARS
MERCURY, VENUS, SATURN = PlanetName.MERCURY, PlanetName.VENUS, PlanetName.SATURN

# In characters. A longer sentence full of planets and houses has to be read twice.
LONGEST_REASON = 300

# Words a reader would have to look up. They stay in the code and the docs.
JARGON = re.compile(
    r"kendra|trikona|dusthana|lagna|graha\b|grahas|dispositor|sambandha|conjunct|lord\b|lords|"
    r"malefic|benefic|drishti|_",
    re.IGNORECASE,
)


def _every_yoga() -> list[YogaData]:
    return [yoga for examples in every_yoga_seen().values() for yoga in examples]


def _every_fact() -> list[YogaFact]:
    yogas = _every_yoga()
    reasons = [fact for yoga in yogas for rule in yoga.formation_rules for fact in rule.facts]
    return reasons + [fact for yoga in yogas for c in yoga.cancellations for fact in c.facts]


def _sentences() -> set[str]:
    """Every reason for a yoga, and everything that weakens one."""
    yogas = _every_yoga()
    return {y.description for y in yogas} | {c.description for y in yogas for c in y.cancellations}


def test_facts_join_into_one_plain_sentence() -> None:
    facts = [
        rules(VENUS, [10]),
        rules(MERCURY, [5]),
        YogaFact(kind="share_house", planets=[VENUS, MERCURY], houses=[9]),
    ]
    assert say(facts) == (
        "Venus rules the 10th house, Mercury rules the 5th house, "
        "and Venus and Mercury are together in the 9th house."
    )


def test_two_facts_are_kept_apart_by_a_comma() -> None:
    before = YogaFact(kind="is_right_before", planets=[MARS], other=SUN)
    after = YogaFact(kind="are_right_after", planets=[MERCURY, SATURN], other=SUN)
    assert say([before, after]) == (
        "Mars is in the sign right before the Sun, "
        "and Mercury and Saturn are in the sign right after the Sun."
    )


def test_the_sun_and_the_moon_get_their_article_and_a_sentence_starts_with_a_capital() -> None:
    fact = YogaFact(kind="share_house", planets=[SUN, MOON, MARS], houses=[3])
    assert say([fact]) == "The Sun, the Moon, and Mars are together in the 3rd house."


def test_a_planet_in_the_same_sign_is_not_called_an_angle_away() -> None:
    assert [s for s in _sentences() if "the 1st sign from" in s] == []


def test_every_kind_of_fact_has_english_words_and_a_yoga_that_uses_it() -> None:
    assert set(ENGLISH) == set(get_args(YogaFactKind))
    assert {fact.kind for fact in _every_fact()} == set(ENGLISH)


def test_the_examples_the_web_app_checks_itself_against_come_from_this_engine() -> None:
    assert REASONS.read_text() == reasons_document(), (
        "run: uv run python -m tests.regen_yoga_catalog"
    )


def test_those_examples_use_every_kind_of_fact() -> None:
    written = REASONS.read_text()
    assert [kind for kind in ENGLISH if f'"kind":"{kind}"' not in written] == []


def test_every_reason_is_made_of_facts() -> None:
    for yoga in _every_yoga():
        for rule in yoga.formation_rules:
            assert rule.facts, (yoga.key, rule.rule)
            assert rule.description == say(rule.facts)


def test_no_reason_says_the_same_thing_twice_or_runs_on() -> None:
    for yoga in _every_yoga():
        for rule in yoga.formation_rules:
            said = [fact.model_dump_json() for fact in rule.facts]
            assert len(said) == len(set(said)), rule.description
            assert len(rule.description) <= LONGEST_REASON, rule.description


def test_a_yoga_is_described_by_its_reasons() -> None:
    for yoga in _every_yoga():
        assert yoga.description == " ".join(rule.description for rule in yoga.formation_rules)


def test_no_reason_uses_a_word_the_reader_would_have_to_look_up() -> None:
    assert [text for text in _sentences() if JARGON.search(text)] == []


@pytest.mark.parametrize("field", ["name", "display_name"])
def test_a_title_is_a_name_without_technical_detail(field: str) -> None:
    assert [y.name for y in _every_yoga() if "(" in getattr(y, field)] == []
