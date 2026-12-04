# Status

Last updated: 2026-12-04 by Antigravity (Prompt 05)

## Current phase
v1, Prompt 05 (PDF part 1) complete. `32` live tools across Finance, Math, Health, Everyday, Image, and PDF; `12` remaining `coming-soon`.

## Build prompts
| # | Prompt | Status |
|---|---|---|
| 01 | Scaffold | Done (phone Wi-Fi test not run from agent; Network URLs printed) |
| 02 | Finance + Math | Done |
| 02a | Review fixes | Done |
| 03 | Health + Everyday | Done |
| 04 | Trim + Image | Done (C3 real `.heic` conversion skipped — no `.heic` sample file available) |
| 04a | Review fixes | Done |
| 05 | PDF part 1 | Done |
| 06 | PDF part 2 | Not started |
| 07 | Developer & text + cooking | Not started |
| 08 | v1 QA pass | Not started |

## What was built (Prompt 04)
- **Registry trim (Part A, `c78111c`):** Removed `converters` category and 13 cut tools; moved `color-converter` & `px-to-rem-converter` to `developer` and `cooking-converter` to `everyday` (`7` categories, `44` tools, `53` built pages).
- **Shared file-handling & worker (Part B):**
  - `src/lib/shared/files.ts` (`formatBytes`, `percentSaved`, `renameWithExtension`, `makeZip` via `fflate`) + unit tests.
  - `src/components/ui/FileDropzone.tsx` (drag-and-drop, file picker, clipboard paste, type/count validation, `>50 MB` warning, keyboard support) & `src/components/ui/FileQueue.tsx` + `src/components/ui/useFileQueue.ts` (thumbnails, status badges, % saved, single/ZIP download, automatic `URL.revokeObjectURL` cleanup).
  - `src/lib/image/imageProcessor.ts`, `src/workers/image.worker.ts`, and `src/lib/image/workerClient.ts` (sequential worker processing with `createImageBitmap({ imageOrientation: 'from-image' })`, `OffscreenCanvas`, `bitmap.close()`, and main-thread `<canvas>` fallback).
- **5 Image tools (Parts C & D):**
  - `image-compressor` (`src/lib/image/targetSize.ts` + tests, `ImageCompressor.tsx`)
  - `image-resizer` (`src/lib/image/resizeMath.ts` + tests, `ImageResizer.tsx`, reuses `findTargetSizeParams`)
  - `heic-to-jpg` (`HeicToJpg.tsx`, lazy dynamic `import('heic-to')`)
  - `image-converter` (`ImageConverter.tsx`, AVIF capability check, white fill for JPG)
  - `exif-remover` (`src/lib/image/stripMetadata.ts`, `src/lib/image/exifMetadata.ts` + tests, `ExifRemover.tsx`, lossless JPEG/PNG stripping or orientation-aware re-encode + `exifr` re-check)
  - Updated `src/data/toolGuides.ts` and `src/pages/[category]/[tool].astro` with "Good to know" sections.

