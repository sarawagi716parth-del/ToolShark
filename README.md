# ToolShark

ToolShark is a privacy-first collection of **44 free, offline-capable web utilities** across **7 categories**. Every calculation, image conversion, and PDF operation runs locally inside your browser — no file uploads, no backend server, no analytics, and zero external runtime network requests.

> **100% private. Runs in your browser. Files never leave your device.**

## Tools (44 Live in v1.0.0)

### Finance (6)
- **EMI Calculator** (`/finance/emi-calculator/`)
- **Mortgage Calculator** (`/finance/mortgage-calculator/`)
- **Compound Interest Calculator** (`/finance/compound-interest-calculator/`)
- **Salary to Hourly Converter** (`/finance/salary-to-hourly/`)
- **Margin & Markup Calculator** (`/finance/margin-markup-calculator/`)
- **ROI Calculator** (`/finance/roi-calculator/`)

### Math & Statistics (6)
- **Percentage Calculator** (`/math/percentage-calculator/`)
- **Grade Calculator** (`/math/grade-calculator/`)
- **P-Value Calculator** (`/math/p-value-calculator/`)
- **Confidence Interval Calculator** (`/math/confidence-interval-calculator/`)
- **Significant Figures Calculator** (`/math/sig-fig-calculator/`)
- **Standard Deviation Calculator** (`/math/standard-deviation-calculator/`)

### Health & Fitness (5)
- **BMI Calculator** (`/health/bmi-calculator/`)
- **BMR Calculator** (`/health/bmr-calculator/`)
- **Calorie Calculator** (`/health/calorie-calculator/`)
- **Body Fat Calculator** (`/health/body-fat-calculator/`)
- **Due Date Calculator** (`/health/due-date-calculator/`)

### Everyday, Time & DIY (6)
- **Age Calculator** (`/everyday/age-calculator/`)
- **Date Difference Calculator** (`/everyday/date-difference-calculator/`)
- **Square Footage Calculator** (`/everyday/square-footage-calculator/`)
- **Paint Calculator** (`/everyday/paint-calculator/`)
- **Tile Calculator** (`/everyday/tile-calculator/`)
- **Cooking Converter** (`/everyday/cooking-converter/`)

### Developer & Text (9)
- **JSON Formatter & Validator** (`/developer/json-formatter/`)
- **CSV to JSON Converter** (`/developer/csv-to-json/`)
- **QR Code Generator** (`/developer/qr-code-generator/`)
- **Word Counter** (`/developer/word-counter/`)
- **Text Diff Checker** (`/developer/text-diff-checker/`)
- **Password Generator** (`/developer/password-generator/`)
- **Base64 Encoder & Decoder** (`/developer/base64-encoder-decoder/`)
- **Color Converter** (`/developer/color-converter/`)
- **PX to REM Converter** (`/developer/px-to-rem-converter/`)

### Image (5)
- **Image Compressor** (`/image/image-compressor/`)
- **Image Resizer** (`/image/image-resizer/`)
- **HEIC to JPG Converter** (`/image/heic-to-jpg/`)
- **Image Converter** (`/image/image-converter/`)
- **EXIF & GPS Metadata Remover** (`/image/exif-remover/`)

### PDF (7)
- **Compress PDF** (`/pdf/compress-pdf/`)
- **Merge PDF** (`/pdf/merge-pdf/`)
- **JPG to PDF** (`/pdf/jpg-to-pdf/`)
- **PDF to JPG / PNG** (`/pdf/pdf-to-jpg/`)
- **Split PDF** (`/pdf/split-pdf/`)
- **Rotate PDF** (`/pdf/rotate-pdf/`)
- **Sign PDF** (`/pdf/sign-pdf/`)

---

## Requirements

- **Node.js 24 LTS** (minimum `>=22.23.4`, see `.nvmrc`)
- **npm** (bundled with Node.js)

Check your installed Node version before setup:

