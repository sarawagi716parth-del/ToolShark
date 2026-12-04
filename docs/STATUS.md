# Status

Last updated: 2026-12-05 by Antigravity (Prompt 09 — Video & Audio, v1.1)

## Current phase
v1.1 in development (`main`). **50 of 50** tools `live` across **8 categories** (`0` remaining `coming-soon`); `61` built pages total. All type checks (`254` files, `0` errors, `0` warnings), unit tests (`67` files, `246` tests), static build (`61` pages), cross-browser Playwright E2E tests (`93` tests across Desktop Chromium, Mobile Chromium `360×800`, Firefox, and WebKit), and 3× Video & Audio stress tests (`27` runs, `0` flaky) pass cleanly.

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
| 06 | PDF part 2 | Done |
| 06a | Review fixes | Done |
| 06b | Automated browser tests | Done |
| 07 | Developer & text + cooking | Done |
| 08 | v1 QA pass & v1.0.0 release | Done |
| 09 | Video & Audio (v1.1) | Done (`50` live tools across `8` categories) |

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

## What was built (Prompt 06)
- **`compress-pdf` (`src/lib/pdf/compress/` & `src/components/tools/pdf/CompressPdf.tsx`):**
  - `flateDecode.ts` (`decodeFlateImage` via `fflate`, supporting PNG predictors `10`–`15` for None, Sub, Up, Average, Paeth + tests)
  - `compressPdf.ts` (walks indirect image objects, skips `ImageMask`, `SMask` targets, `JBIG2Decode`/`CCITTFaxDecode`/`JPXDecode`/multi-filter, non-8-bpc, non-RGB/Gray/ICCBased N=1|3, custom `/Decode`, `< 10 KB`; decodes once per job, keeps `/SMask` references on parent images, replaces only when smaller, saves with `useObjectStreams: true` and `ToolShark` metadata, runs target-size ladder from 2400/0.85 down to 600/0.35 + tests)
  - `canvasCodec.ts` (`OffscreenCanvas` stepped-halving JPEG codec with `<canvas>` main-thread fallback) wired into `pdf.worker.ts` & `pdfWorkerClient.ts` with per-image progress.
- **`sign-pdf` (`src/lib/pdf/sign/` & `src/components/tools/pdf/SignPdf.tsx`, `SignatureCreator.tsx`):**
  - `backgroundRemoval.ts` (`removeWhiteBackground`, `findNonTransparentBounds` + tests)
  - `coords.ts` (`screenRectToPdf` handling render scale, CropBox/MediaBox origin, and all 4 page rotations `0`/`90`/`180`/`270` + tests)
  - `signPdf.ts` (`applySignaturesToPdf`, `formatSignatureDate` + tests) wired into `pdf.worker.ts`
  - Three local handwriting `.woff2` fonts (`Dancing Script`, `Great Vibes`, `Caveat`) + SIL `OFL.txt` licenses in `public/fonts/` and `src/styles/signatureFonts.css`.
  - Draw pad (`touch-action: none`, black/blue ink, 3 widths, Undo/Clear), Type tab (`document.fonts.load`), Upload tab (threshold white-background removal), optional `localStorage` remember/forget (off by default), interactive drag + corner resize + Add date + required visual-signature notice.

## Verification results (Prompt 06)
- `npm run check`: passed (`160 files`, `0 errors`, `0 warnings`, `0 hints`).
- `npm test`: passed (`Test Files  45 passed (45)` | `Tests  168 passed (168)`).
- `npm run build`: passed (`53 page(s) built`).
- `npx --yes license-checker --summary` (zero AGPL packages):
  - `MIT: 266`, `ISC: 14`, `BSD-2-Clause: 9`, `Apache-2.0: 7`, `BlueOak-1.0.0: 4`, `BSD-3-Clause: 4`, `0BSD: 3`, `MPL-2.0: 2`, `CC0-1.0: 2`, `Apache-2.0 AND LGPL-3.0-or-later: 1`, `LGPL-3.0: 1`, `(MIT AND Zlib): 1`, `UNLICENSED: 1`.
