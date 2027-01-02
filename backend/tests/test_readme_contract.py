"""The README stays short, in one order and true, and every link on the front pages works.

These are plain string and regex checks without a Markdown parser. They stop the
README from growing back into a manual. They do not judge prose. Paths start at
the repository root, so the tests run from any folder.
"""

from __future__ import annotations

import json
import posixpath
import re
import runpy
import tomllib
import unicodedata
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parents[2]
PUBLIC_DOC_PATHS = runpy.run_path(str(REPO_ROOT / "scripts/public_docs_manifest.py"))[
    "public_doc_paths"
]

README = "README.md"
DOCS_INDEX = "docs/README.md"
# The pages a new reader opens first.
FRONT_PAGES = (
    README,
    DOCS_INDEX,
    "docs/ARCHITECTURE.md",
    "docs/GETTING_STARTED.md",
    "docs/QUICKSTART.md",
    "SECURITY.md",
)

# The same words everywhere a stranger meets the project.
SENTENCE = (
    "A free web app that makes your Vedic birth chart (kundli), "
    "the kind used in Indian astrology. No sign-up."
)
FIRST_SECTION = "Try it"
LAST_SECTIONS = ["When to use it", "What it does not do", "Learn more"]
MOST_SECTIONS_BETWEEN = 2
MOST_BADGES = 3
# Enough to decide whether to try it. Everything else belongs in docs/.
MOST_WORDS = 600

# Documents outside docs/ that the docs index must list too.
ROOT_DOCS = (
    "CHANGELOG.md",
    "CONTRIBUTING.md",
    "SECURITY.md",
    "CODE_OF_CONDUCT.md",
    "THIRD_PARTY_NOTICES.md",
    "frontend/README.md",
    "backend/docs/predictive-engine-plan.md",
)

CODE_BLOCK = re.compile(r"^```.*?^```", re.MULTILINE | re.DOTALL)
IMAGE = re.compile(r"!\[[^\]]*\]\([^)]*\)")
LINK = re.compile(r"!?\[([^\]]*)\]\(([^)\s]+)\)")
HEADING = re.compile(r"^#{1,6} (.+)$", re.MULTILINE)
SECTION = re.compile(r"^## (.+)$", re.MULTILINE)
ANOTHER_SITE = re.compile(r"^[a-z]+:")


def _text(page: str) -> str:
    """A page without its code blocks, so example commands never count as prose or links."""
    return CODE_BLOCK.sub("", (REPO_ROOT / page).read_text(encoding="utf-8"))


def _links(page: str) -> list[str]:
    """Every link to this repository, as written."""
    targets = [target for _, target in LINK.findall(_text(page))]
    return [target for target in targets if not ANOTHER_SITE.match(target)]


def _resolve(page: str, target: str) -> tuple[str, str]:
    """The file a link opens, from the repository root, and the heading it jumps to."""
    path, _, anchor = target.partition("#")
    folder = posixpath.dirname(page)
    return (posixpath.normpath(posixpath.join(folder, path)) if path else page), anchor


def _anchor(heading: str) -> str:
    """GitHub's anchor for a heading: lowercase, no punctuation, hyphens for spaces."""
    kept = (ch for ch in heading.strip().lower() if ch in " -_" or _is_letter_or_number(ch))
    return "".join(kept).replace(" ", "-")


def _is_letter_or_number(ch: str) -> bool:
    return unicodedata.category(ch)[0] in {"L", "N"}


def _anchors(page: str) -> set[str]:
    return {_anchor(heading) for heading in HEADING.findall(_text(page))}


def _broken(page: str, target: str) -> bool:
    path, anchor = _resolve(page, target)
    if not (REPO_ROOT / path).exists():
        return True
    return bool(anchor) and anchor not in _anchors(path)


def _documents() -> set[str]:
    """Every public document of the repository except the index itself."""
    # Git (or the manifest CI exports) says which docs are public. A walk of the
    # folder could pick up private notes.
    docs = {path for path in PUBLIC_DOC_PATHS(REPO_ROOT) if path != DOCS_INDEX}
    top_level = {path for path in docs if path.count("/") == 1 and path.endswith(".md")}
    return top_level | set(ROOT_DOCS)


def _doc_folders() -> set[str]:
    parts = [path.split("/") for path in PUBLIC_DOC_PATHS(REPO_ROOT)]
    return {f"docs/{names[1]}" for names in parts if len(names) > 2 and names[1] != "assets"}


def test_first_line_says_what_almamesh_is_in_the_same_words_as_the_packages() -> None:
    title, _, first_line = _text(README).splitlines()[:3]
    assert title == "# AlmaMesh"
    backend = tomllib.loads((REPO_ROOT / "backend/pyproject.toml").read_text(encoding="utf-8"))
    frontend = json.loads((REPO_ROOT / "frontend/package.json").read_text(encoding="utf-8"))
    descriptions = [first_line, backend["project"]["description"], frontend["description"]]
    assert descriptions == [SENTENCE] * 3


def test_sections_come_in_the_agreed_order() -> None:
    sections = SECTION.findall(_text(README))
    assert sections[0] == FIRST_SECTION
    assert sections[-len(LAST_SECTIONS) :] == LAST_SECTIONS
    between = sections[1 : -len(LAST_SECTIONS)]
    assert len(between) <= MOST_SECTIONS_BETWEEN, between


def test_readme_is_short_enough_to_read() -> None:
    prose = LINK.sub(r"\1", IMAGE.sub("", _text(README)))
    words = [token for token in prose.split() if any(map(_is_letter_or_number, token))]
    assert len(words) <= MOST_WORDS, f"{len(words)} words; move the rest into docs/"


def test_readme_has_at_most_three_badges() -> None:
    assert _text(README).count("[![") <= MOST_BADGES


def test_readme_says_beta_until_version_1() -> None:
    changelog = (REPO_ROOT / "CHANGELOG.md").read_text(encoding="utf-8")
    released = re.search(r"^## \[(\d+)\.\d+\.\d+\]", changelog, re.MULTILINE)
    assert released is not None
    assert ("beta" in _text(README)) == (released.group(1) == "0")


def test_learn_more_leads_to_the_docs_the_code_security_and_the_license() -> None:
    learn_more = _text(README).split("## Learn more", 1)[1]
    targets = {target.partition("#")[0] for _, target in LINK.findall(learn_more)}
    assert targets >= {
        "docs/ARCHITECTURE.md",
        DOCS_INDEX,
        "docs/GETTING_STARTED.md",
        "SECURITY.md",
        "LICENSE",
    }


@pytest.mark.parametrize("page", FRONT_PAGES)
def test_every_link_on_a_front_page_works(page: str) -> None:
    assert [target for target in _links(page) if _broken(page, target)] == []


def test_docs_index_lists_every_public_document() -> None:
    linked = {_resolve(DOCS_INDEX, target)[0] for target in _links(DOCS_INDEX)}
    missing = sorted(_documents() - linked)
    missing += sorted(f for f in _doc_folders() if not any(p.startswith(f) for p in linked))
    assert missing == [], missing


def test_docs_index_links_the_interactive_map_and_its_data() -> None:
    linked = {_resolve(DOCS_INDEX, target)[0] for target in _links(DOCS_INDEX)}
    assert {
        "docs/architecture/index.html",
        "docs/architecture/runtime.architecture.json",
    } <= linked