## Verification results (Prompt 04)
- `npm run check`: passed (`118 files`, `0 errors`, `0 warnings`, `0 hints`).
- `npm test`: passed (`Test Files  33 passed (33)` | `Tests  119 passed (119)`).
- `npm run build`: passed (`53 page(s) built`).
- Browser QA on `http://localhost:4321/` (`npm run serve`) at `1280x800` and `360x740` (0 console errors, 0 external network requests):
  - Trimmed site check: 7 categories, 7 header nav links, `/converters/` returns `404`, `"cooking"` search shows `Cooking Converter`, `"length"`/`"barcode"`/`"converters"` return 0 matches, `/image/` shows 0 "Coming soon" badges.
  - `image-compressor` (`4,728,033`-byte `2400x1800` JPEG):
    - **50 KB preset:** `47.4 KB` (`47,380` bytes <= 50,000), `1251 x 938 px`.
    - **20 KB preset:** `19.5 KB` (`19,511` bytes <= 20,000), `791 x 593 px`.
    - **10-photo batch (`batch-01.jpg`..`batch-10.jpg`) at 50 KB:** page scrolling stayed responsive while processing; `"Download all (10 ZIP)"` produced `toolshark-compressed-images.zip` (`468,192` bytes).
    - Rejected unsupported `.heic` file cleanly; 360px layout had no horizontal overflow.
  - `image-resizer` (`Exam form photo` `200 x 230 px` + max `50` KB on `large-photo.jpg`): output `200 x 230 px`, `31.5 KB` (`31,493` bytes <= 50,000).
  - `exif-remover` (`gps-photo.jpg` with Make/Model/Date/Software/Orientation=1/GPS): displayed `"This photo contains your location."`, GPS `37.7749, -122.4194`, Camera `ToolSharkCam TS-100`, stripped losslessly, and re-read `"Cleaned: No metadata found"`.
  - `image-converter` (`sample-alpha.png` `939 B` -> WebP): `698 B` (`25.7% saved`), `200 x 200 px`.
  - `heic-to-jpg`: verified `heic-to` did not load on initial page load and loaded locally only after adding a file; invalid `fake.heic` showed `'"fake.heic" is not a valid HEIC/HEIF file.'`. **Real `.heic` photo conversion was NOT tested** because no genuine `.heic` sample file was available in this environment.

## Verification results (Prompt 04a)
- `npm run check`: passed (`118 files`, `0 errors`, `0 warnings`, `0 hints`).
- `npm test`: passed (`Test Files  33 passed (33)` | `Tests  124 passed (124)`), including new tests for trailing-data/EOI scan walking, inter-scan marker payloads containing `FF D9`, `MPF\0` vs `ICC_PROFILE\0` APP2 segments, `computeDownscaleSteps`, and `outputFilename`.
- `npm run build`: passed (`53 page(s) built`).
- Browser QA on `http://localhost:4321/` (`npm run serve`) at `1280x800` and `360x740` (0 console errors, 0 failed requests, 0 external network requests; no horizontal overflow at `360x740` on tested image pages):
  - `exif-remover` (`motion.jpg`, 17,971-byte 640x480 JPEG with EXIF GPS/camera tags + 5,500-byte trailer containing `©xyz+28.6000+077.2000/` after EOI): pre-cleaning summary showed `Extra embedded data: 5.4 KB`, GPS `37.7749, -122.4194`, Camera `ToolSharkCam TS-100`; post-clean reported `"Cleaned: No metadata found"` and `"Also removed 5.4 KB of extra data hidden after the image (for example a motion photo video or extra pictures)."`; downloaded `motion-clean.jpg` measured `12,197` bytes, ended cleanly with EOI `FF D9` (`a0 3f ff d9`), contained zero trailer/EXIF bytes (`+28.6000`, `©xyz`, `ToolSharkCam` absent), and decoded cleanly as a 640x480 JPEG.
  - `image-compressor`:
    - `gps-photo.jpg` (12,471 bytes) at `50 KB` preset showed `"Already under 50 KB (metadata removed)"` and produced `gps-photo-50kb.jpg` (`12,197` bytes, ending `a0 3f ff d9`, camera/EXIF stripped).
    - 10-photo batch (`batch-01.jpg`..`batch-10.jpg`, ~4.73 MB 2400x1800 JPEGs) at `50 KB` preset stayed responsive while scrolling mid-batch (`window.scrollBy(0, 300)` shifted element position cleanly) and completed all 10 outputs (`batch-01-50kb.jpg` etc., `49,087` bytes each, `1251 x 938 px`).
  - `image-resizer` (`signature-large.jpg`, 2000x860 white background with dark diagonal/curved signature strokes, using `"Exam form signature"` `140 x 60 px` preset): produced `signature-large-140x60.jpg` (`2,427` bytes, `140 x 60 px`); inspecting both the page preview and downloaded JPEG showed smooth, continuous, anti-aliased dark curves and an unbroken baseline without jagged stair-stepping or dropped thin strokes.
  - `image-converter` (`gps-photo.jpg` -> JPG): produced `gps-photo-converted.jpg` (`9.8 KB`, `640 x 480 px`).