- Browser QA on `http://localhost:4321/` (`npm run serve`) at `1280x800` and `360x740` (0 console errors, 0 failed requests, 0 external network requests across `/pdf/`, `/pdf/compress-pdf/`, and `/pdf/sign-pdf/`, including `/fonts/*.woff2`; `/pdf/` shows 0 "Coming soon" badges):
  - `compress-pdf`:
    - Real scanned PDF (`English Project XII 02-Sep-2025 15-38-16(1).pdf`, 23 pages) at Recommended: `21.1 MB -> 4.9 MB (76.9% saved)`, `5,125,490` bytes, `23 images re-compressed`; visually verified all scanned handwritten & photo pages remain sharp and readable.
    - Real text-only PDF (`MOST IMPORTANT QUESTION FOR MATHEMATICS 1 BY CU UPDATES.pdf`, 10 pages) at Recommended: `4.3 MB -> 4.3 MB (0.9% saved)`, `0 images re-compressed` (not larger than original).
    - Real scanned PDF (`Adobe Scan Oct 25, 2026.pdf`, 4 pages) at Target size `Under 200 KB`: `853 KB -> 148 KB (82.6% saved)`, `151,580` bytes (`<= 200,000` bytes), `4 images re-compressed`.
    - PDF with JPEG photo + transparent RGBA PNG logo (`photo-with-logo.pdf`): `1.1 MB -> 613.4 KB (46.1% saved)`, `628,103` bytes, `1 image re-compressed · 2 skipped (1 under 10 KB, 1 soft mask)`; visually inspected output showing transparent red/white circular logo cleanly over white with no black box or color distortion.
  - `sign-pdf`:
    - Verified Type tab loads local `/fonts/*.woff2` cleanly (`0` external requests), Upload tab removes white background (`sig-photo.jpg`, default threshold 230), and Remember/Use saved/Forget persists cleanly in `localStorage` (off by default).
    - Signed Page 2 of `multi-page.pdf` (`311,098` bytes) and rotated `/Rotate 90` Page 2 of `rotated-p2.pdf` (`311,127` bytes) with drawn signature + `04 Dec 2026` date; visually inspected both downloaded PDFs and confirmed signature and date landed upright in the placed position.
    - Verified immediate `Next` click on `rotated-p2.pdf` renders rotated Page 2 (`1066x753` container) without blank stage, and verified `360x740` mobile touch drawing on `touch-action: none` canvas records strokes cleanly with `scrollDeltaY = 0` and zero horizontal overflow.

- **Prompt 06a review fixes verification (`http://localhost:4321/`, 0 console errors, 0 external network requests):**
  - **Unit tests & build:** `npm run check` (170 files, 0 errors/warnings/hints), `npm test` (50 files, 181 tests passing), and `npm run build` (`54 page(s) built`, including `/licenses/index.html`).
  - **EXIF-safe decode + colour-key skip (`qa-fixtures/special.pdf`):** Compressed at `Recommended` (`9.5 MB → 3.9 MB`, `58.8% saved`, `4,124,224` bytes; summary: `2 images re-compressed · 3 skipped (1 CMYK colour, 1 colour-key transparency, 1 soft mask)`). Visually inspected `special-compressed_1.pdf`: top-left rectangle retains the red corner marker in the top-left (upright, not rotated), CMYK rectangle and colour-key/soft-mask circles are intact.
  - **Filter chains (`qa-fixtures/scan_a85_chain.pdf`):** Compressed at `Recommended` (`1.7 MB → 693.2 KB`, `61.1% saved`, `709,830` bytes, `3 images re-compressed`). Visually inspected all 3 pages of `scan_a85_chain-compressed_1.pdf`: sharp and legible.
  - **Metadata & XMP privacy (`qa-fixtures/text.pdf`, `4,497` B containing `Jane Secret`, `SecretTool`, `/Metadata`):**
    - Target `500` KB on `/pdf/compress-pdf/` triggered quick-exit notice `"Already under 500 KB. No compression needed."` (`4.4 KB → 4.4 KB`).
    - Target `1` KB produced `text-compressed_1.pdf` (`2,626` B) with notice `"Couldn't get under 1 KB. Smallest possible: 2.6 KB. Try a larger target, or split the PDF and compress the parts separately."`
    - Downloaded `text-compressed_1.pdf` (`2,626` B), `text-rotated_1.pdf` (`2,628` B), and `text-signed_1.pdf` (`11,697` B); byte-scanning all 3 outputs in Node (`latin1`) confirmed zero occurrences of `"Jane Secret"`, `"SecretTool"`, or `"/Metadata"`.
  - **One-image-at-a-time compression & 10-page vs 40-page checks:** Vitest unit test confirmed peak decoded bitmap count `maxAlive === 1` across both Level and Target modes. In Chromium (`1280x800`), synthetic 10-page (`scan-10p.pdf`, `2,481,188` B) and 40-page (`scan-40p.pdf`, `9,900,520` B) scanned PDFs compressed cleanly at `Recommended` (`2.4 MB → 1.1 MB`, `54.3% saved`, `716 ms`; `9.4 MB → 4.3 MB`, `54.3% saved`, `1,984 ms`) and at Target `500` KB (`2.4 MB → 476.4 KB`, `80.3% saved`; `9.4 MB → 1 MB`, `89.1% saved`, `6,743 ms`, with `"Smallest possible: 1080.1 KB"` notice).
  - **Owner-locked vs user-password (`qa-fixtures/enc_owner.pdf` & `enc_user.pdf`):** Uploaded `enc_owner.pdf` across all 5 editing tools (`merge-pdf`, `compress-pdf`, `split-pdf`, `rotate-pdf`, `sign-pdf`): all showed `"This PDF is locked against editing by its creator. It opens without a password, but ToolShark can't change locked PDFs yet. You can still turn its pages into images with PDF to JPG."` linking to `/pdf/pdf-to-jpg/`. Uploaded `enc_user.pdf` on `merge-pdf`: showed `"This PDF is password-protected. Remove the password first, then try again."`. Uploaded `enc_owner.pdf` on `/pdf/pdf-to-jpg/`: converted cleanly to 5 JPG images (`1240 × 1754 px`).
  - **Licences & mobile layout:** Verified footer `"Open-source licences"` link to `/licenses/`, `heic-to@1.6.7` LGPL-3.0 disclosure, `/third-party-notices.txt` (HTTP 200, 12 runtime packages including `heic-to` LGPL-3.0 and `pdfjs-dist` Apache-2.0), `/licenses/GPL-3.0.txt` (HTTP 200), and zero horizontal overflow at `360x740` across `/licenses/`, `/pdf/compress-pdf/`, and `/pdf/merge-pdf/`.

