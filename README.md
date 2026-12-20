# Parallax website

The public website for Parallax contains a landing page and the installation guide. It is built with React, TypeScript, Vite and CSS, and published with GitHub Pages at `prllx.space`.

## Develop

Requires Node.js 22.12 or newer on the Node.js 22 release line, or a newer release.

```sh
npm install
npm run dev          # http://127.0.0.1:4173/parallax/
npm run typecheck    # TypeScript
npm run build        # writes dist/
npm run preview      # serves dist/ at the same address
npm run format:check # Prettier formatting
npm run format       # Apply Prettier formatting
```

## Website structure

The two HTML entries load the same React entry point. Their `data-page` attributes select the landing page or installation guide. `src/App.tsx` provides the shared page shell; the landing page content and styles live in `src/pages/home/`, and the installation guide lives in `src/pages/install/`. Shared repository, release, page, and theme constants live in `src/content/site.ts`; landing-page copy lives in `src/content/home.ts`.

Shared components live under `src/components/`, including header, footer, logo, and command block. Theme and scroll-spy behavior are in `src/hooks/`; global tokens, typography, and resets are in `src/styles/global.css`.

The field plot in `src/pages/home/Field.tsx` uses `src/content/field.json`, containing sky coordinates and screening labels from the real example. Tracklet IDs are matched from the example's `tracklet_members.csv`. Positions are shown east left, north up. T001 matches the supplied reference; T002 remains an unconfirmed candidate.

`robots.txt`, `sitemap.xml`, `.nojekyll`, and the Inter font's `OFL.txt` are included in the deployed site.

## Check production output

Run `npm run build` and `python3 tests/site/check_build.py dist`, then `npm run preview`. With Python Playwright and Chromium installed, install `tests/site/requirements.txt` and run `python3 tests/site/smoke_site.py http://127.0.0.1:4173/parallax/` in a second terminal. `SITE_BASE=/ npm run build` targets the custom domain.
