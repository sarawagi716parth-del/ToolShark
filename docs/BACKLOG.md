# Backlog

Ideas and improvements that are NOT part of the current task. Anyone (human, Claude, Antigravity) can add here. Items get pulled into a build prompt only on purpose.

## Planned after v1
- v1.1: Video & audio category (ffmpeg.wasm)
- `<SharkMascot />` component with idle, chasing, chomping, spitting, celebrating states, plus Turbo Mode toggle
- AI tools category
- Public hosting via Cloudflare Tunnel, then Cloudflare Pages
- Long-tail SEO landing pages (e.g. "compress image to 50KB for exam form")
- Long-tail calculators from the strategy doc (freelance rate, payment fee, YouTube sponsorship, CGPA to percentage, sleep cycle, protein intake, working days excluding holidays)

## Ideas from builds
- When the domain is known: set `site` in `astro.config.mjs`, make canonical URLs absolute, add `@astrojs/sitemap` and the `Sitemap:` line in `robots.txt`.
- Canonical URLs are relative (`/finance/emi-calculator/`). Make them absolute once the production domain is known (set `site` in `astro.config.mjs`).
- Compound interest calculator only accepts whole years. Consider a Years/Months toggle.
- Add an interactive cropping UI with drag handles for the Image Resizer (v1 uses centre crop-to-fill).
- `src/pages/[category]/[tool].astro` imports every tool component (30 now, about 47 at the end of v1). If it gets hard to manage, split into one `<CategoryTools>` Astro component per category, each holding that category's imports and switch.
- Edit owner-locked PDFs (evaluate `@cantoo/pdf-lib` decryption support).
- Password entry for user-password PDFs in `pdf-to-jpg` (`pdf.js` supports passwords).
- `compress-pdf` target mode: optional 'Convert to grayscale' step for document scans, to get under small limits like 200 KB more often.
- Cooking converter: add Indian ingredients (atta, ghee, sooji, dal) once reliable weights are verified.

## Cut from v1 on 2026-12-04 (may return later)
- `length-converter`
- `weight-converter`
- `temperature-converter`
- `data-storage-converter`
- `unit-converter`
- `dpi-print-size-calculator`
- `excel-to-json`
- `barcode-generator`
- `markdown-to-html`
- `svg-to-png`
- `image-to-ico`
- `reorder-pdf`
- `watermark-pdf`
