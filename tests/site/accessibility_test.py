"""WCAG 2.2 AA axe and reflow checks for every canonical public page.

Usage: python tests/site/accessibility_test.py http://127.0.0.1:8931/
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parents[2]
AXE = REPO / "node_modules" / "axe-core" / "axe.min.js"
SITEMAP = REPO / "public" / "sitemap.xml"
TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]


def main(base: str) -> int:
    base = base.rstrip("/") + "/"
    paths = re.findall(r"<loc>([^<]+)</loc>", SITEMAP.read_text(encoding="utf-8"))
    urls = [base + path.split("/", 3)[-1] for path in paths]
    urls.append(base + "404.html")
    failures: list[str] = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        for theme in ("light", "dark"):
            context = browser.new_context(color_scheme=theme, reduced_motion="reduce")
            page = context.new_page()
            page.add_init_script(
                "localStorage.setItem('parallax-home-theme', "
                + repr(theme)
                + ")"
            )
            for url in urls:
                page.goto(url, wait_until="networkidle")
                page.add_script_tag(path=str(AXE))
                result = page.evaluate(
                    """async tags => {
                      const result = await axe.run(document, { runOnly: { type: 'tag', values: tags } });
                      return result.violations.map(v => ({
                        id: v.id, impact: v.impact, help: v.help,
                        nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary }))
                      }));
                    }""",
                    TAGS,
                )
                for violation in result:
                    failures.append(
                        f"{theme} {url}: {violation['id']} ({violation['impact']}) "
                        f"{violation['help']} {violation['nodes']}"
                    )
                print(f"axe {theme:5} {url}: {len(result)} violation(s)")

            page.set_viewport_size({"width": 640, "height": 800})
            for url in urls:
                page.goto(url, wait_until="networkidle")
                overflow = page.evaluate(
                    "document.documentElement.scrollWidth > document.documentElement.clientWidth"
                )
                if overflow:
                    failures.append(f"{theme} {url}: horizontal overflow at 640 CSS px (200% zoom equivalent)")
                print(f"reflow {theme:5} {url}: {'overflow' if overflow else 'ok'} at 640 CSS px (200% zoom equivalent)")

            page.set_viewport_size({"width": 320, "height": 800})
            for url in urls:
                page.goto(url, wait_until="networkidle")
                page.add_style_tag(
                    content="""
                      *, *::before, *::after {
                        letter-spacing: .12em !important;
                        word-spacing: .16em !important;
                        line-height: 1.5 !important;
                      }
                      p { margin-bottom: 2em !important; }
                    """
                )
                overflow = page.evaluate(
                    "document.documentElement.scrollWidth > document.documentElement.clientWidth"
                )
                if overflow:
                    failures.append(f"{theme} {url}: horizontal overflow at 320px with text spacing")
                print(f"reflow {theme:5} {url}: {'overflow' if overflow else 'ok'} at 320px")
            context.close()
        browser.close()

    for failure in failures:
        print("FAIL", failure)
    print(f"{len(urls) * 2} page/theme axe runs, {len(failures)} failure(s)")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8931/"))
