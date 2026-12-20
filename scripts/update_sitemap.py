#!/usr/bin/env python3
"""Generate public/sitemap.xml from canonical URLs in root HTML entries."""
from __future__ import annotations

import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse
from xml.sax.saxutils import escape

REPO = Path(__file__).resolve().parents[1]
SITEMAP_NAMESPACE = "http://www.sitemaps.org/schemas/sitemap/0.9"
SITE_HOST = "prllx.space"


class CanonicalParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.canonical: str | None = None

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attributes = dict(attrs)
        relations = (attributes.get("rel") or "").lower().split()
        if tag.lower() != "link" or "canonical" not in relations:
            return
        if self.canonical is not None:
            raise ValueError("multiple canonical links")
        self.canonical = attributes.get("href")


def canonical_url(path: Path) -> str:
    parser = CanonicalParser()
    parser.feed(path.read_text(encoding="utf-8"))
    url = parser.canonical
    if not url:
        raise ValueError(f"{path.name}: missing canonical URL")

    parts = urlparse(url)
    if (
        parts.scheme != "https"
        or parts.netloc != SITE_HOST
        or not parts.path.startswith("/")
        or parts.query
        or parts.fragment
    ):
        raise ValueError(f"{path.name}: invalid canonical URL: {url}")
    return url


def render_sitemap(urls: list[str]) -> str:
    entries = "\n".join(f"  <url><loc>{escape(url)}</loc></url>" for url in urls)
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<urlset xmlns="{SITEMAP_NAMESPACE}">\n'
        f"{entries}\n"
        "</urlset>\n"
    )


def update_sitemap(root: Path) -> bool:
    pages = sorted(page for page in root.glob("*.html") if page.name != "404.html")
    if not pages or not (root / "index.html").is_file():
        raise ValueError("expected root HTML entries including index.html")

    urls = sorted(canonical_url(page) for page in pages)
    if len(urls) != len(set(urls)):
        raise ValueError("HTML entries contain duplicate canonical URLs")
    output = render_sitemap(urls)
    sitemap = root / "public" / "sitemap.xml"
    if sitemap.is_file() and sitemap.read_text(encoding="utf-8") == output:
        return False
    sitemap.write_text(output, encoding="utf-8")
    return True


def main() -> int:
    sitemap = REPO / "public" / "sitemap.xml"
    try:
        changed = update_sitemap(REPO)
    except (OSError, ValueError) as error:
        print(f"FAIL {error}", file=sys.stderr)
        return 1

    action = "Updated" if changed else "Already up to date"
    print(f"{action} {sitemap.relative_to(REPO)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