## What was built (Prompt 05)
- **Shared PDF modules (`src/lib/pdf/` & `src/workers/pdf.worker.ts`):**
  - `pageRanges.ts` (`parsePageRanges`, `parseRangeGroups`, `formatPageSelection` + tests)
  - `loadPdf.ts` (`loadPdfDocument` with `EncryptedPDFError` & invalid-PDF detection, `sanitizePdfMetadata`, `saveCleanPdf`, `validatePdfFileSizes` enforcing 200 MB/file and 500 MB total + tests)
  - `pdfProcessor.ts`, `src/workers/pdf.worker.ts`, and `pdfWorkerClient.ts` (sequential transferable `ArrayBuffer` worker with `terminate()` on crash)
  - `pdfjs.ts` & `scripts/copy-pdfjs-assets.mjs` (`cmaps/`, `standard_fonts/`, `wasm/`, `iccs/` copied to gitignored `public/pdfjs/` on `predev`/`prebuild`)
  - Pure modules with unit tests: `merge.ts`, `imagesToPdf.ts`, `preparePdfImage.ts`, `renderScale.ts` (16 MP cap), `split.ts`, `rotate.ts`
- **Shared UI:** `src/components/ui/PdfThumbnailGrid.tsx` (`IntersectionObserver` lazy sequential rendering with single scratch canvas and `loadingTask.destroy()` cleanup on unmount) and `src/components/ui/SortableFileList.tsx` (drag-and-drop plus accessible `Up`/`Down` buttons)
- **5 live PDF tools (`src/components/tools/pdf/`):** `MergePdf.tsx`, `JpgToPdf.tsx`, `PdfToJpg.tsx`, `SplitPdf.tsx`, `RotatePdf.tsx`, wired into `[category]/[tool].astro` and `src/data/toolGuides.ts`.

## Verification results (Prompt 05)
- `npm run check`: passed (`145 files`, `0 errors`, `0 warnings`, `0 hints`).
- `npm test`: passed (`Test Files  40 passed (40)` | `Tests  150 passed (150)`).
- `npm run build`: passed (`53 page(s) built`).
- Browser QA on `http://localhost:4321/` (`npm run serve`) at `1280x800` and `360x740` (0 console errors, 0 failed requests, 0 external network requests across all PDF pages; `pdfjs`/`pdf-lib` bundles verified absent from `/` and `/finance/emi-calculator/`; no horizontal overflow at `360x740` including Up/Down reorder buttons):
  - Real PDFs tested from disk:
    - Normal text PDF: `Earth Information Jukebox - Technical Research Report.pdf` (7 pages, 332 KB)
    - Scanned PDF: `Adobe Scan Oct 25, 2026.pdf` (4 pages, 873 KB)
    - 50+ page PDF: `document.pdf` (56 pages, 5.78 MB)
    - 20+ page PDF: `m_2024_65-1-1.pdf` (23 pages, 566 KB)
    - Password-protected PDF: `EAadhaar_0000005028090220250211154512_0802202617547.pdf` (1.39 MB — rejected immediately with `"This PDF is password-protected. Remove the password first, then try again."` without decrypting or displaying any content)
  - `merge-pdf`: rejected `locked.pdf` inline; merged `scanned-doc.pdf` (moved to 1st via Up button) + `text-report.pdf` into `toolshark-merged.pdf` (`1,169,671` bytes, `11` pages, `Producer: ToolShark`, verified page order `[4 scanned + 7 text]`).
  - `jpg-to-pdf`:
    - Combined orientation-6 EXIF portrait JPEG (`portrait-rot6.jpg` with GPS tags) + transparent PNG (`sample-alpha.png`) using defaults (`A4`, `Auto`, `Small 20 pt`) into `toolshark-images.pdf` (`6,088` bytes, `2` pages); inspected raw PDF bytes confirming `GPS`, `Exif`, and `ToolSharkCam` strings are absent (`false`) and embedded image 1 dimensions are upright portrait (`320 x 480`).
    - Uploaded real `.webp` file (`parth digit 7.webp`, `1,132` bytes, `300 x 298` px handwritten digit `7`) with defaults (`A4`, `Auto`, `Small 20 pt`); converted via `image.worker` (`JPEG` 0.92) + `pdf.worker` into `toolshark-images.pdf` (`8,139` bytes, `1` A4 landscape page `841.89 x 595.28` pt, `Producer/Creator: ToolShark`, zero `GPS`/`Exif` bytes), and inspected the rendered PDF page visually confirming the upright digit `7` rendered cleanly and accurately (`0` console errors, `0` external requests).
  - `pdf-to-jpg`: rendered all 23 pages of `twentyplus-23p.pdf` at `300 DPI` while page remained scrollable, producing `2480 x 3508 px` JPGs; `twentyplus-23p-pages.zip` (`10,731,836` bytes) verified to contain all 23 files (`twentyplus-23p-page-01.jpg`..`23.jpg`).
  - `split-pdf`: opened 56-page `document.pdf` (`large-56p.pdf`) without freezing (10 initial thumbnails rendered, middle pages skipped until scrolled to bottom -> 19 rendered); synced thumbnail selection with `"Pages to extract"` (`1-2, 4`) on `text-report.pdf` to produce `text-report-pages-1-2_4.pdf` (`252,408` bytes, `3` pages, preserved source `Title` and `Producer: ToolShark`); verified `Every N = 3` split (`3, 3, 1` pages).
  - `rotate-pdf`: rotated page 1 left (`270°`) and selected page 2 right (`90°`) on `scanned-doc.pdf` (`[0, 0, 0, 0]`); downloaded `scanned-doc-rotated.pdf` (`868,657` bytes) and verified page rotations `[270, 90, 0, 0]`.

