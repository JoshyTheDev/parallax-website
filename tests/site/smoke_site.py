"""Browser smoke test for the built site.

Usage: python tests/site/smoke_site.py http://127.0.0.1:8931/parallax/
Serve dist/ under the same path first (see README). Loads every page in public/sitemap.xml and fails on JavaScript
errors, failed requests, broken same-site links or in-page anchors, and copy buttons that do not copy their command.
Requires Playwright for Python with Chromium installed. Exit status 0 when all checks pass, 1 otherwise.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path
from urllib.parse import urljoin, urlparse

from playwright.sync_api import Browser, expect, sync_playwright
from site_test_constants import PRODUCTION_BASE_URL

REPO = Path(__file__).resolve().parents[2]
SITE_PREFIX = PRODUCTION_BASE_URL


def sitemap_paths(base: str) -> list[str]:
    urls = re.findall(r"<loc>([^<]+)</loc>", (REPO / "public" / "sitemap.xml").read_text(encoding="utf-8"))
    return [base + u[len(SITE_PREFIX):] for u in urls if u.startswith(SITE_PREFIX)]


def check_navigation(browser: Browser, base: str) -> None:
    with browser.new_context(color_scheme="dark", reduced_motion="reduce") as ctx:
        page = ctx.new_page()
        page.goto(base)
        expect(page.locator("html")).to_have_attribute("data-theme", "dark")
        page.keyboard.press("Tab")
        expect(page.locator(".skip")).to_be_focused()
        page.keyboard.press("Enter")
        expect(page.locator("#content")).to_be_focused()
        page.get_by_label("Use light theme").click()
        expect(page.locator("html")).to_have_attribute("data-theme", "light")
        page.locator(".workflow button").first.click()
        expect(page.locator(".workflow button").first).to_have_attribute("aria-expanded", "true")
        page.locator(".questions summary").first.click()
        expect(page.locator(".questions details").first).to_have_attribute("open", "")
        page.reload()
        expect(page.locator("html")).to_have_attribute("data-theme", "light")
        page.locator("nav").get_by_text("Install", exact=True).click()
        expect(page).to_have_url(base + "get-started.html")
        expect(page.locator(".guide")).to_be_visible()
        expect(page.locator("html")).to_have_attribute("data-theme", "light")
        page.locator(".methods").get_by_role("button", name="uv", exact=True).click()
        expect(page.locator(".shell code").first).to_contain_text("uv tool install")
        page.locator(".methods").get_by_role("button", name="Git", exact=True).click()
        expect(page.locator(".shell code").first).to_contain_text("git clone")
        page.get_by_text("Download without Git").click()
        expect(page.locator(".guide details")).to_have_attribute("open", "")
        page.get_by_label("Use dark theme").click()
        expect(page.locator("html")).to_have_attribute("data-theme", "dark")
        page.reload()
        expect(page.locator("html")).to_have_attribute("data-theme", "dark")
        page.locator("nav").get_by_text("Observations").click()
        expect(page).to_have_url(base + "index.html#content")
        expect(page.locator(".field")).to_be_visible()


def check_mobile_and_layout(browser: Browser, base: str) -> None:
    for theme in ("light", "dark"):
        with browser.new_context(
            color_scheme=theme,
            reduced_motion="reduce",
            permissions=["clipboard-write", "clipboard-read"],
        ) as ctx:
            page = ctx.new_page()
            for width in [390, 768, 1024, 1440]:
                page.set_viewport_size({"width": width, "height": 850})
                for url in (base, base + "get-started.html"):
                    page.goto(url)
                    expect(page.locator("html")).to_have_attribute("data-theme", theme)
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (theme, width, url)
                    if url.endswith("get-started.html"):
                        page.locator(".methods").get_by_role("button", name="pip", exact=True).click()
                        expect(page.locator(".shell code").first).to_contain_text("python3 -m venv")
                    else:
                        page.locator(".workflow button").nth(1).click()
                        expect(page.locator(".workflow button").nth(1)).to_have_attribute("aria-expanded", "true")


def check_copy_fallback(browser: Browser, base: str) -> None:
    with browser.new_context() as ctx:
        page = ctx.new_page()
        page.goto(base + "get-started.html")
        page.evaluate("""() => {
            navigator.clipboard.writeText = async () => { throw new Error('Clipboard denied'); };
            document.execCommand = () => false;
        }""")
        block = page.locator("[data-slot=command-block]").first
        button = block.get_by_role("button", name="Copy")
        button.click()
        expect(block.get_by_role("button", name="Selected")).to_be_focused()
        expect(block.get_by_role("status")).to_contain_text("Use your device")
        assert page.evaluate("getSelection().toString()").strip() == block.locator("code").inner_text().strip()


def main(base: str) -> int:
    base = base.rstrip("/") + "/"
    problems: list[str] = []
    checked: set[str] = set()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for url in sitemap_paths(base):
            ctx = browser.new_context(permissions=["clipboard-read", "clipboard-write"], reduced_motion="reduce")
            page = ctx.new_page()
            errors: list[str] = []
            page.on("pageerror", lambda e: errors.append(f"pageerror {e}"))
            page.on("console", lambda m: errors.append(f"console {m.text}") if m.type == "error" else None)
            page.on("response", lambda r: errors.append(f"HTTP {r.status} {r.url}") if r.status >= 400 else None)
            response = page.goto(url, wait_until="networkidle")
            if response is None or response.status >= 400:
                problems.append(f"{url}: HTTP {response.status if response else 'no response'}")
                ctx.close()
                continue
            page.wait_for_selector("main")
            problems += [f"{url}: {e}" for e in errors]

            # Same-site links resolve (each target checked once).
            for href in page.eval_on_selector_all("a[href]", "els => els.map(e => e.getAttribute('href'))"):
                target = urljoin(url, href)
                if urlparse(target).scheme not in ("http", "https") or not target.startswith(base):
                    continue
                key, _, fragment = target.partition("#")
                if fragment and key == url.split("#", 1)[0]:
                    if not page.evaluate("id => !!document.getElementById(id)", fragment):
                        problems.append(f"{url}: anchor #{fragment} has no target")
                if key in checked:
                    continue
                checked.add(key)
                if ctx.request.get(key).status >= 400:
                    problems.append(f"{url}: link {href} returns an error")

            # Each copy button copies the command shown in its own block.
            blocks = page.locator("[data-slot=command-block]")
            page.evaluate("() => document.querySelectorAll('details').forEach(d => { d.open = true; })")
            for i in range(blocks.count()):
                block = blocks.nth(i)
                expected = block.locator("code").inner_text().strip()
                block.locator("[data-slot=copy-button]").click()
                copied = page.evaluate("() => navigator.clipboard.readText()").strip()
                if copied != expected:
                    problems.append(f"{url}: copy block {i} copied {copied[:60]!r}")
            copy_blocks = blocks.count()
            ctx.close()
            print(f"ok   {url} ({copy_blocks} copy blocks)")
        for check in (check_navigation, check_mobile_and_layout, check_copy_fallback):
            try:
                check(browser, base)
                print(f"ok   {check.__name__}")
            except Exception as error:
                problems.append(f"{check.__name__}: {error}")
        browser.close()

    for line in problems:
        print("FAIL", line)
    print(f"{len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8931/parallax/"))
