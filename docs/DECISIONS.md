# Decisions log

Newest at the bottom. Each entry: ID, date, decision, why, what it affects.

## D-001 (2026-12-04) Workflow: planner, builder, reviewer loop
- Claude (Opus) plans and writes build prompts. Antigravity builds. Code goes to GitHub. Claude clones, builds, tests and reviews the diff, then writes a fix prompt if needed.
- Why: separate thinking from typing, and keep an independent reviewer.
- Shared context lives in this repo (`AGENTS.md`, `docs/`), not only inside prompts.

## D-002 (2026-12-04) v1 scope: 8 categories, no AI, no video/audio
- Categories: finance, math, health, everyday, converters, developer, image, pdf.
- Video & audio moves to v1.1 because ffmpeg.wasm is about 30 MB, slow, and the hardest to get right. AI tools are later.
- Why: get a working site with all light tools first.

## D-003 (2026-12-04) No shark animations in v1
- v1 is about working tools. The `<SharkMascot />` component comes after v1 works.

## D-004 (2026-12-04) Set COOP/COEP headers from day one
- `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` on all pages.
- Why: ffmpeg.wasm (v1.1) needs them. Turning them on now means anything that breaks under them shows up early.
- Known future conflict: ad scripts often break under `require-corp`. Before adding ads, decide between enabling COEP only on routes that need it, or using `credentialless`.
- Side effect: all libraries must be bundled locally, which SPEC rule 3.2 already requires.

## D-005 (2026-12-04) Stack: Astro + React islands + TypeScript + Tailwind + Vitest
- Why: static HTML page per tool (good for SEO and fast), React only where interaction is needed, easy to host as static files from a PC now and Cloudflare Pages later.

## D-006 (2026-12-04) Host from the developer's PC for v1
- Built site served locally, reachable on the same Wi-Fi. Public access via Cloudflare Tunnel is a later step.
- Why: v1 is about function, not scale. All processing is client-side, so the PC only serves static files.

## D-007 (2026-12-04) Compress PDF is built last as a research task
- Real PDF compression needs Ghostscript compiled to WASM, and package quality varies. It gets its own prompt (08) so it can't block the other PDF tools.

## D-008 (2026-12-04) Astro 7.4.14 + Tailwind v4 Vite plugin + Node 24 LTS
- Latest stable `astro` (`7.4.14`) requires `node >= 22.23.4`, and `@astrojs/tailwind` (`6.0.2`) only supports Astro `<=5` and Tailwind 3.
- Decision (approved by user): use Astro `7.4.14` with `@tailwindcss/vite` (`4.3.5`) + `@astrojs/react` (`7.1.9`), set `.nvmrc` to `24`, `"engines": { "node": ">=22.23.4" }`, and CI `node-version: 24`.
- Affects `package.json`, `.nvmrc`, `astro.config.mjs`, `src/styles/global.css`, `.github/workflows/ci.yml`, and `README.md`.

## D-009 (2026-12-04) Security headers configured on both Astro server and Vite preview
- Configured `Cross-Origin-Opener-Policy`, `Cross-Origin-Embedder-Policy`, `X-Content-Type-Options`, and `Referrer-Policy` in `astro.config.mjs` under both `server.headers` and `vite.preview.headers`, plus `public/_headers` for Cloudflare Pages format.
- Why: ensures both `npm run dev` and `npm run serve` (`astro preview --host`) emit identical isolation and security headers.
- Affects `astro.config.mjs` and `public/_headers`.

## D-010 (2026-12-04) Client-side tool search and category-level health disclaimer
- `src/components/ui/ToolSearch.tsx` is a React island (`client:load`) that splits the query on whitespace and matches all tokens case-insensitively against `tool.name` and `tool.keywords`, rendering nothing extra when empty.
- Health disclaimer ("For information only, not medical advice.") is rendered conditionally via `category.slug === 'health'` in `[category]/index.astro` and `[category]/[tool].astro` rather than per-tool flags.
- Affects `src/components/ui/ToolSearch.tsx`, `src/pages/[category]/index.astro`, and `src/pages/[category]/[tool].astro`.

