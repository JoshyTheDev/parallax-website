"""Static checks for the production build (dist/).

Run after `npm run build`: python tests/site/check_build.py [dist]
Checks that every page the sitemap lists exists, that canonical URLs match the sitemap, that every asset the HTML
references under the GitHub Pages base path exists, and that robots.txt points to the sitemap.
In-page anchors and links rendered by React are checked by smoke_site.py, which uses a browser.
Standard library only. Exit status 0 when every check passes, 1 otherwise.
"""
from __future__ import annotations

import os
import re
import sys
import urllib.parse
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path

from site_test_constants import PRODUCTION_BASE_URL

REPO = Path(__file__).resolve().parents[2]
DIST = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else REPO / "dist"
BASE_PATH = os.environ.get("SITE_BASE", "/")
BASE_URL = PRODUCTION_BASE_URL
# Old addresses that only redirect, and the page each one leads to.
REDIRECTS = {"get-started.html": "install.html"}
SKIP_SCHEMES = ("http://", "https://", "mailto:", "tel:", "data:", "javascript:", "#")


class Page(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.refs: list[str] = []
        self.canonical: str | None = None
        self.title_count = 0
        self.meta: dict[str, str] = {}
        self.in_title = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        target = a.get("href") or a.get("src")
        if tag in ("a", "link", "script", "img", "source") and target:
            self.refs.append(target)
        if tag == "link" and a.get("rel") == "canonical":
            self.canonical = a.get("href")
        if tag == "meta":
            key = a.get("name") or a.get("property")
            if key:
                self.meta[key] = a.get("content", "")
        if tag == "title":
            self.title_count += 1

    def handle_data(self, data):
        if data.strip():
            self.in_title = True


def local_path(ref: str) -> Path | None:
    """Map a URL inside the site to a file in dist/, or None for external references."""
    if ref.startswith(SKIP_SCHEMES):
        return None
    clean = urllib.parse.unquote(ref.split("#", 1)[0].split("?", 1)[0])
    if clean.startswith(BASE_PATH):
        return DIST / clean[len(BASE_PATH):]
    return None


def check_redirect(name: str, target: str) -> list[str]:
    if not (DIST / name).is_file():
        return [f"{name}: redirect page is missing from the build output"]
    html = (DIST / name).read_text(encoding="utf-8")
    page = Page()
    page.feed(html)
    problems = []
    if not re.search(rf'<meta http-equiv="refresh" content="0; url={re.escape(target)}"', html):
        problems.append(f"{name}: no meta refresh to {target}")
    if f'<a href="{target}">' not in html:
        problems.append(f"{name}: no link to {target}")
    if page.canonical != BASE_URL + target:
        problems.append(f"{name}: canonical is {page.canonical!r}, expected {BASE_URL + target!r}")
    if "noindex" not in page.meta.get("robots", ""):
        problems.append(f"{name}: is not marked noindex")
    if not (DIST / target).is_file():
        problems.append(f"{name}: redirects to a missing page, {target}")
    return problems


def main() -> int:
    problems: list[str] = []
    pages = {p.name: p for p in DIST.glob("*.html")}
    if not pages:
        print(f"FAIL no HTML pages in {DIST}; run npm run build first")
        return 1

    sitemap = (DIST / "sitemap.xml").read_text(encoding="utf-8")
    try:
        ET.fromstring(sitemap)
    except ET.ParseError as error:
        problems.append(f"sitemap.xml is invalid XML: {error}")
    listed = set(re.findall(r"<loc>([^<]+)</loc>", sitemap))
    if "404.html" not in pages:
        problems.append("custom 404.html is missing from the build output")
    for name, target in REDIRECTS.items():
        problems += check_redirect(name, target)
    for name, path in pages.items():
        if name == "404.html" or name in REDIRECTS:
            continue
        page = Page()
        page.feed(path.read_text(encoding="utf-8"))
        url = BASE_URL + ("" if name == "index.html" else name)
        if page.canonical != url:
            problems.append(f"{name}: canonical is {page.canonical!r}, expected {url!r}")
        if url not in listed:
            problems.append(f"{name}: missing from sitemap.xml")
        for key in ("description", "og:title", "og:description", "og:image", "twitter:card", "twitter:image"):
            if not page.meta.get(key):
                problems.append(f"{name}: missing metadata {key}")
        for ref in page.refs:
            if ref.startswith("/") and not ref.startswith(BASE_PATH):
                problems.append(f"{name}: reference outside base path: {ref}")
            dest = local_path(ref)
            if dest is not None and not dest.exists():
                problems.append(f"{name}: missing file for {ref}")
    for url in listed:
        if url.startswith(BASE_URL):
            rel = url[len(BASE_URL):] or "index.html"
            if not (DIST / rel).exists():
                problems.append(f"sitemap lists missing page {url}")

    robots = (DIST / "robots.txt").read_text(encoding="utf-8")
    if f"Sitemap: {BASE_URL}sitemap.xml" not in robots:
        problems.append("robots.txt does not reference the sitemap")
    if not (DIST / ".nojekyll").exists():
        problems.append(".nojekyll is missing from the build output")
    if not (DIST / "OFL.txt").is_file():
        problems.append("OFL.txt is missing from the build output")

    for line in problems:
        print("FAIL", line)
    print(f"checked {len(pages)} pages, {len(listed)} sitemap URLs: {len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