## Testing
- **Commands:**
  - `npm run check` — Astro & TypeScript strict check
  - `npm test` — Vitest unit tests (`vitest.config.ts` excludes `tests/e2e/**`)
  - `npm run build` — Static build (`54` pages) + `pdf.js` & licence notice generation
  - `npm run test:e2e` — Build + Playwright Chromium suite (`tests/e2e/` on `http://localhost:4322`, `desktop` 1280×800 and `mobile` 360×800)
  - `npm run test:e2e:quick` — Run Playwright tests against an existing `dist/`
  - `npm run test:all` — Runs `check`, `test`, and `test:e2e` sequentially
- **Prompt 06b E2E summary (`29 passed`, `0` failed, `0` skipped, zero app code changes):**
  - `smoke.spec.ts` (`desktop` + `mobile`): verified HTTP `200`, zero horizontal overflow before & after entering `'abc'`, zero `NaN`/`Infinity`/`undefined` across `/` + 7 category pages + all 34 live tools, plus footer `/licenses/` link and `/third-party-notices.txt` (`heic-to` LGPL-3.0, `pdfjs-dist` Apache License) & `/licenses/GPL-3.0.txt`.
  - `calculators.spec.ts` (`desktop`): EMI (`9,650.22`), BMI (`22.9`), Age (`31 years, 3 months, 19 days`), and Percentage (`30`).
  - `image.spec.ts` (`desktop`): `image-compressor` (`<= 50,000` B, `-50kb.jpg`, no EXIF), `image-resizer` (`200 × 230 px`, `<= 50,000` B), `exif-remover` (`motion-photo.jpg` drops trailer to EOI with `"extra data"` note; `photo-exif6-gps.jpg` outputs upright `600 × 800` without EXIF), `heic-to-jpg` (`sample.heic` → `640 × 480` JPG), and `image-converter` (`logo-alpha.png` → `400 × 400` JPG).
  - `pdf.spec.ts` (`desktop`): Merge (10 pages `[5 A4, 5 signtest]`, no `"Jane Secret"`), Split (`5` single-page PDFs ZIP), Rotate (`[90,90,90,90,90]`, no `"Jane Secret"`/`"SecretTool"`), JPG-to-PDF (portrait upright, no EXIF/`TestPhone`), PDF-to-JPG (`5 × 1240×1754` JPEGs), Compress (`special-small.pdf` preserves `/I1` `400×300`, `/I2` & `/I3` sha256, `/I4` SMask, `colour-key transparency` skip & `2 images re-compressed`; `scan-a85-chain.pdf` >50% smaller & `/DCTDecode` + Target `500 KB` `<= 500,000` B; `text.pdf` non-enlarged & private), Encrypted (`enc_user.pdf` `"password-protected"`, `enc_owner.pdf` `"locked against editing"` + `/pdf/pdf-to-jpg/` link + `enc_owner.pdf` converts cleanly in PDF to JPG), and Sign (adds drawn signature image on page 1, strips `"Jane Secret"`/`"SecretTool"`).
  - `sign-touch.spec.ts` (`desktop` + `mobile`): touch drawing on `"Draw your signature here"` reaches `"Signature ready"` with zero page scroll (`window.scrollY` unchanged).