## D-011 (2026-12-04) Normal and Student-t distribution algorithms
- Implemented `normalCdf(z)` using W. J. Cody's rational Chebyshev approximation for `erfc`, accurate to ~1e-15 without external dependencies.
- Implemented `studentTCdf(t, df)` using Lanczos `logGamma` plus the regularized incomplete beta function via modified Lentz's continued fraction, and `studentTInv(p, df)` via bracketed 80-step bisection.
- Affects `src/lib/math/distributions.ts`, `p-value-calculator.ts`, and `confidence-interval-calculator.ts`.

## D-012 (2026-12-04) Exponential-shift rounding and string-based sig-fig formatting
- `roundTo` in `src/lib/shared/number.ts` splits `Math.abs(value).toExponential()` and shifts decimal exponents before `Math.round` so half-way values like `1.005` round cleanly half away from zero (`1.01`) without binary float noise.
- `roundToSigFigs` in `src/lib/math/sig-fig-calculator.ts` formats decimal strings explicitly instead of `Number.prototype.toPrecision`, so values like `123456` rounded to 3 sig figs return `"123000"` rather than `"1.23e+5"`.
- Affects `src/lib/shared/number.ts` and `src/lib/math/sig-fig-calculator.ts`.

## D-013 (2026-12-04) Timezone-independent calendar dates and shared DateField
- `src/lib/shared/dates.ts` represents dates as plain `{ year, month, day }` calendar objects (`CalendarDate`) and performs all day arithmetic (`addDays`, `daysBetween`, `dayOfWeek`) using UTC-only `Date` methods (`setUTCFullYear`, `getUTC*`), never parsing ISO strings into local time.
- Functions needing "today" (`calculateDueDate`, `calculateAge`) accept `today`/`asOfDate` explicitly as parameters; UI components (`DueDateCalculator`, `AgeCalculator`) synchronize the current local calendar date inside `useEffect` after mount to avoid SSR/client hydration mismatches across dates/timezones.
- Added `src/components/ui/DateField.tsx` for native `<input type="date">` inputs following `NumberField`'s label, help, and error pattern.
- Affects `src/lib/shared/dates.ts`, `src/components/ui/DateField.tsx`, `src/lib/health/due-date-calculator.ts`, and `src/lib/everyday/*`.

## D-014 (2026-12-04) Trimmed v1 from 57 to 44 tools, 8 to 7 categories
- Trimmed v1 from 57 to 44 tools and from 8 to 7 categories (`converters` removed).
- Why: basic unit converters are answered directly in Google search results and bring little traffic; several other tools (`excel-to-json`, `barcode-generator`, `markdown-to-html`, `svg-to-png`, `image-to-ico`, `reorder-pdf`, `watermark-pdf`) have small audiences. Effort moves to image and PDF tools, which have the highest search demand and match ToolShark's privacy edge. Image and PDF now come before developer tools in the build order. `color-converter` and `px-to-rem-converter` moved to `developer`; `cooking-converter` moved to `everyday`.
- Note: `SPEC.md` references `D-013` for this trim; recorded here as `D-014` because `D-013` was already assigned to calendar date handling in Prompt 03.
- Affects `src/data/tools.ts`, `src/data/tools.test.ts`, `docs/BACKLOG.md`, and `docs/STATUS.md`.

## D-015 (2026-12-04) Shared image worker, fflate ZIP, heic-to, and exifr choices
- **Worker design:** `src/lib/image/imageProcessor.ts` holds the shared decode/draw/encode implementation (`createImageBitmap(..., { imageOrientation: 'from-image' })` + `OffscreenCanvas` with main-thread `<canvas>` fallback), called sequentially by `src/lib/image/workerClient.ts` through `src/workers/image.worker.ts` so batches process one image at a time and always call `bitmap.close()`.
- **ZIP creation:** `src/lib/shared/files.ts` uses `fflate`'s `zipSync` with automatic `-2`, `-3` filename deduplication.
- **HEIC conversion:** Used `heic-to` (bundles `libheif` WASM and its own internal Blob Web Worker with zero external CDN calls) loaded dynamically via `import('heic-to')` inside `HeicToJpg.tsx` so non-HEIC pages never download it.
- **EXIF inspection & lossless strip:** Used `exifr` with `translateValues: false` (reading raw `ArrayBuffer`) so numeric `Orientation` values (such as `1` vs rotated `6`) are preserved accurately; `stripJpegMetadata` and `stripPngMetadata` strip metadata segments/chunks losslessly when orientation is normal (`1`), and re-encode via `imageProcessor` when orientation is non-1.
- Affects `src/lib/shared/files.ts`, `src/lib/image/*`, `src/workers/image.worker.ts`, and `src/components/tools/image/*`.

