# Prompt 06: PDF part 2 (`compress-pdf`, `sign-pdf`)

Read `AGENTS.md`, `docs/SPEC.md` and `docs/STATUS.md` fully before writing any code. Follow AGENTS.md for the whole task. Reuse the shared PDF pieces from Prompt 05 (`loadPdf`, the PDF worker and client, `pdfjs.ts`, `PdfThumbnailGrid`, `pageRanges`, the big-file guard) and the shared file pieces from Prompt 04.

## Step 0: Push and add the push rule (do this first)
1. If the Prompt 05 commit is not on GitHub yet, run `git push` now.
2. In `AGENTS.md`, add this as item 8 of "Before you finish any task": `8. Push the commit to GitHub (git push). A task is not finished until it is pushed.` Commit it as `docs: require push at end of every task` and push.

## Goal of this task
Build the last 2 PDF tools, `compress-pdf` and `sign-pdf`, and switch them to `live` (34 live in total, PDF category complete).

## Important decision already made: no Ghostscript, no MuPDF
Ghostscript WASM and MuPDF.js would give the strongest compression, but both are licensed under **AGPL**. Shipping them in our site could force us to publish the whole ToolShark source code and conflicts with the planned paid tier. **Do not install or use any AGPL package.** Use the approach below instead, which works because most of a large PDF's size is usually images (especially scanned documents, which is what people compressing PDFs for forms usually have).

Add this to `docs/DECISIONS.md`:
`D-0xx (2026-12-04) compress-pdf uses in-browser image re-compression with pdf-lib, not Ghostscript or MuPDF. Why: both are AGPL-licensed, which could require open-sourcing ToolShark and conflicts with a paid tier. Trade-off: text-heavy PDFs shrink less. Revisit only with a non-AGPL option.`
Also update the `compress-pdf` row in `docs/SPEC.md` section 8.7: the library becomes "pdf-lib + canvas image re-compression (no AGPL libraries)".

No new npm packages are needed for this task (`fflate` is already installed for inflating compressed image data).

## Part A: `compress-pdf`

### A1. How compression works
Write the core as pure, testable modules in `src/lib/pdf/compress/`:

1. **Find images.** Load the PDF with pdf-lib, walk all indirect objects, and collect every stream whose dictionary has `/Subtype /Image`.
2. **Decide per image whether it can be re-compressed.** Skip (leave unchanged) any image that:
   - has `/ImageMask true`, or is itself used as an `/SMask` (soft mask) by another image
   - uses `/JBIG2Decode`, `/CCITTFaxDecode` or `/JPXDecode`, or has more than one filter
   - has `/BitsPerComponent` other than 8
   - has a colour space that isn't `/DeviceRGB`, `/DeviceGray`, or `/ICCBased` with N = 1 or 3. **Skip CMYK and Indexed** (re-encoding those risks wrong colours).
   - has a non-default `/Decode` array
   - is smaller than 10 KB (not worth it)
   An image that **has** an `/SMask` can still be re-compressed; keep its `/SMask` entry untouched.
3. **Decode:**
   - `/DCTDecode` (JPEG): decode the stream bytes with `createImageBitmap(new Blob([bytes], { type: 'image/jpeg' }))`.
   - `/FlateDecode` (raw pixels): inflate with `fflate`, undo PNG predictors if `/DecodeParms /Predictor` is 10 to 15 (skip the image for any other predictor value), and build RGBA pixels from 1 (gray) or 3 (RGB) colour components. Write this as a pure function `decodeFlateImage(bytes, width, height, colors, predictor, columns)` with unit tests, including each PNG filter type (None, Sub, Up, Average, Paeth).
