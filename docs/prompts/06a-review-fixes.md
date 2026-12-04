# Prompt 06a: Fixes from Claude's review of prompts 05 and 06

Read `AGENTS.md`, `docs/SPEC.md`, `docs/STATUS.md` and `qa-fixtures/README.md` before starting. Follow AGENTS.md for the whole task, including pushing at the end. This is a fix task from a code review. Do only what is listed here.

First, add `qa-fixtures/` to `.gitignore`. These files are for manual testing only and must not be committed.

## Fix 1 (bug): compress-pdf rotates JPEG images that carry an EXIF orientation tag

**Problem:** `createBrowserImageCodec().decodeJpeg` in `src/lib/pdf/compress/canvasCodec.ts` decodes PDF image streams with `createImageBitmap` using the browser defaults. Browsers apply the JPEG's EXIF orientation and embedded colour profile, but **PDF viewers ignore both** inside a PDF. So when a PDF contains a JPEG with EXIF orientation 6 (very common: phone portrait photos embedded as-is by many tools), the compressed PDF shows that image rotated 90° and squashed into its old box.

**Proof from the review:** `qa-fixtures/special.pdf`, top-left image. Before compression the red marker is in the image's top-left corner; after "Recommended" it moved to the top-right and the picture is rotated.

**What to change:**
1. Before decoding a DCT stream, run it through `stripJpegMetadata` (from `src/lib/image/stripMetadata.ts`) to remove the APP1 (EXIF) segments, so no orientation tag is left for the browser to apply. Do this only for decoding; the decision whether to replace the stream is unchanged.
2. Call `createImageBitmap(blob, { colorSpaceConversion: 'none' })` for both `decodeJpeg` and `decodeRgba`, so the browser doesn't colour-convert pixel values.
3. Unit test: a hand-built JPEG byte array with an APP1 EXIF segment goes through the "prepare for decode" helper and comes out without APP1, with every other byte unchanged.

## Fix 2 (privacy): rotate, sign and compress keep the hidden XMP metadata

**Problem:** `sanitizePdfMetadata` in `src/lib/pdf/loadPdf.ts` cleans the Info dictionary but leaves the **XMP metadata stream** (`/Metadata` in the document catalog), which usually holds the same author name and creator tool.

**Proof from the review:** with `qa-fixtures/text.pdf`, the outputs of **rotate, sign and compress** still contain "Jane Secret" and "SecretTool 9". Merge, extract and split are clean, because they build new documents.

**What to change:**
1. In `sanitizePdfMetadata`, delete the catalog's `/Metadata` entry (`doc.catalog.delete(PDFName.of('Metadata'))`).
2. Add one test file, `src/lib/pdf/metadataPrivacy.test.ts`, that builds a fixture with pdf-lib (Info Author "Jane Secret" **plus** a catalog `/Metadata` XMP stream containing `<dc:creator>Jane Secret</dc:creator>`), runs **every** PDF operation on it (merge, extract, split, rotate, images-to-PDF where it applies, sign, and compress with a fake codec in both modes), and checks that no output's bytes contain `Jane Secret`. Treat the output as raw bytes and search them as latin1 text.

## Fix 3 (memory): compress-pdf keeps every decoded page image in memory at once

**Problem:** `compressPdf` decodes **all** images first and keeps them until the end. My original Prompt 06 told you to "decode each image once and reuse it", so this is my mistake, not yours. It makes memory grow with page count: in the review, Chrome's total memory peaked at 1.2 GB for a 12-page scan and **2.7 GB for a 40-page scan**. On a phone that will crash the tab.

**New design (replace the current one):**
- **Level mode:** for each image in turn: decode, encode at the level's settings, `dispose()` the decoded image straight away, then replace the stream if the result is smaller. Only one decoded image exists at any time.
- **Target size mode:**
  1. **Quick exit:** if the original file is already ≤ the target, return it straight away with the notice "Already under X KB. No compression needed."
  2. For each image in turn: decode **once**, encode it at **every** ladder step, keep only the encoded bytes (and only those smaller than the original stream), then `dispose()` the decoded image before moving to the next image.
  3. Then, for each ladder step in order: put that step's bytes (or the original stream where no smaller version exists) into every image, save, and stop at the first step whose output fits. No decoding happens in this phase.
- The raw pixel array from `decodeFlateImage` must also only exist while its own image is being processed.
- **Tests (fake codec):** count how many decoded images are alive at the same time (increment on decode, decrement on dispose) and assert the maximum is **1** in both modes. Also check that target mode returns the original immediately when it's already under the target.

## Fix 4 (bug): images using a filter chain are always skipped

**Problem:** the "skip images with more than one filter" rule was in my Prompt 06 spec, and it's too strict. Real PDFs use chains like `[/ASCII85Decode /DCTDecode]` (reportlab, a common Python PDF generator used for invoices and statements) and `[/FlateDecode /DCTDecode]` (some scanners). Right now these PDFs compress by **0%**.

