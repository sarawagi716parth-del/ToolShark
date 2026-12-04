# Prompt 08 — v1.0.0 QA & Release

All 44 tools are live and Prompt 07 passed Claude verification. Make v1 solid and releasable across 5 commits (Parts A–E) and push at the end:

## Allowed new packages (dev only)
- `@axe-core/playwright` (nothing else; no new runtime packages).

## Part A: Fixes from Claude's review of Prompt 07
- `A1. JSON formatter`: Guard parser depth against JS call-stack overflow on very deeply nested inputs (`MAX_JSON_DEPTH = 1000`, `JsonDepthError`), format 1,000-level JSON cleanly, and show a separate amber depth notice without calling valid deep JSON "Invalid JSON".
- `A2. Colour converter`: Round `rgbToHsl` S and L to 1 decimal place (dropping `.0` for exact integers) so round-trip conversion matches within ~1% across 2,000 seeded random hex values.

## Part B: Site-wide quality checks
- `B1. Accessibility`: Run `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) across all 54 built routes, interactive tool states (results, file queues, error banners, tabs), and keyboard/mobile navigation; fix all serious/critical violations.
- `B2. Strict CSP & security headers`: Configure Astro 7 `security.csp` (`default-src 'self'`, `'wasm-unsafe-eval'`, `worker-src 'self' blob:`, `img-src 'self' blob: data:`, `font-src 'self'`, `connect-src 'self' blob: data:`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, without `upgrade-insecure-requests` or `'unsafe-eval'`), add `X-Frame-Options: DENY` and `Permissions-Policy` in `astro.config.mjs` and `public/_headers`, ensure `heic-to/csp` and PDF.js work under strict CSP, and add a Playwright CSP assertion in `smoke.spec.ts`.
- `B3. Internal links & static assets check`: Add `tests/e2e/links.spec.ts` crawling `/` and checking every reachable link/asset returns HTTP 200.
- `B4. Error boundary`: Wrap every React tool island in a shared `ToolErrorBoundary` (`withToolErrorBoundary`) showing `"Something went wrong in this tool. Your files never left your device."` + a `"Reload the tool"` button and unit test.
- `B5. Cross-browser`: Install Firefox and WebKit Playwright browsers, add `firefox` and `webkit` projects running `smoke.spec.ts`, `calculators.spec.ts`, and `cross-browser.spec.ts`, and include them in GitHub Actions CI (`ci.yml`) and `AGENTS.md`.

## Part C: Basic site files & budgets
- Add `public/favicon.svg` and 32×32 `public/favicon.ico` (generated cleanly without new npm packages), `public/robots.txt`, Open Graph tags + favicon links in `BaseLayout.astro`, backlog item for future domain/sitemap setup, and `tests/e2e/build.spec.ts` checking unique titles/descriptions across all 54 pages and direct `<script src>` payload `<= 350 KB` per tool page.

## Part D: Hosting from this PC
- Add `"start:lan": "npm run build && astro preview --host --ignore-lock"` to `package.json`.
- Rewrite `README.md` with privacy guarantee, all 44 tools, Node 24 LTS prerequisite, scripts, testing structure, and Windows LAN hosting & troubleshooting guide.

## Part E: v1.0.0 release
- Set `"version": "1.0.0"` in `package.json`, add `CHANGELOG.md`, update `docs/STATUS.md` (`v1.0.0 released`, final counts, `Claude verified 07` review log entry), update `docs/DECISIONS.md`, reorder `docs/BACKLOG.md` into ordered **v1.1 / later**, save this prompt in `docs/prompts/08-v1-qa-and-release.md`, allow `npm run start:lan` in `AGENTS.md`, run final full `check`, `test`, `build`, `test:e2e`, and Chromium `test:e2e:stress`, commit `release: v1.0.0`, tag `v1.0.0`, and `git push --follow-tags`.