4. **Downscale and re-encode as JPEG** on an `OffscreenCanvas` (with the smooth stepped downscaling from Prompt 04a): cap the longer side at the level's `maxDimension`, then encode at the level's `quality`. Gray images stay gray (`/DeviceGray`).
5. **Replace only if smaller.** If the new JPEG is smaller than the original stream, replace the stream's contents and update its dictionary: `/Filter /DCTDecode`, `/Width`, `/Height`, `/BitsPerComponent 8`, `/ColorSpace` (`/DeviceRGB` or `/DeviceGray`), and remove `/DecodeParms`. Otherwise leave it unchanged.
6. **Save** with `useObjectStreams: true`. Also remove document-level metadata, the same as the other PDF tools (Producer/Creator = ToolShark).
7. If the final file isn't smaller than the original, give back the original with the message "This PDF is already well optimised. We couldn't make it smaller."

Make the image decode/encode step an **injected interface** (`ImageCodec` with `decode` and `encode` methods), so the logic in steps 1, 2, 5 and 6 can be unit-tested in Node with a fake codec. The real codec (canvas-based) lives in the PDF worker, with a main-thread fallback like the image worker.

### A2. Levels and modes
- **Level mode** (default):
  - Light: max side 2400 px, quality 0.85
  - **Recommended** (default): max side 1600 px, quality 0.7
  - Strong: max side 1100 px, quality 0.5
- **Target size mode** ("Compress to under X KB", presets **100 KB, 200 KB, 500 KB, 1 MB**, or custom): try this ladder in order until the output is ≤ target (KB × 1000 bytes, same rule as the image compressor): (2400, 0.85), (1600, 0.7), (1400, 0.6), (1100, 0.5), (900, 0.45), (750, 0.4), (600, 0.35). If even the last step is too big, give back the smallest result with: "Couldn't get under X KB. Smallest possible: Y KB. This PDF has a lot of text or vector content that can't be shrunk further."
- **Speed:** decode each image **once** per job and reuse the decoded bitmap for each ladder step. Close bitmaps when done.

### A3. UI
- One PDF at a time (with the 200 MB guard from Prompt 05).
- Mode toggle (Level / Target size), the options above, and a "Compress PDF" button.
- Progress: "Compressing image 4 of 37".
- Result: original size, new size, % saved, number of images re-compressed and number skipped (with a short reason summary, e.g. "3 skipped: CMYK colour"), and a download of `report-compressed.pdf`.
- "Good to know": works best on scanned PDFs and PDFs with photos; text-only PDFs shrink little; images become JPEG, so very aggressive levels can blur small text in scans.

### A4. Tests (pdf-lib fixtures created inside the tests, plus a fake codec)
- A PDF with 2 large JPEG image streams: both are replaced, their dictionaries are updated correctly, and the output is smaller.
- Skip rules: an ImageMask, an image used as an SMask, a CMYK image, a JBIG2 image and a 16-bit image are all left **byte-for-byte unchanged**.
- An image that has an SMask is re-compressed, and its `/SMask` reference is still present afterwards.
- When the fake codec returns *bigger* bytes, the original stream is kept.
- The target-size ladder stops at the first step that fits, and returns the "couldn't get under" result when nothing fits.
- `decodeFlateImage`: each PNG filter type decodes correctly on a small hand-built example.

## Part B: `sign-pdf`

### B1. Creating a signature (three tabs)
- **Draw:** a signature pad on a canvas using pointer events (mouse, touch and pen), with `touch-action: none` so drawing on a phone doesn't scroll the page. Smooth strokes, pen colour black or blue, 3 thickness options, Undo last stroke, and Clear. Export as a PNG with a transparent background, trimmed to the drawn area plus a small padding.
- **Type:** a name input shown in **3 handwriting-style fonts**. Fonts must be **served locally**: download 3 SIL Open Font License fonts (for example Dancing Script, Great Vibes and Caveat) as `.woff2` files into `public/fonts/`, add `@font-face` rules, and include their license text files in `public/fonts/`. Wait for `document.fonts.load` before drawing the text to a canvas, then export a trimmed transparent PNG.
- **Upload:** an image of a signature (JPG/PNG/WebP), with a "Remove white background" option (pixels brighter than a threshold, default 230 on a 0 to 255 scale, become transparent, with a slider to adjust), then trim. Strip metadata. Write the background removal as a pure function on pixel arrays, with tests.
- A checkbox "Remember this signature on this device" (**off by default**). When on, save the PNG data URL to `localStorage` (wrapped in try/catch) and show it as a quick option next time, with a "Forget" button.