## D-016 (2026-12-04) PDF library, local pdf.js assets, transferable PDF worker, and 16 MP cap
- **`pdf-lib` vs `@cantoo/pdf-lib`:** Chose upstream `pdf-lib` (`^1.17.1`); no blocking bugs appeared across merging, page extraction, lossless rotation, metadata sanitization, image embedding, or encrypted-PDF detection (`EncryptedPDFError`). Encrypted PDFs are explicitly rejected with `"This PDF is password-protected. Remove the password first, then try again."` and `ignoreEncryption: true` is never passed.
- **Local `pdf.js` assets (zero CDN fetches):** Installed `pdfjs-dist` (`^6.5.438`), pointed `GlobalWorkerOptions.workerSrc` at `new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url)`, and added `scripts/copy-pdfjs-assets.mjs` (invoked by `predev` and `prebuild`) to copy `cmaps/`, `standard_fonts/`, `wasm/`, and `iccs/` into `public/pdfjs/` (gitignored). `openPdfJsDocument` passes `/pdfjs/...` URLs for all four asset sets so nothing calls an external server.
- **Transferable sequential PDF worker:** `src/workers/pdf.worker.ts` + `src/lib/pdf/pdfWorkerClient.ts` run `merge`, `extract`, `splitGroups`, `rotate`, and `imagesToPdf` sequentially (one job at a time), transferring request and result `ArrayBuffer`s without copying memory and terminating the worker on crash.
- **Lazy thumbnails & 16 MP render cap:** `PdfThumbnailGrid` uses `IntersectionObserver` to render visible page thumbnails sequentially into a single reused scratch `<canvas>` converted to lightweight `Blob` thumbnails (`canvas.width = 0; canvas.height = 0` after each page) and destroys the pdf.js document on unmount. `PdfToJpg` uses `computeRenderScale` capped at `16,000,000` pixels so high-DPI large-format pages do not crash mobile Safari/iOS canvases.
- **Shared list UI addition:** Added `src/components/ui/SortableFileList.tsx` and `triggerBlobDownload` in `src/lib/shared/files.ts` so drag-and-drop plus accessible `Up`/`Down` reordering and downloads are shared across `MergePdf` and `JpgToPdf`.
- Affects `scripts/copy-pdfjs-assets.mjs`, `src/lib/pdf/*`, `src/workers/pdf.worker.ts`, `src/components/ui/PdfThumbnailGrid.tsx`, `src/components/ui/SortableFileList.tsx`, and `src/components/tools/pdf/*`.

## D-017 (2026-12-04) AGPL-free PDF compression, local OFL signature fonts, and page-rotation coordinates
- `compress-pdf` uses in-browser image re-compression with `pdf-lib` (`OffscreenCanvas` stepped halving + `fflate` PNG-predictor inflation for `/FlateDecode`), not Ghostscript or MuPDF. Why: both are AGPL-licensed, which could require open-sourcing ToolShark and conflicts with a paid tier. Trade-off: text-heavy PDFs shrink less. Revisit only with a non-AGPL option.
- **ColorSpace matching:** When `OffscreenCanvas` produces 3-channel YCbCr JPEGs (`SOF.Nf = 3`), `/ColorSpace` is written as `/DeviceRGB` (with equal grayscale RGB channels preserving visual monochrome) so strict viewers (PDFium/Preview/Poppler) never encounter a 1-vs-3 channel mismatch; 1-channel codec outputs map to `/DeviceGray`.
- **Local handwriting fonts (`sign-pdf`):** Served 3 SIL Open Font License (`OFL-1.1`) `.woff2` fonts (`Dancing Script` 700, `Great Vibes` 400, `Caveat` 700) locally from `public/fonts/` alongside their `*-OFL.txt` license files and `src/styles/signatureFonts.css` (imported only on `SignPdf`), avoiding any runtime font CDN calls.
- **Screen-to-PDF coordinate transform:** `src/lib/pdf/sign/coords.ts` (`screenRectToPdf`) converts CSS pixels (`top-left` origin, divided by active `renderScale`) using each page's `getCropBox()` origin/size (falling back to `MediaBox`) and `/Rotate` (`0`, `90`, `180`, `270`), passing the matching `degrees(rotate)` to `pdf-lib` `page.drawImage` / `page.drawText` so signatures and dates appear upright in the exact visual spot regardless of page orientation.
- Affects `docs/SPEC.md`, `public/fonts/*`, `src/styles/signatureFonts.css`, `src/lib/pdf/compress/*`, `src/lib/pdf/sign/*`, `src/components/tools/pdf/CompressPdf.tsx`, `SignatureCreator.tsx`, and `SignPdf.tsx`.

