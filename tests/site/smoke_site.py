"""Browser smoke test for the built site.

Usage: python tests/site/smoke_site.py http://127.0.0.1:8931/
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
        assert_navigation_matches(page)
        expect(page.locator('header nav:not(.mobile-nav) a[aria-current="page"]')).to_have_text("Home")
        expect(page.locator("html")).to_have_attribute("data-theme", "dark")
        page.keyboard.press("Tab")
        expect(page.locator(".skip")).to_be_focused()
        page.keyboard.press("Enter")
        expect(page.locator("#content")).to_be_focused()
        page.locator(".desktop-theme[aria-label='Use light theme']").click()
        expect(page.locator("html")).to_have_attribute("data-theme", "light")
        expect(page.get_by_role("heading", name="An asteroid can be photographed years before anyone notices it")).to_be_visible()
        expect(page.locator(".narrative > section")).to_have_count(5)
        expect(page.get_by_role("link", name="Read the research evidence")).to_be_visible()
        page.reload()
        expect(page.locator("html")).to_have_attribute("data-theme", "light")
        page.locator("header nav:not(.mobile-nav)").get_by_text("Install", exact=True).click()
        expect(page).to_have_url(base + "install.html")
        expect(page.locator('header nav:not(.mobile-nav) a[aria-current="page"]')).to_have_text("Install")
        expect(page.locator(".guide")).to_be_visible()
        expect(page.locator("html")).to_have_attribute("data-theme", "light")
        method = page.get_by_role("group", name="Installation method")
        expect(method.get_by_role("radio", name="pipx", exact=True)).to_be_checked()
        method.get_by_role("radio", name="uv", exact=True).click()
        expect(page.locator(".shell code").first).to_contain_text("uv tool install")
        method.get_by_role("radio", name="Git", exact=True).click()
        expect(page.locator(".shell code").first).to_contain_text("git clone")
        page.get_by_text("Or download without Git").click()
        expect(page.locator("#setup details")).to_have_attribute("open", "")
        page.locator(".desktop-theme[aria-label='Use dark theme']").click()
        expect(page.locator("html")).to_have_attribute("data-theme", "dark")
        page.reload()
        expect(page.locator("html")).to_have_attribute("data-theme", "dark")
        page.locator("header nav:not(.mobile-nav)").get_by_text("Home", exact=True).click()
        expect(page).to_have_url(base + "index.html")
        expect(page.locator('header nav:not(.mobile-nav) a[aria-current="page"]')).to_have_text("Home")
        expect(page.locator(".narrative > section")).to_have_count(5)


def assert_navigation_matches(page) -> None:
    read_links = """links => links.map(link => {
        const url = new URL(link.href, location.href);
        if (url.pathname.endsWith("/")) url.pathname += "index.html";
        return [link.textContent.trim(), url.href];
    })"""
    header_links = page.locator("header nav a").evaluate_all(read_links)
    header_links += page.locator("header .tools a[href^='https://github.com/']").evaluate_all(read_links)
    footer_links = page.locator("footer nav a").evaluate_all(read_links)
    assert all(link in footer_links for link in header_links), (
        page.url,
        header_links,
        footer_links,
    )


def check_mobile_and_layout(browser: Browser, base: str) -> None:
    for theme in ("light", "dark"):
        with browser.new_context(
            color_scheme=theme,
            reduced_motion="reduce",
            permissions=["clipboard-write", "clipboard-read"],
        ) as ctx:
            ctx.add_init_script(
                "localStorage.setItem('parallax-home-theme', " + repr(theme) + ")"
            )
            page = ctx.new_page()
            for width in [390, 768, 1024, 1440]:
                page.set_viewport_size({"width": width, "height": 850})
                for url in (base, base + "install.html"):
                    page.goto(url)
                    assert_navigation_matches(page)
                    active_label = "Install" if url.endswith("install.html") else "Home"
                    expect(page.locator('header nav:not(.mobile-nav) a[aria-current="page"]')).to_have_text(
                        active_label
                    )
                    expect(page.locator("html")).to_have_attribute("data-theme", theme)
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (theme, width, url)
                    if width <= 670:
                        expect(page.locator("header")).to_have_css("position", "sticky")
                        expect(page.locator(".bar > .logo")).to_be_visible()
                        expect(page.locator(".tools > a")).to_be_visible()
                        expect(page.locator(".mobile-menu-toggle")).to_be_visible()
                        expect(page.locator(".desktop-theme")).to_be_visible()
                        menu = page.get_by_role("button", name="Open navigation menu")
                        menu.click()
                        expect(page.locator("#mobile-primary-navigation").get_by_role("link", name="Home")).to_be_visible()
                        expect(page.locator("#mobile-primary-navigation").get_by_role("link", name="Install")).to_be_visible()
                        expect(page.get_by_role("button", name="Close navigation menu")).to_have_attribute("aria-expanded", "true")
                        page.keyboard.press("Escape")
                        expect(page.get_by_role("button", name="Open navigation menu")).to_be_focused()
                    if url.endswith("install.html"):
                        page.get_by_role("radio", name="pip", exact=True).click()
                        expect(page.locator(".shell code").first).to_contain_text("python3 -m venv")
                    else:
                        expect(page.locator(".narrative > section")).to_have_count(5)


def check_motion_preferences(browser: Browser, base: str) -> None:
    for preference, expected in (("no-preference", True), ("reduce", False)):
        with browser.new_context(reduced_motion=preference) as ctx:
            page = ctx.new_page()
            page.goto(base)
            playback = page.get_by_role("button", name="Pause animation")
            expect(playback).to_have_count(1 if expected else 0)
            # Drawings wait to be scrolled to, unless motion is reduced.
            page.wait_for_timeout(500)
            plot = page.locator(".field-plot")
            expect(plot).to_have_attribute("data-seen", "false" if expected else "true")
            if not expected:
                expect(page.locator('[data-seen="false"]')).to_have_count(0)
            if expected:
                page.wait_for_function(
                    """() => {
                      const canvas = document.querySelector('.hero-sky');
                      if (!(canvas instanceof HTMLCanvasElement) || !canvas.width || !canvas.height) return false;
                      const context = canvas.getContext('2d');
                      if (!context) return false;
                      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
                      for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 0) return true;
                      return false;
                    }"""
                )


def check_image_comparison(browser: Browser, base: str) -> None:
    with browser.new_context(reduced_motion="reduce", viewport={"width": 1440, "height": 900}) as ctx:
        page = ctx.new_page()
        page.goto(base)
        comparison = page.locator(".comparison")
        plate = comparison.locator(".comparison__plate svg")
        status = comparison.get_by_role("status")
        page.get_by_role("radio", name="1", exact=True).focus()
        page.keyboard.press("ArrowRight")
        expect(page.get_by_role("radio", name="2", exact=True)).to_be_checked()
        # The moving point in image 2, in field units (see synthetic-sky.ts).
        def select(x: float, y: float) -> None:
            plate.scroll_into_view_if_needed()
            box = plate.bounding_box()
            scale = max(box["width"] / 1344, box["height"] / 560)
            plate.click(position={
                "x": box["width"] / 2 + (x - 672) * scale,
                "y": box["height"] / 2 + (y - 280) * scale,
            })

        select(100, 300)
        expect(status).to_contain_text("Not this one.")
        select(731, 354.5)
        expect(status).to_contain_text("Correct.")
        expect(comparison.locator(".mark-track")).to_have_count(1)
        comparison.get_by_role("button", name="Reset").click()
        expect(comparison.locator(".mark-track")).to_have_count(0)
        comparison.get_by_role("button", name="Show me").click()
        expect(status).to_contain_text("Here it is.")
        comparison.get_by_role("button", name="Reset").click()

        # The same exercise by keyboard: from the centre (672, 280), go right 4 and down 5 steps of 14.
        field = comparison.get_by_role("application")
        page.get_by_role("radio", name="2", exact=True).focus()
        page.keyboard.press("Shift+Tab")
        expect(field).to_be_focused()
        expect(comparison.locator(".comparison__cursor")).to_be_visible()
        page.keyboard.press("2")
        page.keyboard.press("Enter")
        expect(status).to_contain_text("Not this one.")
        for key, count in (("ArrowRight", 4), ("ArrowDown", 5)):
            for _ in range(count):
                page.keyboard.press(key)
        page.keyboard.press("Enter")
        expect(status).to_contain_text("Correct.")
        # Reduced motion keeps the images still until they are asked to play.
        expect(comparison.get_by_role("button", name="Play")).to_be_visible()

    # Otherwise they play in view, and hold still out of view or when paused.
    with browser.new_context(reduced_motion="no-preference", viewport={"width": 1440, "height": 900}) as ctx:
        page = ctx.new_page()
        page.goto(base)
        checked = "() => [...document.querySelectorAll('.comparison input')].findIndex(e => e.checked)"
        page.wait_for_timeout(1500)
        assert page.evaluate(checked) == 0, "images advanced before they were in view"
        page.locator(".comparison__plate").scroll_into_view_if_needed()
        page.wait_for_function(f"({checked})() > 0")
        page.evaluate("scrollTo({ top: 0, behavior: 'instant' })")
        page.wait_for_timeout(400)
        held = page.evaluate(checked)
        page.wait_for_timeout(1500)
        assert page.evaluate(checked) == held, "images advanced out of view"
        page.locator(".comparison__plate").scroll_into_view_if_needed()
        page.wait_for_function(f"({checked})() !== {held}")
        page.locator(".comparison").get_by_role("button", name="Pause").click()
        held = page.evaluate(checked)
        page.wait_for_timeout(1500)
        assert page.evaluate(checked) == held, "images advanced while paused"

        # The ring follows the point through every image before the line is drawn, then the pause is restored.
        page.locator(".comparison").get_by_role("button", name="Show me").click()
        tracking = page.locator(".tracking")
        expect(tracking).to_have_attribute("data-phase", "tracking")
        assert page.evaluate(checked) == 0
        expect(tracking).to_have_attribute("data-phase", "drawing", timeout=6000)
        assert page.evaluate(checked) == 0
        expect(tracking).to_have_attribute("data-phase", "done", timeout=6000)
        expect(page.locator(".comparison").get_by_role("button", name="Play")).to_be_visible()


def check_hero(browser: Browser, base: str) -> None:
    """The idea is visible before scrolling, and looking comes before installing."""
    with browser.new_context(reduced_motion="reduce") as ctx:
        page = ctx.new_page()
        for width, height in ((1440, 900), (1366, 768), (390, 844)):
            page.set_viewport_size({"width": width, "height": height})
            page.goto(base)
            frame = page.locator(".hero-frame")
            expect(frame.locator("canvas")).to_be_visible()
            expect(frame.locator("figcaption")).to_be_visible()
            box = frame.bounding_box()
            assert box["y"] + box["height"] <= height, ("hero preview is below the fold", width, height, box)
        hero = page.locator(".hero-photo")
        expect(hero.get_by_role("link", name="Install", exact=True)).to_have_attribute("href", "install.html")
        hero.get_by_role("link", name="Look at the images").click()
        expect(page).to_have_url(re.compile("#images$"))
        expect(page.locator("#images h2")).to_be_in_viewport()


def check_hero_motion(browser: Browser, base: str) -> None:
    """The point moves, pause holds it, and reduced motion gives one marked still frame."""
    pixels = "canvas => canvas.toDataURL()"
    with browser.new_context(viewport={"width": 1440, "height": 900}) as ctx:
        page = ctx.new_page()
        page.goto(base)
        point = page.locator(".hero-frame canvas")
        expect(point).to_have_attribute("data-marked", "true")
        first = point.evaluate(pixels)
        page.wait_for_timeout(1500)
        assert point.evaluate(pixels) != first, "the hero point did not move"
        expect(point).to_have_attribute("data-marked", "false", timeout=8000)
        page.get_by_role("button", name="Pause animation").click()
        held = point.evaluate(pixels)
        page.wait_for_timeout(2500)
        assert point.evaluate(pixels) == held, "the hero point moved while paused"
        page.get_by_role("button", name="Play animation").click()
        page.wait_for_timeout(1500)
        assert point.evaluate(pixels) != held, "the hero point did not resume"
    with browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce") as ctx:
        page = ctx.new_page()
        page.goto(base)
        point = page.locator(".hero-frame canvas")
        expect(point).to_have_attribute("data-marked", "true")
        still = point.evaluate(pixels)
        page.wait_for_timeout(2500)
        assert point.evaluate(pixels) == still, "the hero point moved with reduced motion"
        expect(point).to_have_attribute("data-marked", "true")


def check_evidence_link(browser: Browser, base: str) -> None:
    in_view = "() => Math.abs(document.querySelector('#evidence').getBoundingClientRect().top) < 200"
    with browser.new_context(viewport={"width": 1440, "height": 900}) as ctx:
        page = ctx.new_page()
        for start in (base, base + "install.html"):
            page.goto(start)
            page.locator("header nav:not(.mobile-nav)").get_by_text("Evidence", exact=True).click()
            page.wait_for_function(in_view, timeout=8000)
    with browser.new_context(reduced_motion="reduce") as ctx:
        page = ctx.new_page()
        page.goto(base)
        expect(page.locator(".hero-headline-sizer").first).to_be_visible()


def check_candidate_status(browser: Browser, base: str) -> None:
    """Asteroid 764647 is described as unconfirmed wherever the pages mention it."""
    rendered = {
        "": [
            (".result__status", "Unconfirmed candidate. Not yet reviewed by the Minor Planet Center."),
            (".result__copy", "It matches the predicted position of asteroid 764647, whose earliest"),
            (".result__copy", "The match is unconfirmed. It still needs independent review"),
            (".field-plot__name", "Asteroid 764647"),
            (".field-plot__status", "Unconfirmed"),
        ],
        "data.html": [
            (".data-page", "the gold track matches asteroid 764647, but the match is unconfirmed."),
        ],
        "install.html": [
            ("#results", "This track matches asteroid 764647, an unconfirmed candidate."),
            ("#results", "This track is unidentified and also unconfirmed."),
        ],
    }
    with browser.new_context(reduced_motion="reduce") as ctx:
        page = ctx.new_page()
        for path, statements in rendered.items():
            page.goto(base + path)
            for selector, text in statements:
                expect(page.locator(selector)).to_contain_text(text)
        page.goto(base)
        expect(page.locator(".field-plot svg")).to_have_attribute(
            "aria-label", re.compile("match asteroid 764647, an unconfirmed candidate, and")
        )


def check_copy_fallback(browser: Browser, base: str) -> None:
    with browser.new_context() as ctx:
        page = ctx.new_page()
        page.goto(base + "install.html")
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


def check_keyboard_access(browser: Browser, base: str) -> None:
    with browser.new_context(reduced_motion="reduce") as ctx:
        page = ctx.new_page()
        page.goto(base)
        page.keyboard.press("Tab")
        expect(page.locator(".skip")).to_be_focused()
        page.keyboard.press("Enter")
        expect(page.locator("#content")).to_be_focused()
        seen = []
        for _ in range(32):
            page.keyboard.press("Tab")
            seen.append(
                page.evaluate(
                    """() => {
                      const e = document.activeElement;
                      return e?.getAttribute('aria-label') || e?.innerText?.trim() || '';
                    }"""
                )
            )
        assert any(label in ("Use dark theme", "Use light theme") for label in seen), seen
        assert any("Run the example" in label for label in seen), seen
        expect(page.get_by_role("heading", name="Look through the images yourself")).to_be_visible()
        page = ctx.new_page()
        page.goto(base + "install.html")
        page.keyboard.press("Tab")
        expect(page.locator(".skip")).to_be_focused()
        for _ in range(24):
            page.keyboard.press("Tab")
        assert page.evaluate("document.activeElement !== document.body")
        assert page.locator(":focus-visible").count() == 1
        page.get_by_role("radio", name="pipx", exact=True).focus()
        for name, command in (("uv", "uv tool install"), ("pip", "python -m pip install"), ("Git", "git clone")):
            page.keyboard.press("ArrowDown")
            expect(page.get_by_role("radio", name=name, exact=True)).to_be_focused()
            expect(page.get_by_role("radio", name=name, exact=True)).to_be_checked()
            expect(page.locator(".shell code").first).to_contain_text(command)
        git_details = page.locator("#setup details")
        git_details.locator("summary").focus()
        page.keyboard.press("Enter")
        expect(git_details).to_have_attribute("open", "")


def check_install_guide(browser: Browser, base: str) -> None:
    with browser.new_context(reduced_motion="reduce", permissions=["clipboard-read", "clipboard-write"]) as ctx:
        page = ctx.new_page()
        page.set_viewport_size({"width": 1440, "height": 900})
        page.goto(base + "install.html")
        expect(page.locator(".guide-opening")).to_contain_text("At the end you will have a working install")
        # The description and the troubleshooting note follow the chosen method.
        for method, use, command in (
            ("pipx", "Recommended. Installs Parallax", "pipx ensurepath"),
            ("uv", "Recommended if you already use uv", "uv tool update-shell"),
            ("pip", "For managing the virtual environment", ". parallax-env/bin/activate"),
        ):
            radio = page.get_by_role("radio", name=method, exact=True)
            radio.click()
            expect(radio).to_have_accessible_description(re.compile("^" + re.escape(use)))
            expect(page.locator(".guide-note")).to_contain_text(command)
            expect(page.locator(".shell code").first).to_contain_text("parallax --version")
        page.get_by_role("radio", name="Git", exact=True).click()
        expect(page.locator(".guide-note")).to_have_count(0)

        # The arrow keys change the method, as in any radio group.
        page.keyboard.press("ArrowLeft")
        expect(page.get_by_role("radio", name="pip", exact=True)).to_be_checked()

        # The figure is on the home page, so the results section links to it.
        evidence = page.locator("#results").get_by_role("link", name="Evidence")
        expect(evidence).to_have_attribute("href", "index.html#evidence")

        # Copying is announced once, by a live region that was already on the page.
        block = page.locator("[data-slot=command-block]").first
        region = block.get_by_role("status")
        expect(region).to_have_attribute("aria-live", "polite")
        expect(region).to_have_text("")
        block.locator("[data-slot=copy-button]").click()
        expect(region).to_have_text("Copied to clipboard.")
        expect(page.locator(".toast")).to_be_visible()
        expect(page.locator(".toast-viewport")).to_have_attribute("aria-hidden", "true")


def check_closing(browser: Browser, base: str) -> None:
    """The closing links are underlined, keep their targets, and fit at 320px without scrolling."""
    with browser.new_context(reduced_motion="reduce") as ctx:
        page = ctx.new_page()
        for width in (320, 1440):
            page.set_viewport_size({"width": width, "height": 900})
            page.goto(base)
            links = page.locator(".next ul a")
            expect(links).to_have_count(3)
            for i in range(3):
                decoration = links.nth(i).evaluate("el => getComputedStyle(el).textDecorationLine")
                assert decoration == "underline", ("closing link is not underlined", i, decoration)
            expect(links.nth(0)).to_have_attribute("href", "install.html")
            expect(links.nth(1)).to_have_attribute("href", re.compile(r"/blob/main/docs/validation\.md$"))
            expect(links.nth(2)).to_have_attribute("href", re.compile(r"/discussions$"))
            assert "→" not in page.locator(".next").inner_text(), "closing section still has an arrow glyph"
            scroll_width = page.evaluate("document.documentElement.scrollWidth")
            assert scroll_width <= width, ("horizontal scroll in closing section", width, scroll_width)


def check_old_install_address(browser: Browser, base: str) -> None:
    """get-started.html leads to install.html, with or without JavaScript."""
    listed = sitemap_paths(base)
    assert base + "install.html" in listed, listed
    assert base + "get-started.html" not in listed, listed
    for javascript in (True, False):
        with browser.new_context(java_script_enabled=javascript) as ctx:
            html = ctx.request.get(base + "get-started.html").text()
            assert 'http-equiv="refresh" content="0; url=install.html"' in html, html
            assert '<a href="install.html">Go to the install guide</a>' in html, html
            assert 'name="robots" content="noindex"' in html, html
            page = ctx.new_page()
            page.goto(base + "get-started.html")
            page.wait_for_url(base + "install.html")
            if javascript:
                expect(page.locator(".guide h1")).to_be_visible()


def check_not_found(browser: Browser, base: str) -> None:
    """The 404 page has the shared header and footer, and its links work at any address."""
    read_links = "links => links.map(link => [link.textContent.trim(), new URL(link.href).href])"
    with browser.new_context(reduced_motion="reduce") as ctx:
        page = ctx.new_page()
        page.goto(base + "privacy.html")
        shared = page.locator("header a, footer a:not(.back-to-top)").evaluate_all(read_links)
        response = page.goto(base + "404.html")
        assert response is not None and response.ok, "custom 404 document could not be loaded directly"
        html = response.text()
        # GitHub Pages serves this document in place of any missing page.
        missing = base + "missing/page"
        page.route(missing, lambda route: route.fulfill(status=404, content_type="text/html", body=html))
        for url in (base + "404.html", missing):
            page.goto(url)
            expect(page.get_by_role("heading", name="Page not found")).to_be_visible()
            assert page.locator("header a, footer a:not(.back-to-top)").evaluate_all(read_links) == shared, url
            links = page.locator("main a").evaluate_all(read_links)
            assert links == [["Home", base + "index.html"], ["Install", base + "install.html"]], (url, links)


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
            page.on("requestfailed", lambda r: errors.append(f"request failed {r.url}: {r.failure}"))
            response = page.goto(url, wait_until="networkidle")
            if response is None or response.status >= 400:
                problems.append(f"{url}: HTTP {response.status if response else 'no response'}")
                ctx.close()
                continue
            page.wait_for_function("document.documentElement.dataset.appMounted === 'true'")
            page.wait_for_selector("main h1:visible")
            if page.locator("#root").evaluate("element => element.childElementCount") == 0:
                problems.append(f"{url}: React mounted without rendering page content")
            page.reload(wait_until="networkidle")
            page.wait_for_function("document.documentElement.dataset.appMounted === 'true'")
            page.wait_for_selector("main h1:visible")
            problems += [f"{url}: {e}" for e in errors]

            github_links = page.locator(
                ".tools a[href^='https://github.com/'], "
                ".footer-social[href^='https://github.com/']"
            )
            for i in range(github_links.count()):
                link = github_links.nth(i)
                icon = link.locator("svg.octicon-mark-github[aria-hidden='true']")
                if icon.count() != 1:
                    problems.append(f"{url}: GitHub link is missing its decorative logo")
                elif not icon.evaluate(
                    "(svg) => getComputedStyle(svg).fill === getComputedStyle(svg.closest('a')).color"
                ):
                    problems.append(f"{url}: GitHub logo does not inherit link color")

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
                if url.endswith("install.html") and i == 0:
                    expect(block.locator("[data-slot=copy-button]")).to_have_attribute(
                        "aria-label", "Copied to clipboard"
                    )
                    expect(block.locator("[data-slot=copy-button]")).to_have_attribute(
                        "aria-label", "Copy to clipboard", timeout=2500
                    )
                copied = page.evaluate("() => navigator.clipboard.readText()").strip()
                if copied != expected:
                    problems.append(f"{url}: copy block {i} copied {copied[:60]!r}")
            copy_blocks = blocks.count()
            ctx.close()
            print(f"ok   {url} ({copy_blocks} copy blocks)")
        for check in (
            check_navigation,
            check_mobile_and_layout,
            check_motion_preferences,
            check_image_comparison,
            check_hero,
            check_hero_motion,
            check_evidence_link,
            check_candidate_status,
            check_copy_fallback,
            check_keyboard_access,
            check_install_guide,
            check_closing,
            check_old_install_address,
            check_not_found,
        ):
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
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8931/"))
