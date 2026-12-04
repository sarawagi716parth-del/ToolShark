# Prompt 05: PDF part 1 (`merge-pdf`, `jpg-to-pdf`, `pdf-to-jpg`, `split-pdf`, `rotate-pdf`)

Read `AGENTS.md`, `docs/SPEC.md` and `docs/STATUS.md` fully before writing any code. Follow AGENTS.md for the whole task. Prompts 01 to 04a are done. Reuse the shared file pieces from Prompt 04: `FileDropzone`, `FileQueue`, `useFileQueue`, `makeZip`, `outputFilename`, `formatBytes`, the image worker client, and `stripJpegMetadata`.

## Goal of this task
Build 5 PDF tools from SPEC.md section 8.7: `merge-pdf`, `jpg-to-pdf`, `pdf-to-jpg`, `split-pdf`, `rotate-pdf`. Plus the shared PDF building blocks that Prompt 06 (`compress-pdf`, `sign-pdf`) will reuse. Then switch these 5 tools to `live`.

## Allowed new packages
- `pdf-lib` (creating and editing PDFs). If you hit a blocking bug, the maintained fork `@cantoo/pdf-lib` is allowed instead; record why in DECISIONS.md.
- `pdfjs-dist` (rendering pages to images and thumbnails).
- Nothing else.

## Part A: Shared PDF building blocks

### A1. Page range parser: `src/lib/pdf/pageRanges.ts` (pure, with tests)
`parsePageRanges(input: string, totalPages: number): { pages: number[] } | { error: string }`
- Accepts comma-separated items with any spaces: single pages `5`, ranges `1-3`, open-ended ranges `8-` (to the last page), and the keywords `all`, `odd` and `even` (case-insensitive).
- Pages are 1-based. Output keeps the order typed, with duplicates removed (the first one is kept).
- Errors, each with a clear message: empty input, page 0, a page above `totalPages` ("Page 12 doesn't exist, this PDF has 10 pages"), a reversed range like `5-3` ("Write ranges low to high, like 3-5"), or anything not understood.
- Also `parseRangeGroups(input, totalPages): number[][] | { error }`, which returns each comma-separated item as its own group (used by "split by ranges into separate files").
- Tests: `"1-3, 5, 8-10"` with 10 pages gives `[1,2,3,5,8,9,10]`. `"8-"` with 10 gives `[8,9,10]`. `"odd"` with 5 gives `[1,3,5]`. `"3, 1, 3"` gives `[3,1]`. `"0"`, `"11"`, `"5-3"`, `"abc"` and `""` give errors. `parseRangeGroups("1-2, 4", 5)` gives `[[1,2],[4]]`.

### A2. PDF loading and safety: `src/lib/pdf/loadPdf.ts`
- `loadPdfDocument(bytes)` wraps pdf-lib's `PDFDocument.load`.
- **Password-protected PDFs:** detect them (pdf-lib throws an encryption error) and show "This PDF is password-protected. Remove the password first, then try again." Never use `ignoreEncryption: true` to quietly produce a broken file.
- Damaged or non-PDF files: "This file doesn't look like a valid PDF."
- Set metadata on every PDF we output: Producer and Creator = `ToolShark`. Remove Author, Subject and Keywords from outputs (privacy). Keep the Title only for single-file operations.

### A3. PDF worker: `src/workers/pdf.worker.ts` + `src/lib/pdf/pdfWorkerClient.ts`
- Same pattern as the image worker: message `{ id, op, ... }`, reply `{ id, ok, ... }`, Promise-based client, one job at a time, `terminate()` on a crash.
- Operations: `merge`, `extract` (pages into one PDF), `splitGroups` (one PDF per group), `rotate`, `imagesToPdf`.
- Send file data as `ArrayBuffer`s using **transferable** objects, so large files aren't copied in memory.
- All pdf-lib logic lives in pure modules under `src/lib/pdf/` (e.g. `merge.ts`, `split.ts`, `rotate.ts`, `imagesToPdf.ts`) so it can be unit-tested in Node without the worker.

### A4. pdf.js setup: `src/lib/pdf/pdfjs.ts`
- Load `pdfjs-dist` with a dynamic `import()`, only on pages that need it.
- Point `GlobalWorkerOptions.workerSrc` at the bundled worker file using `new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url)` (or the correct path for the installed version). **Never a CDN URL.**
- pdf.js needs extra data files to render some PDFs (character maps for Asian text, standard fonts, and, in newer versions, a `wasm` folder for some image types). Add a small Node script `scripts/copy-pdfjs-assets.mjs` that copies `cmaps/`, `standard_fonts/` and, if it exists, `wasm/` from `node_modules/pdfjs-dist/` into `public/pdfjs/`. Run it from `predev` and `prebuild` npm scripts. Add `public/pdfjs/` to `.gitignore`. Pass `cMapUrl`, `cMapPacked: true`, `standardFontDataUrl` (and `wasmUrl` if supported) pointing at `/pdfjs/...` when opening documents.
- Check that nothing is fetched from an external domain while rendering.

