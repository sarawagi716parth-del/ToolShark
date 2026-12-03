# ToolShark v1 Spec

Read this file before every task. If a task prompt and this file disagree, stop and ask.

## 1. What v1 is

A barely functional but fully working version of ToolShark:
- 1 home page
- 8 category pages
- One page per tool, and every listed tool works end to end
- Runs and is hosted from the developer's own PC (localhost first, then other devices on the same Wi-Fi)

v1 is about working tools, not polish. Clean and usable is enough.

## 2. Out of scope for v1

Do not build these, even partly:
- Shark mascot and all animations, Turbo Mode, Productivity Pet
- AI tools (background remover, OCR, transcriber, etc.)
- Video & audio tools (planned for v1.1)
- PDF to DOCX and any other server-side tool
- User accounts, database, payments, ads, analytics
- Cloudflare Pages deployment, scaling, load testing
- Programmatic long-tail SEO pages (basic title and meta description per page is enough)

## 3. Hard rules

1. **Everything runs in the user's browser.** No file is ever uploaded anywhere. No backend.
2. **No runtime calls to outside servers.** No CDN script tags, no external fonts, no external APIs. Every library is installed through npm and bundled.
3. **Heavy work goes in a Web Worker** (PDF processing, image re-encoding, HEIC decoding) so the page never freezes.
4. **Pure logic is separated from UI.** Every calculation or conversion lives as a plain TypeScript function in `src/lib/` and has unit tests.
5. **All tools are listed in one registry file** (`src/data/tools.ts`). Home page, category pages and tool pages are all generated from it.

## 4. Tech stack (fixed, do not swap)

| Part | Choice | Why |
|---|---|---|
| Framework | Astro 7, static output | Fast, SEO friendly, one HTML page per tool |
| Interactive UI | React components as Astro islands | Tool forms need state |
| Language | TypeScript, strict mode | Catches bugs early |
| Styling | Tailwind CSS v4 via `@tailwindcss/vite` | Fast to build consistent UI |
| Unit tests | Vitest | Tests for `src/lib/` |
| Node | 24 LTS (minimum 22.23.4) | |
| CI | GitHub Actions | Runs check, test and build on every push |

## 5. Folder structure

```
toolshark/
  AGENTS.md
  docs/
    SPEC.md          (this file)
    STATUS.md        (what is done, in progress, broken)
    DECISIONS.md     (why things were chosen)
    BACKLOG.md       (ideas and improvements, not for now)
    prompts/         (copies of every build prompt, numbered)
  public/
    _headers         (Cloudflare headers, for later deployment)
  src/
    data/tools.ts    (the tool registry)
    layouts/         (BaseLayout with header, footer, nav)
    pages/
      index.astro
      [category]/index.astro
      [category]/[tool].astro
    components/
      ui/            (shared buttons, inputs, dropzone, result box)
      tools/<category>/<ToolName>.tsx
    lib/<category>/<tool>.ts          (pure logic)
    lib/<category>/<tool>.test.ts     (tests)
    workers/         (Web Workers for heavy tools)
  .github/workflows/ci.yml
```

## 6. URL map

- `/` home: hero line, search box that filters tools by name, grid of 8 category cards
- `/<category>/` category page: list of that category's tools as cards
- `/<category>/<tool>/` tool page: tool UI, short "how to use" text, list of related tools from the same category

Category slugs: `finance`, `math`, `health`, `everyday`, `converters`, `developer`, `image`, `pdf`

## 7. Security headers

Set these on the dev server, the preview server, and in `public/_headers`:

```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
```

v1 has no feature that strictly needs COOP/COEP, but setting them now means anything that breaks under them shows up immediately rather than in v1.1 (ffmpeg needs them). See DECISIONS.md D-004 about ads.

## 8. Tool list for v1 (57 tools)

Each tool has a slug, what it does, and the suggested library. "None" means plain TypeScript.

### 8.1 Finance (`finance`), 6 tools
| Slug | Does | Library |
|---|---|---|
| `emi-calculator` | Loan EMI from principal, annual rate, tenure (months or years). Shows EMI, total interest, total payment, and a yearly amortization table | None |
| `mortgage-calculator` | Home loan payment with down payment (amount or %), rate, term; amortization table | None |
| `compound-interest-calculator` | Final amount with principal, rate, years, compounding frequency, optional monthly contribution; year by year table | None |
| `salary-to-hourly` | Converts between annual, monthly, weekly, daily, hourly pay using hours per week and weeks per year | None |
| `margin-markup-calculator` | From cost and price (any two of cost, price, margin %, markup %) finds the rest | None |
| `roi-calculator` | ROI % and annualized ROI from amount invested, amount returned, time period | None |