### B2. Placing the signature
- Show **one page at a time**, rendered large with pdf.js to fit the screen width, with Previous/Next page buttons and a page number input. Also show `PdfThumbnailGrid` (Prompt 05) for jumping between pages on desktop.
- "Place signature" puts the signature in the middle of the current page. The user can **drag** it, and **resize** it with a corner handle (aspect ratio locked). Works with mouse and touch.
- Multiple placements are allowed, on the same or different pages, each with a delete (×) button.
- Optional "Add date" button that places today's date as text (format `04 Dec 2026`; default font Helvetica from pdf-lib, size adjustable 8 to 24), also draggable.

### B3. Writing it into the PDF correctly
- Embed the signature PNG with pdf-lib and draw it with `page.drawImage`; draw dates with `page.drawText`.
- **Coordinate conversion** is the part most likely to go wrong. Screen positions (top-left origin, in CSS pixels of the rendered page) must be converted to PDF points (bottom-left origin), taking into account:
  - the render scale
  - the page's `/Rotate` value (0, 90, 180, 270). The user sees the rotated page, so the signature must land in the same visual spot and look upright to them.
  - the page's CropBox/MediaBox offset (the box doesn't always start at 0,0)
- Write this as a pure function `screenRectToPdf(rect, renderInfo)` in `src/lib/pdf/sign/coords.ts` that returns the PDF x, y, width, height and the rotation to apply to the drawn image. Test all 4 rotations and a non-zero CropBox origin. Example to include: a 612 × 792 page, rotation 0, scale 1, a box at screen (100, 100) sized 200 × 50 gives PDF x = 100, y = 642, width 200, height 50.
- Output `report-signed.pdf`.

### B4. Important notice
Show this clearly on the sign-pdf page, above the download button:
"This adds a visual signature (an image of your signature). It is not a certified digital signature such as DSC or Aadhaar eSign. Check whether the place you're submitting to accepts a visual signature."

## Part C: Registry, docs, commit
- Set `compress-pdf` and `sign-pdf` to `status: 'live'` (34 live).
- Update `docs/STATUS.md` (live tools, test count, what you tested by hand with which PDFs, size results for compression).
- Add decisions (the AGPL decision above, the fonts used and their licenses, the coordinate approach).
- Save this prompt as `docs/prompts/06-pdf-part2.md`.
- Commit `feat(pdf): add compress-pdf (image re-compression, no AGPL) and sign-pdf` and **push**.

## Acceptance criteria (all must be true)
1. `npm run check`, `npm test` and `npm run build` pass. The build still has 53 pages.
2. All unit tests listed in this prompt exist and pass.
3. **Compress, scanned PDF:** a real scanned PDF (several MB) at Recommended shrinks by at least 50%, opens correctly, and the text is still readable. Record the before and after sizes in STATUS.md.
4. **Compress, text PDF:** a text-only PDF either shrinks a little or shows the "already well optimised" message. It is never bigger than the original.
5. **Compress, target mode:** the 200 KB target on a scanned PDF gives ≤ 200,000 bytes, or the clear "couldn't get under" message with the smallest size.
6. **Compress, PDF with photos and a logo with transparency:** opens with no colour errors or black boxes.
7. **Sign:** a drawn signature placed on page 2 of a multi-page PDF appears in exactly the same spot in the downloaded file (check in Chrome's PDF viewer). Repeat on a page with rotation 90 (rotate a page with our own `rotate-pdf` tool to make a test file). The signature must look upright and in the right spot.
8. Drawing a signature works on a phone-sized screen (360px) with touch, without scrolling the page.
9. **No request goes to any external domain** on either page, including fonts (check the Network tab).
10. No AGPL package is installed. Run `npx license-checker --summary` (only as a one-off command, don't add it to `package.json`) and paste the summary into STATUS.md.
11. Committed **and pushed**.
