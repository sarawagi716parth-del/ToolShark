# Backlog

Ideas and improvements that are NOT part of the current task. Anyone (human, Claude, Antigravity) can add here. Items get pulled into a build prompt only on purpose.

## Planned after v1 (ordered v1.1 / later)
1. Public hosting: Cloudflare Tunnel for fast testing, then Cloudflare Pages once a domain is chosen (set `site` in `astro.config.mjs`, make canonical URLs absolute, add `@astrojs/sitemap`, and add `Sitemap:` to `robots.txt`).
2. Video & audio category (Done in Prompt 09 via Mediabunny WebCodecs + lazy LAME WASM + gifenc; no `ffmpeg.wasm` GPL dependency). Next upgrades for Video & Audio:
   - Streaming outputs larger than available browser RAM using `StreamTarget` + File System Access API (`showSaveFilePicker`) with fallback.
   - Batch processing multiple video/audio clips with optional ZIP download.
   - LGPL-safe AAC fallback (e.g. WebAssembly FAAC or FDK-AAC) for Linux/headless browsers without native WebCodecs AAC encoding.
   - Subtitles burn-in for video conversion/compression.
3. `<SharkMascot />` component with idle, chasing, chomping, spitting, celebrating states, plus Turbo Mode toggle.
4. More calculators & focused tool upgrades: Indian cooking ingredients (atta, ghee, sooji, dal) once weights are verified, compound interest Years/Months toggle, interactive image resize cropping handles, `compress-pdf` grayscale target mode, owner-locked PDF editing (`@cantoo/pdf-lib`), user-password entry in `pdf-to-jpg`, long-tail calculators (freelance rate, payment fee, YouTube sponsorship, CGPA to percentage, sleep cycle, protein intake, working days excluding holidays), and long-tail SEO landing pages.
5. AI tools category.

## Ideas from builds
- `src/pages/[category]/[tool].astro` imports all 50 tool components. If it grows noticeably larger, split into one `<CategoryTools>` Astro component per category.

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
