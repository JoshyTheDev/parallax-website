"""Asteroid 764647 is an unconfirmed candidate, and the source says so in one place."""
from __future__ import annotations

import re
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
SOURCE = REPO / "src"
CONTENT = SOURCE / "config" / "candidate.ts"

WORDING = {
    "number": "764647",
    "name": "asteroid 764647",
    "status": "Unconfirmed candidate. Not yet reviewed by the Minor Planet Center.",
    "label": "Unconfirmed",
    "description": "an unconfirmed candidate",
    "matchStatus": "match is unconfirmed",
}

# Each place that states the status, and the shared wording it has to use.
USES = {
    "features/home/components/homepage-narrative.tsx": ("name", "status", "matchStatus"),
    "features/home/components/field-plot.tsx": ("number", "name", "label", "description"),
    "app/routes/data.tsx": ("name", "matchStatus"),
    "features/installation/components/guide.tsx": ("name", "description"),
}


class CandidateStatusTests(unittest.TestCase):
    def test_wording_is_unchanged(self) -> None:
        found = dict(re.findall(r'^\s*(\w+):\s*"([^"]*)"', CONTENT.read_text(encoding="utf-8"), re.M))
        self.assertEqual(found, WORDING)

    def test_each_place_uses_the_shared_wording(self) -> None:
        for path, keys in USES.items():
            text = (SOURCE / path).read_text(encoding="utf-8")
            for key in keys:
                with self.subTest(path=path, key=key):
                    self.assertRegex(text, rf"\bCANDIDATE\.{key}\b")

    def test_no_other_file_writes_the_name_or_status_by_hand(self) -> None:
        by_hand = re.compile(
            r"asteroid\s+764647|match\s+is\s+unconfirmed|reviewed\s+by\s+the\s+Minor\s+Planet", re.I
        )
        for path in sorted(SOURCE.rglob("*.ts*")):
            if path != CONTENT:
                with self.subTest(path=str(path.relative_to(REPO))):
                    self.assertNotRegex(path.read_text(encoding="utf-8"), by_hand)

    def test_readme_agrees(self) -> None:
        text = (REPO / "README.md").read_text(encoding="utf-8")
        mentions = re.findall(r"asteroid 764647.{0,30}", text)
        self.assertTrue(mentions)
        for mention in mentions:
            self.assertTrue(mention.startswith(f"{WORDING['name']}, {WORDING['description']}"), mention)


if __name__ == "__main__":
    unittest.main()