**Proof from the review:** a 44 MB reportlab-made scan gave "0 images re-compressed · 12 skipped (multiple filters)". Use `qa-fixtures/scan_a85_chain.pdf` to reproduce.

**What to change:**
1. Accept a chain when **every filter except the last** is `ASCII85Decode`, `ASCIIHexDecode` or `FlateDecode`, and **the last** is `DCTDecode` or `FlateDecode`.
2. `DecodeParms` may be a single dict or an array that lines up with the `Filter` array. Use the entry that belongs to each filter. If any filter *before the last* has a `Predictor` other than 1, skip the image with reason "unsupported filter chain".
3. Undo the outer filters first, in order, with small pure decoders in `src/lib/pdf/compress/filters.ts`: `decodeAscii85` (handles `z` and the `~>` end marker), `decodeAsciiHex` (handles whitespace, an odd final digit, and the `>` end marker), and Flate through `fflate`. Then handle the final filter exactly as today.
4. A replaced image gets a **single** `/Filter /DCTDecode` and no `/DecodeParms`.
5. Tests: `decodeAscii85` and `decodeAsciiHex` on known examples (including `z` and odd-length hex). A pdf-lib fixture with an `[/ASCII85Decode /DCTDecode]` image gets replaced (fake codec). A chain with a Predictor on the outer Flate is skipped.

## Fix 5 (quality): colour-key masked images get a halo

**Problem:** images with a `/Mask` **array** (colour-key masking, which means "treat these exact colours as transparent") are re-compressed. JPEG slightly changes colours, so pixels near the masked colour stop being transparent. In the review this produced a faint ring around a logo (412 to 619 stray pixels).

**What to change:** skip images whose `/Mask` is an array, with skip reason "colour-key transparency". A `/Mask` that is a **stream** (a stencil mask) is fine and should stay as it is. Add a test for both cases.

## Fix 6 (UX): PDFs locked only against editing are called "password-protected"

**Problem:** many PDFs (some e-statements, e-books, government forms) are encrypted with only an *owner* password. They open in any viewer without asking for a password, but they're locked against editing. pdf-lib refuses all encrypted PDFs, so users see "This PDF is password-protected. Remove the password first" about a file that opens fine for them, which is confusing.

**Proof from the review:** `qa-fixtures/enc_owner.pdf` gives the same "password-protected" message as `enc_user.pdf`.

**What to change:**
1. When pdf-lib throws its encryption error, check with pdf.js (lazy-loaded through the existing `loadPdfJs`, **only** on this error path) whether the file opens with an **empty** password.
   - Opens with an empty password: show "This PDF is locked against editing by its creator. It opens without a password, but ToolShark can't change locked PDFs yet. You can still turn its pages into images with PDF to JPG." Link "PDF to JPG" to `/pdf/pdf-to-jpg/`.
   - Needs a password: keep the current message.
2. Check that `pdf-to-jpg` works with `enc_owner.pdf`. pdf.js can open it, so it should convert normally.
3. Add to `docs/BACKLOG.md`: "Edit owner-locked PDFs (evaluate @cantoo/pdf-lib decryption support)" and "Password entry for user-password PDFs in pdf-to-jpg (pdf.js supports passwords)".

## Fix 7 (licences): ship third-party licence notices

**Problem:** the built site ships no licence notices. pdf.js (Apache-2.0), React, pdf-lib, fflate, exifr (MIT) and **heic-to (LGPL-3.0, which bundles the libheif library and its HEVC decoder)** all require their notices to go along with the code we distribute. I recommended heic-to in Prompt 04 without flagging its licence, so this one's on me too. LGPL is fine for us as long as the library stays a separate, unmodified file (it already is a separate lazy-loaded chunk), we include its licence text, and we point to its source.

**What to change:**
1. Add `scripts/generate-third-party-notices.mjs`, run from both `predev` and `prebuild` (next to the pdf.js asset copy). It:
   - takes every package in `dependencies` **except** the build-only ones (`astro`, `@astrojs/react`, `@tailwindcss/vite`, `tailwindcss`), plus all of their own production dependencies, recursively (read each package's `package.json` in `node_modules`)
   - writes `public/third-party-notices.txt` with, for each package: name, version, licence, repository URL, and the full text of its LICENSE / LICENCE / COPYING file (also NOTICE, if one exists)
   - add `public/third-party-notices.txt` to `.gitignore`, because it's generated
   - put the core in an exported function so a test can call it
2. Add a simple page `src/pages/licenses.astro` (URL `/licenses/`) that:
   - says ToolShark is built with open-source software and links to `/third-party-notices.txt`
   - lists the 3 signature fonts with links to their OFL files in `/fonts/`
   - has a short **heic-to** section: it's under LGPL-3.0, includes the libheif library and its HEVC decoder (LGPL-licensed), is loaded as a separate unmodified file only when the HEIC tool is used, and links to its source at the exact installed version (e.g. `https://github.com/hoppergee/heic-to`, tag matching the version in `package-lock.json`) and to `https://github.com/strukturag/libheif`.
   - includes the full **GPL-3.0** licence text as a downloadable file `public/licenses/GPL-3.0.txt`, because LGPL-3.0 builds on top of GPL-3.0's text. (The LGPL-3.0 text itself is already in heic-to's LICENSE file, which the generated notices include.) Download the official text **once**, while doing this task, from `https://www.gnu.org/licenses/gpl-3.0.txt` and commit it as a static file. Never fetch anything at runtime.