- **Prompt 07 additions (`61` unit files / `216` unit tests; `39` E2E specs / `117` runs in `npm run test:e2e:stress`, `0` failed, `0` flaky):**
  - Added pure logic + Vitest unit suites for `json-formatter`, `csv-to-json`, `qr-code-generator`, `word-counter`, `text-diff-checker`, `password-generator`, `base64-encoder-decoder`, `color`, `px-to-rem-converter`, `cooking-converter`, `download.ts`, plus updated `thirdPartyNotices.test.ts` verifying `papaparse`, `qrcode`, and `diff` notices.
  - Added `developer.spec.ts` (all 9 developer tools incl. `jsqr` canvas pixel decoding & PNG binary Base64 round-trip) and `Cooking converter` US vs Metric cup check in `calculators.spec.ts`.
  - Updated `smoke.spec.ts` automatically picks up all `44` live tools at `1280×800` and `360×800` (`52` routes + `/licenses/`) with zero console/page errors, zero external requests, and zero horizontal scroll.
- **Prompt 08 (v1.0.0 QA & release):**
  - **Part A (fixes, `511a735`):** Added `MAX_JSON_DEPTH = 1000` (`JsonDepthError` + separate depth notice in `JsonFormatter`) and 1-decimal HSL output precision with 2,000-colour seeded round-trip Vitest verification.
  - **Part B (`c12701c`):** Enabled Astro `security.csp` (`default-src 'self'`, `'wasm-unsafe-eval'`, no `'unsafe-eval'`, no `upgrade-insecure-requests`), added `X-Frame-Options: DENY` & `Permissions-Policy` to `astro.config.mjs` and `public/_headers`, externalized `BaseLayout` mobile-nav script, switched `HeicToJpg` to `heic-to/csp`, wrapped all 44 tool components in `ToolErrorBoundary` (`withToolErrorBoundary` + `ToolErrorBoundary.test.ts`), fixed WCAG 2.1 AA contrast (`bg-sky-700`, `SortableFileList`), `CopyButton` ARIA labels, and `FileDropzone` structure/materialization, added main-thread `<img>` fallback for WebKit `createImageBitmap(Blob)` worker issues, and added `a11y.spec.ts`, `links.spec.ts`, `cross-browser.spec.ts`, CSP checks in `smoke.spec.ts`, and `firefox`/`webkit` CI & Playwright projects.
  - **Part C (`f0c5b41`):** Added `public/favicon.svg`, 32×32 `public/favicon.ico`, `public/robots.txt`, Open Graph tags in `BaseLayout.astro`, backlog item for future domain/sitemap, and `tests/e2e/build.spec.ts` verifying all `54` pages have unique titles/descriptions/OG tags and direct `<script src>` script weight `<= 350 KB` per tool page.
  - **Part D (`4f98f85`):** Added `npm run start:lan` (verified `Local`/`Network` URL output) and documented LAN hosting, Windows Firewall, troubleshooting, scripts, tests, structure, and licences in `README.md`.
  - **Part E (`v1.0.0`):** Bumped `package.json` to `1.0.0`, added `CHANGELOG.md`, reordered `docs/BACKLOG.md` into v1.1+ milestones, saved `docs/prompts/08-v1-qa-and-release.md`, and tagged `v1.0.0`.
  - **Final automated checks:** `npm run check` (`224` files: `0` errors, `0` warnings, `0` hints); `npm test` (`62` files, `219` tests passed); `npm run build` (`54` pages built); `npm run test:e2e` (`84 passed`, `0` failed, `0` skipped, `0` `test.fail` across `desktop`, `mobile`, `firefox`, `webkit`); `npm run test:e2e:stress -- --project=desktop --project=mobile` (`162 passed`, `0` failed, `0` flaky).