## D-018 (2026-12-04) Third-party licence notices, LGPL-3.0 handling for heic-to, and owner-locked detection
- **Generated runtime licence bundle:** Added `scripts/generate-third-party-notices.mjs` (invoked from `predev` and `prebuild`) to recursively collect all production `dependencies` excluding build-only tools (`astro`, `@astrojs/react`, `@tailwindcss/vite`, `tailwindcss`) and write gitignored `public/third-party-notices.txt` with version, licence, repository URL, and full LICENSE/NOTICE text.
- **LGPL-3.0 compliance (`heic-to` & `libheif`):** `heic-to` (`1.6.7`, LGPL-3.0, bundling `libheif` + HEVC decoder) remains a separate lazy-loaded, unmodified dynamic chunk imported only on `/image/heic-to-jpg/`. Added `/licenses/` (`src/pages/licenses.astro`, linked from `BaseLayout` footer) linking to `/third-party-notices.txt`, static `public/licenses/GPL-3.0.txt`, the three SIL OFL signature font notices, and upstream GitHub source repositories (`hoppergee/heic-to/tree/v1.6.7` and `strukturag/libheif`).
- **Owner-locked PDF distinction:** When `pdf-lib` rejects an encrypted PDF, `src/lib/pdf/pdfLockMessage.ts` lazily checks via `pdf.js` only on that error path whether the document opens with an empty password, directing owner-locked PDFs cleanly to `/pdf/pdf-to-jpg/`.
- Affects `scripts/generate-third-party-notices.mjs`, `public/licenses/GPL-3.0.txt`, `src/pages/licenses.astro`, `src/layouts/BaseLayout.astro`, `src/lib/pdf/pdfLockMessage.ts`, and `src/components/ui/PdfErrorAlert.tsx`.

## D-019 (2026-12-04) Playwright E2E suite replaces browser-subagent file uploads
- Added `@playwright/test` (`devDependency` only) and E2E suites in `tests/e2e/` (`smoke`, `calculators`, `image`, `pdf`, `sign-touch`) backed by committed test fixtures in `tests/e2e/fixtures/`.
- Why: Antigravity requires user approval for every browser-subagent file upload even in Turbo mode, causing constant manual clicks. Playwright sets input files directly from the terminal without upload prompts, eliminates manual uploads, provides repeatable regression checks, and runs in CI on GitHub Actions.
- **Port & test-runner separation:** Configured Playwright on `http://localhost:4322` (keeping `4321` free for manual `dev`/`serve`), added `vitest.config.ts` excluding `tests/e2e/**` from `npm test`, and excluded `playwright-report/` and `test-results/` in `.gitignore` and `tsconfig.json`.
- **Island hydration guard:** Astro `client:load` React islands hydrate asynchronously after initial document `load`; `tests/e2e/helpers/files.ts` waits for `networkidle` and two animation frames before `setInputFiles` so React's `onChange` handler is always attached.
- Affects `playwright.config.ts`, `vitest.config.ts`, `tsconfig.json`, `package.json`, `.gitignore`, `.github/workflows/ci.yml`, `tests/e2e/*`, `AGENTS.md`, and `docs/SPEC.md`.

