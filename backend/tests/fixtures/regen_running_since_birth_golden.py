"""Regenerate running_since_birth_golden_de421.json, one line for each person.

Run: uv run python -m tests.fixtures.regen_running_since_birth_golden
"""

import json

from tests.test_running_since_birth_golden import BIRTHS, GOLDEN_PATH, golden_person


def main() -> None:
    people = (
        f"{json.dumps(iso_birth)}:{json.dumps(golden_person(iso_birth), separators=(',', ':'))}"
        for iso_birth in BIRTHS
    )
    GOLDEN_PATH.write_text("{\n" + ",\n".join(people) + "\n}\n")


if __name__ == "__main__":
    main()
