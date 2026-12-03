# Prompt 01: Scaffold the ToolShark v1 site

Paste everything below this line into Antigravity.

---

You are building ToolShark, a browser-based utility website. The repo already contains `AGENTS.md` and a `docs/` folder. Read `AGENTS.md`, then `docs/SPEC.md` and `docs/STATUS.md` fully before writing any code. Follow AGENTS.md rules for the whole task.

## Goal of this task
Set up the project skeleton so that every page of v1 exists and is navigable, with every tool shown as "Coming soon". No tool logic yet. At the end, the site must build, pass checks, and be viewable from this PC and from a phone on the same Wi-Fi.

## Steps

### 1. Project setup
- Create an Astro project (latest stable) in the repo root, TypeScript strict, static output. Keep the existing `AGENTS.md` and `docs/` untouched except where this task says to update them.
- Add the React integration and Tailwind CSS using the official Astro integrations.
- Add Vitest.
- `package.json` scripts must be exactly:
  - `dev`: Astro dev server
  - `build`: Astro build
  - `serve`: serve the built `dist/` folder with `astro preview --host` so other devices on the network can open it
  - `check`: `astro check`
  - `test`: `vitest run`
- Add `.nvmrc` with `20` and set `"engines": { "node": ">=20" }`.
- Add a sensible `.gitignore` (node_modules, dist, .astro, env files, OS files).

### 2. Security headers
- Configure the headers from SPEC.md section 7 so they are sent by BOTH `npm run dev` and `npm run serve`. Use Astro's `server.headers` config. If the preview server does not apply them, also set them through `vite.preview.headers`.
- Create `public/_headers` with the same headers for all paths (`/*`), in Cloudflare Pages format.

### 3. Tool registry
Create `src/data/tools.ts` that exports:
- A `Category` type and a `categories` array with, for each of the 8 categories: `slug`, `name`, `description` (one sentence), `icon` (a single emoji for now).
- A `Tool` type with: `slug`, `category` (category slug), `name`, `description` (one sentence, used as meta description and card text), `status` (`'live' | 'coming-soon'`), `keywords` (string array for the home search).
- A `tools` array with **every tool from SPEC.md section 8**, all with `status: 'coming-soon'`. Use the exact slugs from the SPEC. There must be 57 entries.
- Helper functions: `getCategory(slug)`, `getToolsByCategory(slug)`, `getTool(category, slug)`.
- Write `src/data/tools.test.ts` that checks: 8 categories, 57 tools, every tool's category exists, no duplicate tool slugs, no empty names or descriptions.

### 4. Layout and shared UI
- `src/layouts/BaseLayout.astro`: takes `title` and `description` props, sets `<title>`, meta description, viewport, canonical-ready structure. Header with the text logo "ToolShark" linking to `/` and a nav with the 8 categories (collapses into a menu button on mobile). Footer with the privacy badge text from SPEC.md section 9.
- Simple, clean design: light background, one ocean-blue accent colour, readable system font stack (no external fonts). Must look fine at 360px width.
- Shared components in `src/components/ui/`: `ToolCard.astro` (name, description, "Coming soon" badge when not live, links to the tool page) and `CategoryCard.astro`.

### 5. Pages (all generated from the registry)
- `src/pages/index.astro` (home): a one-line hero ("Every everyday tool. 100% in your browser."), a search box, and a grid of the 8 category cards. The search box is a small React island that filters all 57 tools by name and keywords as you type and shows matching tool cards; when empty it shows nothing extra.
- `src/pages/[category]/index.astro`: uses `getStaticPaths` from the registry. Shows category name, description, and a grid of its tool cards.
- `src/pages/[category]/[tool].astro`: uses `getStaticPaths` from the registry. Shows breadcrumb (Home > Category > Tool), tool name, description, a placeholder box saying "This tool is coming soon", and a "Related tools" list of up to 6 other tools in the same category.
- A simple `src/pages/404.astro` with a link home.
- Health tool pages show the line "For information only, not medical advice." (decide this by category, not per tool).

### 6. CI
Create `.github/workflows/ci.yml` that runs on every push and pull request: checkout, set up Node 20 with npm cache, `npm ci`, `npm run check`, `npm test`, `npm run build`.

### 7. Docs
- Update `docs/STATUS.md`: mark prompt 01 as done (or partly done with reasons), list what was built, and record the results of the commands in the acceptance criteria below.
- Add any decisions you made to `docs/DECISIONS.md` (for example how headers were configured).
- Make sure this prompt is saved as `docs/prompts/01-scaffold.md`.
- Add a short `README.md`: what ToolShark is, requirements (Node 20+), how to run dev, build, serve, test.

## Acceptance criteria (all must be true)
1. `npm ci && npm run check && npm test && npm run build` passes with zero errors and zero warnings from `astro check`.
2. `dist/` contains 1 home page, 8 category pages and 57 tool pages (66 HTML pages plus 404). Print the count in your summary.
3. With `npm run serve` running, `curl -I http://localhost:4321/` shows both `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`. Paste that output into STATUS.md.
4. With `npm run dev` running, the same two headers are present.
5. No request goes to any external domain when loading any page (check the browser Network tab on the home page and one tool page).
6. Home search: typing "pdf" shows the PDF tools; typing "emi" shows the EMI calculator.
7. Every nav link and every card link works; no page returns 404 except a real unknown URL.
8. Layout is usable at 360px width (nav menu works, no horizontal scroll).
9. The `serve` output prints a Network URL, and the site opens from a phone on the same Wi-Fi using that URL. (If Windows Firewall asks, allow Node on private networks. If you can't test from a phone, say so in STATUS.md.)
10. Work is committed. Commit message: `chore: scaffold ToolShark v1 site with registry, pages, headers and CI`.

## Do NOT do in this task
- Do not implement any tool logic or tool UI.
- Do not add the shark mascot or animations.
- Do not add analytics, ads, fonts from Google, or any external script.
- Do not install tool libraries (pdf-lib, papaparse, etc.) yet.

When finished, print the summary required by AGENTS.md.
