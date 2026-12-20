from __future__ import annotations

import tempfile
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

from scripts.update_sitemap import SITEMAP_NAMESPACE, update_sitemap


class UpdateSitemapTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp_dir = tempfile.TemporaryDirectory()
        self.root = Path(self.temp_dir.name)
        (self.root / "public").mkdir()

    def tearDown(self) -> None:
        self.temp_dir.cleanup()

    def test_sitemap_tracks_root_html_canonical_urls(self) -> None:
        (self.root / "index.html").write_text(
            '<link rel="canonical" href="https://prllx.space/">',
            encoding="utf-8",
        )
        self.assertTrue(update_sitemap(self.root))

        page = self.root / "get-started.html"
        page.write_text(
            '<link rel="canonical" href="https://prllx.space/get-started.html">',
            encoding="utf-8",
        )
        self.assertTrue(update_sitemap(self.root))

        sitemap = ET.parse(self.root / "public" / "sitemap.xml")
        urls = [
            node.text
            for node in sitemap.findall(f".//{{{SITEMAP_NAMESPACE}}}loc")
        ]
        self.assertEqual(
            urls,
            [
                "https://prllx.space/",
                "https://prllx.space/get-started.html",
            ],
        )
        self.assertFalse(update_sitemap(self.root))

    def test_invalid_canonical_url_does_not_write_a_sitemap(self) -> None:
        (self.root / "index.html").write_text(
            '<link rel="canonical" href="https://example.com/">',
            encoding="utf-8",
        )
        with self.assertRaises(ValueError):
            update_sitemap(self.root)
        self.assertFalse((self.root / "public" / "sitemap.xml").exists())


if __name__ == "__main__":
    unittest.main()