## D-020 (2026-12-04) Developer & text tools and cooking converter implementation choices
- **Custom JSON parser (`src/lib/developer/json/parse.ts`):** Avoided `JSON.parse` so 64-bit / arbitrary-precision numeric literals (`12345678901234567890`), trailing decimal zeros (`1.50`), key insertion order, and duplicate keys are preserved cleanly while reporting exact `line, column` syntax errors.
- **Custom CSV type coercion & formula protection (`src/lib/developer/csv-to-json.ts`):** Used `papaparse` without `dynamicTyping` so leading-zero phone/ID strings (`007`, `09876543210`) and integers above `Number.MAX_SAFE_INTEGER` stay strings. Enabled formula protection (`'` prefix on string cells starting with `=`, `+`, `-`, `@`, `\t`, `\r`) by default in JSON-to-CSV export.
- **UPI payment QR tab (`src/lib/developer/qr-code-generator.ts`):** Added a UPI payment tab alongside Text/URL, Wi-Fi, and Contact because generating merchant/peer `upi://pay` QRs offline is a high-frequency local need in India; ToolShark strictly encodes the URI client-side and never touches payments.
- **In-house sRGB ⇄ OKLab ⇄ OKLCH math (`src/lib/developer/color.ts`):** Implemented Björn Ottosson's OKLab matrices and WCAG 2.x contrast calculations directly without adding an external colour library.
- **King Arthur ingredient weight chart (`src/lib/everyday/cooking-converter.ts`):** Standardized densities against grams per US cup (`236.588 mL`) from King Arthur Baking weights (converting internally via g/mL for US and 250 mL Metric cups).
- Affects `src/lib/developer/*`, `src/lib/everyday/cooking-converter.ts`, `src/lib/shared/download.ts`, `src/components/ui/CopyButton.tsx`, `src/components/ui/TextAreaField.tsx`, `src/components/tools/developer/*`, `src/components/tools/everyday/CookingConverter.tsx`, `src/data/tools.ts`, and `src/pages/[category]/[tool].astro`.

## D-021 (2026-12-04) Strict CSP via Astro `security.csp`, `heic-to/csp`, and per-island `ToolErrorBoundary`
- **Content Security Policy:** Enabled Astro 7's `security.csp` (`default-src 'self'`, `script-src 'self' 'wasm-unsafe-eval'` plus Astro's auto-hashed island scripts, `style-src 'self' 'unsafe-inline'`, `worker-src 'self' blob:`, `img-src 'self' blob: data:`, `font-src 'self'`, `connect-src 'self' blob: data:`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, without `upgrade-insecure-requests` or `'unsafe-eval'`). Added `X-Frame-Options: DENY` and `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()` to `astro.config.mjs` and `public/_headers`.
- **No-inline layout script & style choice:** Removed `is:inline` from the mobile menu script in `BaseLayout.astro` so Astro bundles it as an external module script. Kept `'unsafe-inline'` on `style-src` rather than tightening to hashes so Tailwind/React inline `style={...}` props (signature pad positioning, color swatches, progress bars) work reliably; revisited only if inline styles are replaced.
- **CSP-safe HEIC & PDF.js:** Switched `HeicToJpg.tsx` to `heic-to/csp` (removes dynamic `eval()`/`new Function()` calls in the libheif worker bundle). Confirmed `pdfjs-dist@6.5.438` removed `isEvalSupported` from `DocumentInitParameters` and runs cleanly without `'unsafe-eval'`.
- **Error boundary placement & accessibility polish:** Wrapped all 44 tool components via `withToolErrorBoundary` (`src/components/ui/ToolErrorBoundary.tsx`) instead of a single page wrapper because Astro `<slot>` islands isolate React component trees (`componentDidCatch` cannot cross independent Astro island roots). Updated primary white-text `bg-sky-600` buttons to `bg-sky-700` for WCAG 2.1 AA contrast (>= 4.5:1), fixed `FileDropzone` nested interactive input/ARIA naming + <= 10 MB memory materialization, added main-thread `<img>` decode fallback for WebKit `createImageBitmap(Blob)` worker failures, and updated `CopyButton` ARIA labelling.
- **Playwright cross-browser & test routing:** Matched Playwright's external-request route guard to `/^https?:/i` (so `blob:` URLs in WebKit are not intercepted while all HTTP(S) and `request` URLs remain verified), added `requestfailed`/`>= 400` checks, and buffered fixture uploads on `webkit` to work around WinCairo's native disk-path `File` IPC defect.
- Affects `astro.config.mjs`, `public/_headers`, `src/layouts/BaseLayout.astro`, `src/components/ui/ToolErrorBoundary.tsx`, `src/components/ui/FileDropzone.tsx`, `src/components/ui/CopyButton.tsx`, `src/components/ui/SortableFileList.tsx`, all 44 tool components, `src/lib/image/*`, `tests/e2e/a11y.spec.ts`, `tests/e2e/links.spec.ts`, `tests/e2e/cross-browser.spec.ts`, `tests/e2e/smoke.spec.ts`, `tests/e2e/helpers/*`, and `playwright.config.ts`.