## Live tools (32)
- Finance (6): `emi-calculator`, `mortgage-calculator`, `compound-interest-calculator`, `salary-to-hourly`, `margin-markup-calculator`, `roi-calculator`
- Math & Statistics (6): `percentage-calculator`, `grade-calculator`, `p-value-calculator`, `confidence-interval-calculator`, `sig-fig-calculator`, `standard-deviation-calculator`
- Health & Fitness (5): `bmi-calculator`, `bmr-calculator`, `calorie-calculator`, `body-fat-calculator`, `due-date-calculator`
- Everyday, Time & DIY (5 of 6): `age-calculator`, `date-difference-calculator`, `square-footage-calculator`, `paint-calculator`, `tile-calculator` (`cooking-converter` is `coming-soon`)
- Image (5): `image-compressor`, `image-resizer`, `heic-to-jpg`, `image-converter`, `exif-remover`
- PDF (5 of 7): `merge-pdf`, `jpg-to-pdf`, `pdf-to-jpg`, `split-pdf`, `rotate-pdf` (`compress-pdf` and `sign-pdf` are `coming-soon`)

## Known issues
- `heic-to-jpg` (C3) could not be tested with a real iPhone `.heic` file here; only lazy-loading and invalid-file rejection were verified.
- Physical phone testing over Wi-Fi (from Prompt 01) still needs manual verification on your device.

## Review log
- 2026-12-04, Claude reviewed prompts 01 and 02: check/test/build pass, 67 pages, headers correct on dev and preview, no external requests, distribution functions match SciPy (normal CDF error < 3e-8), browser smoke test of all 12 tools at 1280px and 360px clean. Issued fix prompt 02a (overflow showing 0, comma parsing, std dev separators, docs drift).
- 2026-12-04, Claude reviewed prompts 03 and 04: check/test/build pass (119 tests, 53 pages), date tests pass in UTC-8, UTC+5:30 and UTC+14, age/working-days/weekday logic matches Python on 4,007 random date pairs, 0 npm vulnerabilities, all 27 live pages smoke-tested at 1280px and 360px with no errors or external requests, heic-to lazy-loads correctly. Real 12 MP photo compressed to 47,664 B (50 KB target) and 19,882 B (20 KB target). Issued fix prompt 04a (trailing-data privacy leak in EXIF remover, metadata kept on already-small files, compressor memory, downscale smoothing, output filenames, worker terminate).
- 2026-12-04, Claude verified 04a: 124 tests pass, trailing motion-photo data now removed (5,034 B test trailer gone, output ends at EOI), smoothing, downscale steps and low-memory search present.