### 8.2 Math & statistics (`math`), 6 tools
| Slug | Does | Library |
|---|---|---|
| `percentage-calculator` | Three modes: X% of Y, X is what % of Y, % change from X to Y | None |
| `grade-calculator` | Test grade % from correct and total; plus "what do I need on my final" mode | None |
| `p-value-calculator` | p-value from a z-score or t-score (with degrees of freedom), one or two tailed | None (implement normal and t distribution functions, tested against known tables) |
| `confidence-interval-calculator` | CI for a mean from mean, std dev, sample size, confidence level (90, 95, 99) | None |
| `sig-fig-calculator` | Counts significant figures and rounds a number to N sig figs | None |
| `standard-deviation-calculator` | From a pasted list of numbers: count, mean, median, sample and population std dev, variance | None |

### 8.3 Health & fitness (`health`), 5 tools
| Slug | Does | Library |
|---|---|---|
| `bmi-calculator` | BMI in metric or imperial, with category | None |
| `bmr-calculator` | BMR using Mifflin-St Jeor | None |
| `calorie-calculator` | TDEE from BMR and activity level, plus calorie targets for mild, normal and fast weight loss | None |
| `body-fat-calculator` | Body fat % using the US Navy method | None |
| `due-date-calculator` | Pregnancy due date from last period date (Naegele's rule), plus current week | None |

Every health page shows a short line: "For information only, not medical advice."

### 8.4 Everyday, time & DIY (`everyday`), 5 tools
| Slug | Does | Library |
|---|---|---|
| `age-calculator` | Exact age in years, months, days from birth date to today or a chosen date | None |
| `date-difference-calculator` | Days, weeks, months between two dates; option to count working days only (Mon to Fri) | None |
| `square-footage-calculator` | Area of rectangle, circle, triangle in sq ft and sq m | None |
| `paint-calculator` | Litres or gallons needed from wall size, doors, windows, coats | None |
| `tile-calculator` | Number of tiles from floor area, tile size, wastage % | None |

### 8.5 Unit & technical converters (`converters`), 9 tools
| Slug | Does | Library |
|---|---|---|
| `length-converter` | mm, cm, m, km, in, ft, yd, mi | None |
| `weight-converter` | mg, g, kg, tonne, oz, lb, stone | None |
| `temperature-converter` | C, F, K | None |
| `data-storage-converter` | bits to TB, both decimal (KB = 1000) and binary (KiB = 1024) | None |
| `color-converter` | HEX, RGB, HSL, OKLCH both ways, with a live colour swatch | None or `culori` |
| `px-to-rem-converter` | px to rem and rem to px with custom base size; px to vw with custom viewport width | None |
| `dpi-print-size-calculator` | Pixel size + DPI to print size in inches and cm, and the reverse | None |
| `cooking-converter` | Cups, tbsp, tsp to grams for a fixed list of common ingredients (flour, sugar, butter, rice, milk, water etc.) | None (ingredient density table in code) |
| `unit-converter` | One combined page linking to the four basic converters above with a quick converter | None |

### 8.6 Developer & text (`developer`), 10 tools
| Slug | Does | Library |
|---|---|---|
| `json-formatter` | Format, minify, validate JSON with clear error line number | None |
| `csv-to-json` | CSV to JSON and JSON to CSV | `papaparse` |
| `excel-to-json` | XLSX/XLS file to JSON (per sheet) | SheetJS (`xlsx`, install from the official SheetJS source, not the outdated npm copy) |
| `qr-code-generator` | Text or URL to QR code, size and colour options, download PNG and SVG | `qrcode` |
| `barcode-generator` | CODE128, EAN-13, UPC barcodes, download PNG and SVG | `jsbarcode` |
| `word-counter` | Words, characters (with and without spaces), sentences, paragraphs, reading time | None |
| `text-diff-checker` | Side by side or inline diff of two texts with highlights | `diff` |
| `password-generator` | Length, character sets, exclude similar characters; uses `crypto.getRandomValues` only | None |
| `base64-encoder-decoder` | Text and file to Base64 and back; handles Unicode correctly | None |
| `markdown-to-html` | Live preview and copyable HTML output, sanitised | `marked` + `dompurify` |

### 8.7 Image (`image`), 7 tools
All image tools: drag and drop or file picker, multiple files allowed, preview before and after, download single or all.

| Slug | Does | Library |
|---|---|---|
| `heic-to-jpg` | HEIC/HEIF to JPG or PNG | `heic2any` (in a worker if possible) |
| `image-converter` | Any of JPG, PNG, WebP, AVIF (where the browser can decode it) to JPG, PNG or WebP | Canvas API |
| `svg-to-png` | SVG to PNG at chosen scale or width | Canvas API |
| `image-to-ico` | PNG/JPG to .ico with 16, 32, 48, 64, 128, 256 sizes | None (write ICO bytes in code) |
| `exif-remover` | Shows EXIF/GPS data found, removes it, downloads clean image | `exifr` to read, Canvas re-encode to strip |
| `image-compressor` | Compress to a target size (20 KB, 50 KB, 100 KB, 200 KB or custom) by searching quality and, if needed, scaling down | `browser-image-compression` or Canvas with binary search |
| `image-resizer` | Resize by pixels or %, keep aspect ratio; presets for passport photo and signature (common Indian exam form sizes) | Canvas API |

### 8.8 PDF (`pdf`), 9 tools
All PDF tools: drag and drop, page thumbnails where useful, processing in a worker, download result.

| Slug | Does | Library |
|---|---|---|
| `merge-pdf` | Combine many PDFs, reorder files by drag | `pdf-lib` |
| `split-pdf` | Extract page ranges (e.g. 1-3, 5, 8-10) into one or many files | `pdf-lib` |
| `rotate-pdf` | Rotate all or selected pages | `pdf-lib` + `pdfjs-dist` thumbnails |
| `reorder-pdf` | Drag page thumbnails to reorder, delete pages | `pdf-lib` + `pdfjs-dist` |
| `pdf-to-jpg` | Each page to JPG or PNG at chosen quality/DPI, download as separate files | `pdfjs-dist` |
| `jpg-to-pdf` | Images to one PDF, page size A4/Letter/fit, orientation, margins | `pdf-lib` |
| `watermark-pdf` | Text watermark with size, opacity, rotation, position | `pdf-lib` |
| `sign-pdf` | Draw or type a signature, place it on a page, download | `pdf-lib` + `pdfjs-dist` |
| `compress-pdf` | **Build last, separate research task.** Real compression needs Ghostscript compiled to WASM. If no reliable package works under the headers in section 7, ship a "re-compress embedded images" approach and document the limitation | TBD |

Total: 6 + 6 + 5 + 5 + 9 + 10 + 7 + 9 = **57 tool pages**. If this list and `src/data/tools.ts` ever disagree, fix the registry to match this list and note it in STATUS.md.

## 9. Shared UX rules

- Mobile first, works at 360px width
- Every input has a label; everything works with keyboard only
- Calculators update results live as the user types; invalid input shows an inline message, never a crash or NaN
- File tools: show file type and size limits up front, reject wrong types with a clear message, warn above 100 MB
- Every result has a Copy or Download button
- A small footer badge on every page: "100% private. Runs in your browser. Files never leave your device."

## 10. Hosting from this PC

- Requires Node 24 LTS (minimum 22.23.4)
- `npm run dev` for development at `http://localhost:4321`
- `npm run build` then `npm run serve` to serve the built site, reachable from other devices on the same Wi-Fi at `http://<PC-IP>:4321`
- Public internet access (Cloudflare Tunnel) is a later step, not v1

## 11. Definition of done for any task

- `npm run check`, `npm test` and `npm run build` all pass with zero errors
- Every new function in `src/lib/` has tests, including edge cases
- Manually tested in the browser at desktop and 360px width
- `docs/STATUS.md` updated, `docs/DECISIONS.md` appended if a choice was made
- One commit per task with a clear message

## 12. Build order

| # | Prompt | Content |
|---|---|---|
| 01 | Scaffold | Project setup, layout, registry with all tools marked `coming-soon`, all pages generated, headers, local serving, CI, test setup |
| 02 | Finance + Math | 12 calculators |
| 03 | Health + Everyday | 10 calculators |
| 04 | Converters | 9 tools |
| 05 | Developer & text | 10 tools |
| 06 | Image | 7 tools + shared dropzone and worker setup |
| 07 | PDF (except compress) | 8 tools |
| 08 | Compress PDF | Research spike + implementation |
| 09 | v1 QA pass | Full test on desktop and phone over Wi-Fi, fix list |

After each prompt: push to GitHub, Claude reviews (clone, build, test, read the diff), then gives a fix prompt if needed before the next build prompt.