```bash
node -v
```

---

## Host ToolShark from your PC (Local Wi-Fi / LAN)

You can serve the full static ToolShark site straight from your Windows PC so phones, tablets, and other computers on the **same Wi-Fi** can open it in their browser. Because all file processing happens client-side on each visitor's device, your PC only serves lightweight static files.

### 1. First-time setup

```bash
git clone <your-repo-url> ToolShark
cd ToolShark
npm ci
```

### 2. Build and start the LAN server

```bash
npm run start:lan
```

This runs `npm run build` (copying local PDF.js assets and generating third-party licence notices into `public/`) and starts Astro preview bound to all network interfaces (`astro preview --host --ignore-lock`).

Look for the **Network** address in the terminal output, for example:

```text
  ┃ Local    http://localhost:4321/
  ┃ Network  http://192.168.1.42:4321/
```

Open that `Network` URL (e.g. `http://192.168.1.42:4321/`) on any phone, laptop, or tablet connected to the same Wi-Fi.

Keep the terminal window open while devices are using the site. Press `Ctrl+C` in the terminal when you want to stop hosting.

### 3. Windows Firewall prompt

The first time Node listens on `--host`, Windows Defender Firewall may prompt you to allow `Node.js JavaScript Runtime`:

- Allow access on **Private networks** (home/office Wi-Fi).
- Leave **Public networks** unchecked.

### 4. Troubleshooting LAN access

- **Phone cannot reach the `Network` URL:**
  - Confirm your Windows Wi-Fi profile is set to **Private** (Settings → Network & internet → Wi-Fi → Network profile type → Private). Windows blocks inbound port `4321` when the network is marked **Public**.
  - Make sure both your PC and phone are on the same Wi-Fi band/SSID and **not** on a "Guest Wi-Fi" network (guest networks enable client/AP isolation).
  - Disconnect any active VPN on the PC or phone (or allow local LAN traffic in the VPN client).
  - Check Windows Defender Firewall inbound rules for `Node.js JavaScript Runtime` on Private networks.
