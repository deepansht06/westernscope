"""Keep one listing per course when the two sources spell its code differently.

The registrar export says "COMPSCI 1027A" where the calendar says
"COMPSCI 1027A/B". Both mean the same course, so an import must update the row
that is already there instead of adding a second one.
"""

from __future__ import annotations

import re

import requests

_COMBINED_RE = re.compile(r"(\d[A-Z])/[A-Z]$")


def base_code(code: str) -> str:
    """'COMPSCI 1027A/B' -> 'COMPSCI 1027A'; other codes are unchanged."""
    return _COMBINED_RE.sub(r"\1", code)


def fetch_existing_codes(url: str, key: str) -> list[str]:
    """Every course code in the database (PostgREST caps a page at 1000)."""
    codes: list[str] = []
    while True:
        resp = requests.get(
            f"{url}/rest/v1/courses",
            params={"select": "code", "order": "code", "limit": 1000, "offset": len(codes)},
            headers={"apikey": key, "Authorization": f"Bearer {key}"},
            timeout=60,
        )
        resp.raise_for_status()
        page = resp.json()
        if not page:
            return codes
        codes.extend(row["code"] for row in page)


def use_existing_codes(rows: list[dict], existing: list[str]) -> list[dict]:
    """Rename each row to the code its course is already stored under."""
    stored = {base_code(c): c for c in existing}
    return [{**r, "code": stored.get(base_code(r["code"]), r["code"])} for r in rows]
