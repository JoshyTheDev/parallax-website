#!/usr/bin/env python3
"""Fail if the install guide names a system that Parallax has not been verified on."""
from __future__ import annotations

import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
GUIDE = REPO / "src" / "features" / "installation"
UNVERIFIED = re.compile(r"\b(?:Windows|macOS|PowerShell)\b", re.I)
# Comments may mention these systems. A line comment has to start its line, so
# that the "//" in a web address is never mistaken for one.
COMMENTS = re.compile(r"<!--.*?-->|/\*.*?\*/|^[ \t]*//[^\n]*", re.S | re.M)


def claims(text: str) -> list[tuple[int, str]]:
    # Keep the line breaks, so that the reported line numbers stay right.
    text = COMMENTS.sub(lambda comment: "\n" * comment[0].count("\n"), text)
    return [(text.count("\n", 0, m.start()) + 1, m[0]) for m in UNVERIFIED.finditer(text)]


def main() -> int:
    files = [REPO / "get-started.html", REPO / "src" / "app" / "routes" / "installation.tsx"]
    files += sorted(path for path in GUIDE.rglob("*") if path.is_file())
    found = [
        f"{path.relative_to(REPO)}:{line}: {word}"
        for path in files
        for line, word in claims(path.read_text(encoding="utf-8"))
    ]
    if found:
        print("FAIL the install guide names an unverified system:", *found, sep="\n  ", file=sys.stderr)
        return 1
    print(f"Install guide names no unverified system ({len(files)} files)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