3. Add an "Open-source licences" link in the footer on every page.
4. Test: calling the generator function on the real `node_modules` returns an entry for every runtime package (react, react-dom, scheduler, pdf-lib, pdfjs-dist, fflate, exifr, heic-to and their dependencies), each with non-empty licence text. Also check that if a new runtime dependency is added to `package.json` without a licence file, the test fails with a clear message.
5. Add a DECISIONS.md entry for the licence notices and the LGPL handling for heic-to.

## Fix 8 (text): two wording problems
1. The target-mode "couldn't get under" notice blames "a lot of text or vector content". That's wrong for image-only scans. Change it to: `Couldn't get under X KB. Smallest possible: Y KB. Try a larger target, or split the PDF and compress the parts separately.`
2. The compress-pdf "How to use" text in `src/data/toolGuides.ts` says "download your -compressed.pdf file". Change it to "download the compressed PDF (its name ends in -compressed.pdf)."

## Fix 9: Docs
1. Add to `docs/BACKLOG.md`: "compress-pdf target mode: optional 'Convert to grayscale' step for document scans, to get under small limits like 200 KB more often."
2. Add this line under "Review log" in `docs/STATUS.md`:
   `2026-12-04, Claude reviewed prompts 05 and 06: 168 tests pass, 53 pages, 0 vulnerabilities, no AGPL; all 34 live pages smoke-tested at 1280px/360px with no errors or external requests. Signature placement verified exact and upright on rotation 0/90/180/270, a CropBox offset page and an unrestored-CTM page. JPG-to-PDF output has no EXIF/GPS and portrait photos are upright. PDF-to-JPG 12 pages at 150 DPI in 3.7 s. Compress: single-DCT scans 92% smaller (12 pages 33.8 MB to 2.7 MB, 40 pages 112.9 MB to 9 MB). Issued fix prompt 06a: EXIF rotation bug in compress, XMP metadata leak in rotate/sign/compress, compress memory growth (2.7 GB peak at 40 pages), filter-chain images skipped (0% on reportlab scans), colour-key halo, owner-locked PDF message, missing licence notices (incl. LGPL heic-to), two wording fixes.`
3. Save this prompt as `docs/prompts/06a-review-fixes.md`.

## Acceptance criteria
1. `npm run check`, `npm test` and `npm run build` pass. The build has 54 pages (the new `/licenses/` page).
2. All tests listed above exist and pass.
3. **`qa-fixtures/special.pdf`** compressed at Recommended and opened in Chrome: the top-left image looks the **same way round** as the original (red marker top-left, not rotated); the CMYK image is untouched; the result panel lists the colour-key image as skipped.
4. **`qa-fixtures/scan_a85_chain.pdf`** compressed at Recommended: at least 50% smaller, and pages look right.
5. **`qa-fixtures/text.pdf`** through rotate, sign and compress: open each output in a text editor and search for `Jane Secret`. It must not be found.
6. **`qa-fixtures/enc_owner.pdf`** in merge shows the new "locked against editing" message; **`enc_user.pdf`** still shows "password-protected"; `enc_owner.pdf` converts fine in PDF to JPG.
7. **Memory:** compress a 10-page and a 40-page scanned PDF (your own scans, or make them with JPG to PDF from phone photos) at Recommended and at Target 500 KB. Watch the tab in Chrome's Task Manager (Shift+Esc), "Memory footprint" column. The peak for 40 pages should be close to the peak for 10 pages (not about 4× higher). Record both numbers in STATUS.md.
8. `/licenses/` works, the footer link is on every page, `/third-party-notices.txt` lists heic-to with its LGPL licence text and pdfjs-dist with its Apache-2.0 text, and none of this makes any external request at runtime.
9. No new runtime npm packages.
10. Committed **and pushed**. Commit message: `fix(pdf): EXIF-safe decode, strip XMP, one-image-at-a-time compression, filter chains, colour-key skip, owner-locked message, licence notices`.
