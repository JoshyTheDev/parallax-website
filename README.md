# Parallax website

This repository contains the public website for Parallax: a landing page, installation guide, privacy policy and accessibility statement. The scientific research software is maintained separately in [JoshyTheDev/parallax](https://github.com/JoshyTheDev/parallax); this repository contains the website only. The site is built with React, TypeScript, Vite and CSS, and published with GitHub Pages at `prllx.space`.

## Develop

Requires Node.js 22.12 or newer on the Node.js 22 release line, or a newer release. Python 3 is required for sitemap generation and site checks.

```sh
npm install
npm run dev            # http://127.0.0.1:4173/
npm run sitemap:update # Regenerate public/sitemap.xml from HTML canonicals
npm run test:sitemap   # Test sitemap generation
npm run test:a11y      # axe-core and narrow reflow checks (requires built site server)
npm run typecheck      # TypeScript
npm run build          # Updates sitemap, then writes dist/
npm run preview        # Serves dist/ at the same address
npm run format:check   # Prettier formatting
npm run format         # Apply Prettier formatting
```

## Parallel website development

The latest published Parallax release tag, including prereleases, is resolved from GitHub when Vite starts. Set `SITE_RELEASE_TAG` to use a specific tag or build without querying GitHub.

## Website structure

The two HTML entries load the same `src/app/main.tsx` entry. Their `data-page` attributes select a route in `src/app/app.tsx`; app routes compose feature pages inside the shared page layout. This keeps the existing direct URLs without adding a client-side routing dependency. `npm run build` updates `public/sitemap.xml` from canonical links in root HTML entries before building. `public/get-started.html` redirects the install guide's old address to `install.html`.

Feature code lives in `src/features/`. `home/` owns the landing page, its image comparison, search diagram, plot data and projection. `installation/` owns the installation guide and its commands. Shared repository, release, page, and theme configuration is in `src/config/`. Shared header, footer, logo, and command display are in `src/components/`; theme state is in `src/hooks/use-theme.ts`. Import paths use the `@/` alias.

The homepage's measured plot in `src/features/home/components/field-plot.tsx` uses `src/features/home/data/pan-starrs-field.json`, containing sky coordinates and screening labels from the real example. Positions are shown east left, north up. T001 matches asteroid 764647, an unconfirmed candidate, with its first measurement drawn as excluded. T002 is unidentified and also unconfirmed. The name and status shown on the site come from `src/config/candidate.ts`. The image comparison and search steps use a separate synthetic field generated from a fixed seed in `synthetic-sky.ts`, and are labelled as synthetic on the page. The site targets WCAG 2.2 AA; see the Accessibility page for evaluation scope and limitations.

Directories for providers, stores, API clients, testing helpers, and generic utilities are intentionally omitted: this static site has no corresponding code to own.

`robots.txt`, `sitemap.xml`, `.nojekyll`, and the font and software license notices in `public/` are included in the deployed site. See [Third-party notices](public/THIRD-PARTY-NOTICES.md) for bundled website dependencies.

## Check production output

Run `npm run format:check`, `npm run typecheck`, `npm run build`, and `python3 tests/site/check_build.py dist`, then `npm run preview`. With Python Playwright and Chromium installed, run `python3 tests/site/smoke_site.py http://127.0.0.1:4173/` and `python3 tests/site/accessibility_test.py http://127.0.0.1:4173/`. The browser checks cover page navigation, theme persistence, responsive layout, reduced motion, command copying, WCAG-tagged axe checks in both themes, and text-spacing reflow at 320 CSS pixels. The site builds for the root path used by `prllx.space`.