### A5. `PdfThumbnailGrid` component in `src/components/ui/`
- Shows a grid of page thumbnails for one PDF, rendered with pdf.js at a small scale (about 160 px wide).
- **Render lazily**: only render thumbnails as they scroll into view (`IntersectionObserver`), one at a time, so a 300-page PDF doesn't freeze the page or use too much memory.
- Each thumbnail shows the page number, and can show a rotation (CSS rotate on the thumbnail) and a selected state.
- Props for the parent to control: selection (click and keyboard toggle), per-page rotation display, and optional per-thumbnail action buttons.
- Free canvases that are no longer needed, and call `pdfDocument.destroy()` when the component unmounts.

### A6. Big file guard
PDF tools accept up to **200 MB per file** and **500 MB total** per job. Above that, reject with a clear message. Above 50 MB, show the existing "Large file, this may be slow on phones" warning.

## Part B: The 5 PDF tools

Logic goes in `src/lib/pdf/`, UI in `src/components/tools/pdf/`. Each tool gets "How to use" and "Good to know" text in `toolGuides.ts`.

### B1. `merge-pdf`
- Add 2 or more PDFs (up to 50 files). Show them as a list with file name, page count and size.
- **Reorder** files by drag and drop, **plus** Up/Down buttons for keyboard and touch users. A Remove button per file.
- "Merge PDFs" button, then a download of `toolshark-merged.pdf`.
- "Good to know" must say: "Bookmarks and fillable form fields from the original files may not be kept."
- Tests (build fixture PDFs **inside the tests with pdf-lib**, giving each page a unique width such as 300 + page number, so the order can be checked): merging a 2-page and a 3-page PDF gives 5 pages in the right order. Merging in reverse order gives the reversed order. A password-protected input gives the protected-file error (create one in the test if pdf-lib can; otherwise mark that test as manual in STATUS.md).

### B2. `jpg-to-pdf`
- Accepts JPG, PNG and WebP (up to 100 images). Show thumbnails, with reorder by drag plus Up/Down buttons, like merge.
- Options: page size **A4** (595.28 × 841.89 pt, default), **Letter** (612 × 792 pt), or **Same as image** (each page sized to its image); orientation **Auto** (default: per image, landscape if the image is wider than tall), Portrait or Landscape; margin **None**, **Small** (20 pt, default) or **Large** (40 pt).
- Each image is scaled to fill as much of the page (minus margins) as possible while keeping its aspect ratio, then centred. Small images are scaled up too, because users expect a page-filling image. Never stretch.
- Placement maths as a pure function `computeImagePlacement(pageW, pageH, imgW, imgH, margin)` that returns `{ x, y, width, height }` in PDF points (origin at the bottom-left), with tests. Example: A4 **portrait** (595.28 × 841.89), margin 20, image 1000 × 500 gives width 555.28, height 277.64, x 20, y 282.125. Also test orientation Auto choosing landscape for that same wide image.
- **Image handling before embedding** (pdf-lib only embeds JPG and PNG):
  - JPEG with EXIF orientation 1 (or none): embed the original bytes **after running `stripJpegMetadata`**, so no GPS ends up inside the PDF and there's no quality loss.
  - JPEG with any other orientation: re-encode through the image worker with `imageOrientation: 'from-image'`, so it isn't sideways in the PDF.
  - PNG: embed as is (after `stripPngMetadata`).
  - WebP: convert to JPEG (quality 0.92) through the image worker first.
- Output `toolshark-images.pdf`.

