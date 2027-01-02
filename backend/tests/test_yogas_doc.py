"""``docs/YOGAS.md`` says exactly what the engine does, and counts honestly."""

from __future__ import annotations

import re
from collections import Counter
from collections.abc import Iterator
from pathlib import Path
from typing import NamedTuple

import pytest

from almamesh.yogas.catalog import CATALOG
from tests.yoga_witnesses import every_yoga_seen

ROOT = Path(__file__).parents[2]
DOC = ROOT / "docs" / "YOGAS.md"
CHANGELOG = ROOT / "CHANGELOG.md"

COUNTED = ("yes", "part of", "left out", "not yet")
# A verse that only introduces yogas, describes their effects or says how to judge them.
NOT_A_YOGA = "no yoga"

# The heading each book's table sits under, and how many entries or verses it must cover.
RAMAN = "B. V. Raman, Three Hundred Important Combinations"
PARASHARA = "Brihat Parashara Hora Shastra"
CHAPTERS = {
    f"{PARASHARA}, chapter 35: the shape yogas": 50,
    f"{PARASHARA}, chapter 36: many other yogas": 39,
    f"{PARASHARA}, chapter 37: yogas of the Moon": 13,
    f"{PARASHARA}, chapter 38: yogas of the Sun": 4,
    f"{PARASHARA}, chapter 39: Raja yogas": 48,
    f"{PARASHARA}, chapter 40: royal association": 15,
    f"{PARASHARA}, chapter 41: wealth": 34,
    f"{PARASHARA}, chapter 42: penury": 18,
    "Phaladeepika, chapter 6": 70,
}


class Entry(NamedTuple):
    numbers: range
    name: str
    status: str
    ids: tuple[str, ...]
    note: str


def _tables(heading: str) -> Iterator[list[str]]:
    """The cells of every table row under ``### heading``, header rows left out."""
    pattern = rf"^### {re.escape(heading)}\n(.*?)(?=^##|\Z)"
    section = re.search(pattern, DOC.read_text(), re.M | re.S)
    assert section, f"docs/YOGAS.md has no section called {heading!r}"
    rows = [line for line in section.group(1).splitlines() if line.startswith("|")]
    for row in rows[2:]:
        yield [cell.strip() for cell in row.strip("|").split("|")]


def _ids(cell: str) -> tuple[str, ...]:
    return tuple(re.findall(r"`([a-z_]+)`", cell))


def _entries(heading: str) -> list[Entry]:
    out = []
    for number, name, status, ids, note in _tables(heading):
        first, _, last = number.partition("-")
        out.append(Entry(range(int(first), int(last or first) + 1), name, status, _ids(ids), note))
    return out


def _book_entries(book: str) -> list[Entry]:
    headings = [RAMAN] if book == RAMAN else [h for h in CHAPTERS if h.startswith(book)]
    return [entry for heading in headings for entry in _entries(heading)]


ALL_HEADINGS = (RAMAN, *CHAPTERS)


def test_every_one_of_the_three_hundred_is_answered_once() -> None:
    numbers = [n for entry in _entries(RAMAN) for n in entry.numbers]
    assert numbers == list(range(1, 301))


@pytest.mark.parametrize(("heading", "verses"), CHAPTERS.items())
def test_no_verse_of_a_chapter_is_skipped(heading: str, verses: int) -> None:
    covered = {n for entry in _entries(heading) for n in entry.numbers}
    assert covered == set(range(1, verses + 1))


@pytest.mark.parametrize("heading", ALL_HEADINGS)
def test_every_entry_says_what_became_of_it(heading: str) -> None:
    keys = {kind.key for kind in CATALOG}
    for entry in _entries(heading):
        assert entry.status in (*COUNTED, NOT_A_YOGA), entry
        in_the_engine = entry.status in ("yes", "part of")
        assert bool(entry.ids) == in_the_engine, entry
        assert set(entry.ids) <= keys, entry
        if entry.status == "left out":
            assert entry.note, entry


def _section(title: str) -> str:
    return DOC.read_text().split(f"\n## {title}\n")[1].split("\n## ")[0]


def _yoga_rows() -> dict[str, list[str]]:
    rows: dict[str, list[str]] = {}
    for line in _section("The yogas").splitlines():
        cells = [cell.strip() for cell in line.strip("|").split("|")]
        if line.startswith("|") and (key := _ids(cells[1])):
            assert key[0] not in rows, f"{key[0]} is listed twice"
            rows[key[0]] = cells
    return rows


def test_the_yoga_list_is_the_engine_catalogue() -> None:
    assert set(_yoga_rows()) == {kind.key for kind in CATALOG}


def test_each_listed_yoga_has_the_engine_name_nature_and_meaning() -> None:
    rows = _yoga_rows()
    for kind in CATALOG:
        name, _, nature, meaning, *_ = rows[kind.key]
        assert name.startswith(kind.name), kind.key
        assert (nature, meaning) == (kind.nature, kind.effects), kind.key


def test_each_listed_yoga_gives_every_source_the_engine_prints() -> None:
    rows = _yoga_rows()
    for key, examples in every_yoga_seen().items():
        printed = {rule.source for yoga in examples for rule in yoga.formation_rules}
        for source in printed:
            assert source in rows[key][-1], f"{key}: {source}"


WEAKENED = "What cancels or softens a challenging yoga"


def test_the_page_lists_everything_that_weakens_a_yoga_with_its_source() -> None:
    rows = [line for line in _section(WEAKENED).splitlines() if line.startswith("|")][2:]
    listed = [[cell.strip() for cell in row.strip("|").split("|")] for row in rows]
    assert [(yoga, effect, source) for yoga, _what, effect, source in listed] == [
        (kind.name, weakener.effect, weakener.source)
        for kind in CATALOG
        for weakener in kind.weakeners
    ]


def test_the_page_names_every_challenging_yoga_the_books_give_no_way_out_of() -> None:
    no_rule = [k.name for k in CATALOG if k.nature == "challenging" and not k.weakeners]
    prose = " ".join(_section(WEAKENED).split())
    assert [name for name in no_rule if name.removesuffix(" Yoga") not in prose] == []


def _count(book: str) -> list[int]:
    """Entries of each status. Raman numbers his; in the chapters each row is one entry."""
    counts: Counter[str] = Counter()
    for entry in _book_entries(book):
        counts[entry.status] += len(entry.numbers) if book == RAMAN else 1
    return [counts[status] for status in COUNTED]


def test_the_coverage_counts_are_the_real_counts() -> None:
    books = (RAMAN, PARASHARA, "Phaladeepika")
    for book, (name, total, *by_status) in zip(books, _tables("Coverage"), strict=True):
        assert name.startswith(book)
        assert [int(n) for n in by_status] == _count(book), name
        assert int(total) == sum(_count(book)), name


def test_the_page_and_the_changelog_state_the_real_number_of_yogas() -> None:
    stated = re.search(r"looks for \*\*(\d+) yogas\*\*", DOC.read_text())
    assert stated and int(stated.group(1)) == len(CATALOG)
    newest = re.search(r"(\d+) yogas", CHANGELOG.read_text())
    assert newest and int(newest.group(1)) == len(CATALOG)


def test_the_page_states_how_many_of_each_nature() -> None:
    natures = Counter(kind.nature for kind in CATALOG)
    for nature in ("supportive", "mixed", "challenging"):
        assert f"{natures[nature]} {nature}" in DOC.read_text(), nature