- **Port `4321` is already in use:** Stop the older preview/dev server, or pass a different port via `npm run serve -- --port 4322 --ignore-lock`.
- **Why plain `http://` works on LAN:** Astro CSP intentionally omits `upgrade-insecure-requests` so plain `http://192.168.x.x:4321` works across LAN browsers without forcing HTTPS. (One browser note: `navigator.clipboard.writeText` in "Copy" buttons may require `localhost` or HTTPS in some mobile browsers if clipboard permissions are restricted on plain HTTP.)
- **Going public later:** Hosting publicly via Cloudflare Tunnel or Cloudflare Pages is tracked in `docs/BACKLOG.md` (`public/_headers` is already configured with ToolShark's security headers).

---

## Available Scripts

| Script | Purpose |
| --- | --- |
| `npm ci` | Clean install from `package-lock.json` |
| `npm run dev` | Start dev server on `http://localhost:4321` (runs `predev` asset/licence scripts) |
| `npm run check` | Run Astro & TypeScript strict diagnostics (`astro check`) |
| `npm test` | Run all Vitest unit tests (`src/**/*.test.ts`) |
| `npm run build` | Build production static site into `dist/` (54 HTML pages) |
| `npm run serve` | Preview built `dist/` on `--host` (`http://localhost:4321` + LAN) |
| `npm run start:lan` | Build `dist/` and start preview with `--host --ignore-lock` for LAN sharing |
| `npm run test:e2e` | Build `dist/` and run Playwright tests across Chromium Desktop, Mobile, Firefox, and WebKit |
| `npm run test:e2e:quick` | Run Playwright tests reusing an existing build |
| `npm run test:e2e:stress` | Repeat the Playwright suite 3× (`--repeat-each=3`) to catch flakiness |
| `npm run test:all` | Run `check`, `test`, and `test:e2e` sequentially |

---

## Testing Architecture

- **Unit tests (`npm test`):** Vitest tests live beside pure logic modules under `src/lib/` and `src/data/` (`62` files, `219` tests), covering edge cases (zero, negative, large values, EXIF/metadata stripping, PDF encryption handling, round-trips, and randomized property checks). E2E specs under `tests/e2e/` are excluded via `vitest.config.ts`.
- **End-to-end tests (`npm run test:e2e`):** Playwright tests live under `tests/e2e/` using synthetic offline fixtures in `tests/e2e/fixtures/` (generated cleanly by `tests/e2e/fixtures/generate-fixtures.mjs`).
  - `smoke.spec.ts` checks every live page loads cleanly (`200`), has no `NaN`/`Infinity`/`undefined` or horizontal overflow on `"abc"`, verifies CSP meta directives, and verifies `/licenses/`.
  - `a11y.spec.ts` runs `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) across all 54 built pages, active tool states, and keyboard/mobile navigation.
  - `links.spec.ts` crawls all reachable internal links and static assets from `/` and verifies HTTP `200`.
  - `build.spec.ts` asserts all 54 `dist/` pages have unique `<title>` and `<meta name="description">`, matching Open Graph tags, favicon links, `robots.txt`, and per-page direct `<script src>` weight `<= 350 KB`.
  - Feature & cross-browser specs (`calculators`, `developer`, `image`, `pdf`, `sign-touch`, `cross-browser`) run against Chromium Desktop (`1280×800`), Chromium Mobile (`360×800`), Firefox, and WebKit on isolated preview port `4322` while blocking all non-local network requests.

To install Playwright browsers on a fresh machine:

```bash
npx playwright install chromium
npx playwright install firefox webkit
```

---

## Project Structure

```text
├── public/                 # Static assets: _headers, favicons, robots.txt, OFL fonts, GPL notice
├── scripts/                # predev/prebuild helpers (PDF.js asset copier & third-party licence generator)
├── src/
│   ├── components/
│   │   ├── tools/          # React interactive UIs grouped by category (wrapped in ToolErrorBoundary)
│   │   └── ui/             # Shared inputs, FileDropzone, FileQueue, SortableFileList, PdfThumbnailGrid, ResultPanel
│   ├── data/               # Central tool registry & metadata (src/data/tools.ts) and toolGuides.ts
│   ├── layouts/            # BaseLayout.astro (navigation, footer, security/OG meta tags)
│   ├── lib/                # Pure TypeScript calculators, parsers, image/PDF processors & unit tests
│   ├── pages/              # Astro static routes (/, /[category]/, /[category]/[tool]/, /licenses/, /404)
│   ├── styles/             # Tailwind v4 global CSS & local signature font definitions
│   └── workers/            # Web Workers for sequential background image & PDF processing
├── tests/e2e/              # Playwright E2E suites and synthetic offline test fixtures
└── docs/                   # SPEC.md, STATUS.md, DECISIONS.md, BACKLOG.md, and prompt archive
```

---

## Open-Source Licences

ToolShark bundles all runtime dependencies locally. Visit `/licenses/` on the running site (or inspect generated `public/third-party-notices.txt` after `npm run build`) for full licence texts, including:

- **`heic-to`** (`LGPL-3.0`) + **`libheif`** (`LGPL-3.0`): loaded only on `/image/heic-to-jpg/` as an unmodified dynamic chunk; source repositories and `public/licenses/GPL-3.0.txt` are linked on `/licenses/`.
- **`Dancing Script`**, **`Great Vibes`**, **`Caveat`** (`SIL OFL 1.1`): bundled locally in `public/fonts/` alongside their `-OFL.txt` notices for `/pdf/sign-pdf/`.
- **`pdfjs-dist`** (`Apache-2.0`), **`pdf-lib`**, **`fflate`**, **`exifr`**, **`papaparse`**, **`qrcode`**, **`diff`**, and **`react`** (`MIT`).