## D-022 (2026-12-05) Video & Audio category powered by Mediabunny, @mediabunny/mp3-encoder (LGPL LAME), and gifenc
- **Engine (`mediabunny` 1.66.5, MPL-2.0):** Chose Mediabunny over `ffmpeg.wasm` for all Video & Audio tools (`video-compressor`, `video-to-mp3`, `video-converter`, `video-trimmer`, `video-to-gif`, `audio-converter`). Standard `ffmpeg.wasm` builds bundle GPL x264/x265 encoders (incompatible with a proprietary/paid tier and forcing full-site open-sourcing) and run roughly 60× slower in pure WebAssembly software decode/encode. Mediabunny uses the browser's hardware-accelerated WebCodecs APIs while remaining unmodified under MPL-2.0 (requiring modified MPL files to stay open, none of which we alter).
- **Lazy MP3 encoding (`@mediabunny/mp3-encoder` 1.66.5, MPL-2.0 wrapping LGPL-2.0 LAME WASM):** Browsers lack built-in WebCodecs MP3 encoding, so MP3 output registers `@mediabunny/mp3-encoder` lazily via dynamic `import()` only when MP3 output is needed (including Video Compressor fallback when AAC encoding is absent). Extended `scripts/generate-third-party-notices.mjs` to collect nested `licenses/` directories so `licenses/lame/LICENSE` and `licenses/lame/COPYING` flow automatically into `public/third-party-notices.txt`, and documented the LAME LGPL-2.0 + Mediabunny v1.66.5 sources on `/licenses/`.
- **GIF encoding (`gifenc` 1.0.3, MIT):** Used Mediabunny `CanvasSink` to sample exact timestamps plus lazy-imported `gifenc` for 256-colour quantized looping GIF89a generation.
- **Audio capability plan & no-silent-drop guard (`src/lib/media/audioPlan.ts`):** `canEncodeAudio('aac')` varies by OS/build (false on Linux CI Chromium, true on Windows Chrome), and Mediabunny `Conversion.init()` can succeed with `isValid === true` while silently listing dropped tracks in `discardedTracks`. `selectMp4AudioPlan` picks `aac` -> MP4-compatible `copy` -> `mp3` (LAME fallback) -> `none`, and `validateConversionResult` inspects `discardedTracks` and required tracks before `execute()`, surfacing explicit user messages + reason codes instead of silent soundless outputs.
- **Stream-copy vs re-encode reporting & CSP update (`media-src`):** Implemented deterministic unit-tested `inferReEncodedFlags` (derived from `ConversionVideoOptions`/`ConversionAudioOptions` transforms and output container support) rather than reading undocumented Mediabunny internal properties, and added `media-src 'self' blob:` to `security.csp.directives` in `astro.config.mjs` for `<video>`/`<audio>` `blob:` trim previews.
- **Worker design (`src/workers/media.worker.ts` & `src/lib/media/mediaWorkerClient.ts`):** Single shared worker running sequentially with `AbortController` cancellation, transferable zero-copy `ArrayBuffer` output posting, crash recovery, and main-thread fallback when dedicated `Worker` creation fails.
- Affects `astro.config.mjs`, `scripts/generate-third-party-notices.mjs`, `src/pages/licenses.astro`, `src/types/gifenc.d.ts`, `src/lib/media/*`, `src/workers/media.worker.ts`, `src/components/ui/Media*.tsx`, `src/components/tools/video/*`, `src/data/tools.ts`, `src/data/toolGuides.ts`, and `src/pages/[category]/[tool].astro`.