- **Prompt 09 (Video & Audio category — v1.1):**
  - **Engine & Dependencies:** Added `mediabunny@1.66.5` (MPL-2.0, hardware WebCodecs), lazy `@mediabunny/mp3-encoder@1.66.5` (MPL-2.0 wrapper + LGPL-2.0 LAME WASM), and `gifenc@1.0.3` (MIT); avoided GPL `ffmpeg.wasm`. Recorded choices in `docs/DECISIONS.md` (`D-022`).
  - **Pure logic & worker (`src/lib/media/` & `src/workers/media.worker.ts`):** Added `time.ts`, `naming.ts`, `audioPlan.ts` (AAC -> compatible copy -> lazy LAME MP3 audio plan + `validateConversionResult` no-silent-drop guard), `compressPlan.ts`, `capabilities.ts`, `probe.ts`, `convert.ts` (including `inferReEncodedFlags` and `CanvasSink` + `gifenc` GIF generation), `mediaProcessor.ts`, sequential transferable `mediaWorkerClient.ts` with `AbortController` cancel & fallback, and `27` new Vitest tests (`5` new `.test.ts` files).
  - **CSP & Licences:** Added `media-src 'self' blob:` to `astro.config.mjs` CSP directives, extended `scripts/generate-third-party-notices.mjs` to collect nested `licenses/` subdirectories (`@mediabunny/mp3-encoder/licenses/lame/{LICENSE,COPYING}`), added LAME + Mediabunny disclosure section to `src/pages/licenses.astro`, and verified in `thirdPartyNotices.test.ts` and `smoke.spec.ts`.
  - **6 live Video & Audio tools (`src/components/tools/video/` & `src/components/ui/Media*.tsx`):** `video-compressor`, `video-to-mp3`, `video-converter`, `video-trimmer`, `video-to-gif`, and `audio-converter` wired into `src/data/tools.ts`, `src/data/toolGuides.ts`, and `src/pages/[category]/[tool].astro` (`8` categories, `50` live tools, `61` static pages).
  - **Final automated checks:** `npm run check` (`254` files: `0` errors, `0` warnings, `4` deprecation hints); `npm test` (`67` files, `246` tests passed); `npm run build` (`61` pages built); `npm run test:e2e` (`93 passed`, `0` failed, `0` skipped across `desktop`, `mobile`, `firefox`, `webkit`, including `9` Chromium tests in `tests/e2e/video.spec.ts` + `tests/e2e/helpers/media.ts`, `links.spec.ts`, `a11y.spec.ts`, `build.spec.ts`, `smoke.spec.ts`); `npm run test:e2e:stress -- tests/e2e/video.spec.ts` (`27 passed`, `0` failed, `0` flaky). Visual check at `1280×800`, `1024×768`, and `360×740` confirmed clean single-row 8-category desktop nav, `/video/` grid, `/video/video-compressor/` mobile wrap with zero overflow, and `/licenses/` LAME disclosure (`0` console/network errors).

## Live tools (50 of 50)
- Finance (6): `emi-calculator`, `mortgage-calculator`, `compound-interest-calculator`, `salary-to-hourly`, `margin-markup-calculator`, `roi-calculator`
- Math & Statistics (6): `percentage-calculator`, `grade-calculator`, `p-value-calculator`, `confidence-interval-calculator`, `sig-fig-calculator`, `standard-deviation-calculator`
- Health & Fitness (5): `bmi-calculator`, `bmr-calculator`, `calorie-calculator`, `body-fat-calculator`, `due-date-calculator`
- Everyday, Time & DIY (6 of 6): `age-calculator`, `date-difference-calculator`, `square-footage-calculator`, `paint-calculator`, `tile-calculator`, `cooking-converter`
- Developer & Text (9 of 9): `json-formatter`, `csv-to-json`, `qr-code-generator`, `word-counter`, `text-diff-checker`, `password-generator`, `base64-encoder-decoder`, `color-converter`, `px-to-rem-converter`
- Image (5): `image-compressor`, `image-resizer`, `heic-to-jpg`, `image-converter`, `exif-remover`
- PDF (7 of 7): `compress-pdf`, `merge-pdf`, `jpg-to-pdf`, `pdf-to-jpg`, `split-pdf`, `rotate-pdf`, `sign-pdf`
- Video & Audio (6 of 6): `video-compressor`, `video-to-mp3`, `video-converter`, `video-trimmer`, `video-to-gif`, `audio-converter`

