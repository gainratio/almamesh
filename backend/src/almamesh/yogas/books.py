"""The books the rules come from, cited so that a reader can find the page.

Verse numbers follow R. Santhanam's edition of the Brihat Parashara Hora Shastra
(BPHS) and V. Subrahmanya Sastri's edition of the Phaladeepika.
"""

from __future__ import annotations

from functools import partial

_RAMAN = "B. V. Raman, Three Hundred Important Combinations"
RAMAN_APPENDIX = f"{_RAMAN}, Appendix I"


def cite(*places: str) -> str:
    """All the places a rule is written, in one line."""
    return "; ".join(places)


def raman(numbers: str) -> str:
    """Raman numbers his yogas: "24", or "19-23" for a run of them."""
    return f"{_RAMAN}, {_one_or_more('number', numbers)}"


def _verses(book: str, chapter: int, verses: str) -> str:
    return f"{book}, chapter {chapter}, {_one_or_more('verse', verses)}"


def _one_or_more(word: str, place: str) -> str:
    return f"{word}s {place}" if "-" in place else f"{word} {place}"


bphs = partial(_verses, "Brihat Parashara Hora Shastra")
phaladeepika = partial(_verses, "Phaladeepika")
brihat_jataka = partial(_verses, "Brihat Jataka")
jataka_parijata = partial(_verses, "Jataka Parijata")