### B3. `pdf-to-jpg`
- One PDF at a time. Options: format JPG (default) or PNG; quality (JPG only, default 0.9); resolution **72**, **150** (default) or **300** DPI; pages = all, or a range typed into the A1 parser.
- Render each selected page with pdf.js at scale = DPI ÷ 72, **one page at a time**, encode it, add it to the results list, and free the canvas before the next page.
- **Canvas size limit:** phones (especially iPhones) fail on canvases larger than about 16.7 million pixels. If width × height at the chosen DPI would be over **16,000,000** pixels, lower the scale for that page so it fits, and show "Page N was rendered at a lower resolution because it's very large."
- Fill the background white before rendering (otherwise transparent areas turn black in JPG).
- Names like `report-page-01.jpg` (zero-padded to the page count's number of digits). "Download all" gives a ZIP.
- Show progress: "Rendering page 3 of 12".
- Pure function `computeRenderScale(pageWidthPt, pageHeightPt, dpi, maxPixels)` with tests: an A4 page at 150 DPI gives scale ≈ 2.0833 with no reduction; a 2000 × 2000 pt page at 300 DPI gets reduced so width × height ≤ 16,000,000.

### B4. `split-pdf`
- One PDF at a time, shown with `PdfThumbnailGrid`.
- Modes:
  1. **Extract pages into one PDF**: a range input (A1 parser), and clicking thumbnails also adds or removes pages from the selection, keeping the input and the thumbnails in sync. Output `report-pages-1-3_5.pdf`, or `report-extracted.pdf` if that name would be longer than 60 characters.
  2. **Split by ranges into separate files**: e.g. `1-3, 4-6, 7-` gives 3 files (`parseRangeGroups`). Output a ZIP.
  3. **Split every N pages**: N input. A 10-page PDF with N = 3 gives files of 3, 3, 3 and 1 page. Output a ZIP.
  4. **Every page as its own file**: output a ZIP.
- Tests (pdf-lib fixtures with unique page widths): each mode produces the right number of files with the right pages in the right order. Every-N with 10 pages and N = 3 gives group sizes `[3,3,3,1]`.

### B5. `rotate-pdf`
- One PDF at a time, shown with `PdfThumbnailGrid`. Each thumbnail has Rotate left and Rotate right buttons. Plus "Rotate all left", "Rotate all right", and "Rotate selected" when pages are selected. The thumbnails show the new rotation straight away.
- Rotation is **added to each page's existing rotation**, normalised to 0, 90, 180 or 270. Pure function `normalizeRotation(deg)` with tests: `-90` gives 270, `450` gives 90, `360` gives 0.
- Use pdf-lib's `page.setRotation(degrees(...))`. This is lossless: page content isn't re-rendered.
- Output `report-rotated.pdf`.
- Tests: a page with existing rotation 90, rotated right, ends up at 180. Rotating only pages 2 and 3 of 4 leaves pages 1 and 4 unchanged.

## Part C: Registry, docs, commit
- Set the 5 tools to `status: 'live'` (32 live in total).
- Update `docs/STATUS.md` (live tools, test count, what was tested by hand and with which kinds of PDFs, anything skipped), and add this line under "Review log":
  `2026-12-04, Claude verified 04a: 124 tests pass, trailing motion-photo data now removed (5,034 B test trailer gone, output ends at EOI), smoothing, downscale steps and low-memory search present.`
- Add to `docs/DECISIONS.md`: pdf-lib vs fork choice, how pdf.js assets are served locally, the worker design, the 16 MP canvas cap.
- Save this prompt as `docs/prompts/05-pdf-part1.md`.
- Commit message: `feat(pdf): add merge, jpg-to-pdf, pdf-to-jpg, split and rotate with shared PDF worker and thumbnails`.

## Acceptance criteria (all must be true)
1. `npm run check`, `npm test` and `npm run build` pass with zero errors. The build still has 53 pages.
2. All unit tests listed in this prompt exist and pass.
3. Test by hand with **real PDFs from your computer**, at least: (a) a normal text PDF, (b) a scanned PDF (pages that are images), (c) a PDF with 50+ pages, (d) a password-protected PDF. Record in STATUS.md which ones you used and what happened. If you don't have one of these kinds, say so; don't skip silently.
4. Merge: the output opens in a normal PDF viewer (Chrome's built-in viewer is fine) with the right page count and order.
5. JPG to PDF: a phone photo taken in portrait (EXIF orientation 6) appears **upright** in the PDF. Open the PDF in a text editor and search for `GPS` and `Exif`: neither appears.
6. PDF to JPG at 300 DPI on a 20+ page PDF: every page image is created, the page stays responsive, and the ZIP downloads.
7. Split and Rotate: outputs open correctly and match what the thumbnails showed.
8. **No request goes to any external domain** on any PDF tool page, including while pdf.js renders (check the Network tab). pdf.js and pdf-lib code is not loaded on non-PDF pages.
9. All 5 tools work at 360px width, including reordering with the Up/Down buttons.
10. Only `pdf-lib` (or `@cantoo/pdf-lib`) and `pdfjs-dist` were added.