## Manual checks for you
- Compress or convert a real portrait phone video (such as a 30-second iPhone or Android clip) on `/video/video-compressor/` or `/video/video-converter/`, and check audio sync and upright rotation in VLC or your OS media player.
- Test `/video/` on an iPhone Safari and an Android Chrome browser over `npm run start:lan` to confirm WebCodecs capability detection and mobile memory handling.
- Open `/video/audio-converter/` and verify whether **M4A (AAC)** is enabled (Chrome on Windows/macOS) or shows the disabled MP3 hint cleanly.
- Check GitHub Actions CI (`check-test-build` and `e2e`) after this push to confirm green on GitHub.

## Known issues
- Physical phone testing over Wi-Fi, real iPhone hardware `.heic` capture, and physical camera QR scanning cannot run automatically from the test harness (documented in "Manual checks for you" above). Note: headless Playwright WebKit on Windows (`WinCairo`) exhibits intermittent native disk-path `setInputFiles` / `Blob` handle drops, so WebKit E2E uploads use buffered `setInputFiles` and main-thread `<img>` decode fallback (`imageProcessor` / `workerClient`) is enabled for WebKit resilience.

## Review log
- 2026-12-04, Claude reviewed prompts 01 and 02: check/test/build pass, 67 pages, headers correct on dev and preview, no external requests, distribution functions match SciPy (normal CDF error < 3e-8), browser smoke test of all 12 tools at 1280px and 360px clean. Issued fix prompt 02a (overflow showing 0, comma parsing, std dev separators, docs drift).
- 2026-12-04, Claude reviewed prompts 03 and 04: check/test/build pass (119 tests, 53 pages), date tests pass in UTC-8, UTC+5:30 and UTC+14, age/working-days/weekday logic matches Python on 4,007 random date pairs, 0 npm vulnerabilities, all 27 live pages smoke-tested at 1280px and 360px with no errors or external requests, heic-to lazy-loads correctly. Real 12 MP photo compressed to 47,664 B (50 KB target) and 19,882 B (20 KB target). Issued fix prompt 04a (trailing-data privacy leak in EXIF remover, metadata kept on already-small files, compressor memory, downscale smoothing, output filenames, worker terminate).
- 2026-12-04, Claude verified 04a: 124 tests pass, trailing motion-photo data now removed (5,034 B test trailer gone, output ends at EOI), smoothing, downscale steps and low-memory search present.
- 2026-12-04, Claude reviewed prompts 05 and 06: 168 tests pass, 53 pages, 0 vulnerabilities, no AGPL; all 34 live pages smoke-tested at 1280px/360px with no errors or external requests. Signature placement verified exact and upright on rotation 0/90/180/270, a CropBox offset page and an unrestored-CTM page. JPG-to-PDF output has no EXIF/GPS and portrait photos are upright. PDF-to-JPG 12 pages at 150 DPI in 3.7 s. Compress: single-DCT scans 92% smaller (12 pages 33.8 MB to 2.7 MB, 40 pages 112.9 MB to 9 MB). Issued fix prompt 06a: EXIF rotation bug in compress, XMP metadata leak in rotate/sign/compress, compress memory growth (2.7 GB peak at 40 pages), filter-chain images skipped (0% on reportlab scans), colour-key halo, owner-locked PDF message, missing licence notices (incl. LGPL heic-to), two wording fixes.
- 2026-12-04, Claude verified 06a: 181 tests pass, 54 pages, 0 vulnerabilities. EXIF-oriented JPEG in compress stays upright (/I1 400x300, render matches original). Colour-key and CMYK images untouched, SMask kept. Filter-chain scan now 67.5% smaller (was 0%). XMP author removed from merge/split/extract/rotate/sign/compress outputs. Owner-locked PDFs get the correct message and still convert in PDF to JPG. Licence page, notices (heic-to LGPL, pdf.js Apache) and GPL text served locally. Compress memory: 40-page scan peak 0.96 GB (was 2.70 GB), 12-page 0.74 GB (was 1.21 GB). All 34 live pages plus /licenses/ smoke-tested at 1280px and 360px with no errors or external requests.
- 2026-12-04, Claude verified 07 — JSON parser agreed on 3,522/3,523 fuzz cases; password chi-square 99.0/200k; 2 prompt-08 fixes merged.
