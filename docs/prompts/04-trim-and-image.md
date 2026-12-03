# Prompt 04: Trim v1 + 5 Image Tools

Read `AGENTS.md`, `docs/SPEC.md` (it has just been replaced with a trimmed version) and `docs/STATUS.md` fully before writing any code. Follow AGENTS.md for the whole task.

## Goal of this task
1. Trim the site from 8 categories / 57 tools to **7 categories / 44 tools**, exactly as listed in the new SPEC.md section 8.
2. Build the **5 Image tools** from SPEC.md section 8.6, plus the shared file-handling UI and image worker that the PDF tools will reuse later.

## Part A: Trim the registry (do this first, commit separately)

### A1. Registry changes in `src/data/tools.ts`
- **Remove the `converters` category.**
- **Remove these 13 tools** completely: `length-converter`, `weight-converter`, `temperature-converter`, `data-storage-converter`, `unit-converter`, `dpi-print-size-calculator`, `excel-to-json`, `barcode-generator`, `markdown-to-html`, `svg-to-png`, `image-to-ico`, `reorder-pdf`, `watermark-pdf`.
- **Move** `color-converter` and `px-to-rem-converter` to the `developer` category, and `cooking-converter` to the `everyday` category. Keep their slugs. Their URLs become `/developer/color-converter/`, `/developer/px-to-rem-converter/` and `/everyday/cooking-converter/`.
- Update descriptions and keywords so they match the new SPEC table text (for example `qr-code-generator` now mentions Wi-Fi and contact).
- Make the registry order inside each category match the SPEC order. The SPEC lists the highest-demand tools first, and category pages should show them in that order.
- Update `src/data/tools.test.ts`: **7** categories, **44** tools, plus the existing checks.

### A2. Everything else that referenced the old list
- The nav, home page category grid, mobile menu, home search and any hard-coded category lists must show 7 categories. Search the codebase for `converters` and for each removed slug, and remove every leftover reference.
- Remove the entries for the removed tools from `src/data/toolGuides.ts`, if any exist.

### A3. Docs
- Add to `docs/DECISIONS.md`:
  `D-013 (2026-12-04) Trimmed v1 from 57 to 44 tools, 8 to 7 categories. Why: basic unit converters are answered directly in Google search results and bring little traffic; several other tools (excel-to-json, barcode, markdown-to-html, svg-to-png, image-to-ico, reorder-pdf, watermark-pdf) have small audiences. Effort moves to image and PDF tools, which have the highest search demand and match ToolShark's privacy edge. Image and PDF now come before developer tools in the build order. color-converter and px-to-rem-converter moved to developer; cooking-converter moved to everyday.`
- In `docs/BACKLOG.md`, add a section "Cut from v1 on 2026-12-04 (may return later)" that lists all 13 removed tools by slug.
- Update `docs/STATUS.md` to the new build order (SPEC.md section 12).

### A4. Check and commit
`npm run check`, `npm test` and `npm run build` must pass. The build must produce 1 home + 7 category pages + 44 tool pages + 404 = **53 pages**. Commit message: `refactor: trim v1 to 44 tools across 7 categories`.

## Part B: Shared file-handling building blocks

These will be reused by all image and PDF tools, so build them carefully.

### B1. `src/components/ui/FileDropzone.tsx`
- Drag and drop area, plus a "Choose files" button (a hidden `<input type="file">`), plus paste-from-clipboard support (Ctrl+V / Cmd+V) while the tool page is open.
- Props: `accept` (MIME types and extensions), `multiple`, `maxFiles` (default 20), `maxFileSizeMB` (default 50), `onFiles(files: File[])`.
- Reject wrong file types and too many files with a clear inline message listing what was rejected and why. Files over `maxFileSizeMB` are accepted but show a warning: "Large file, this may be slow on phones".
- Keyboard accessible: the area is focusable, and Enter or Space opens the file picker.
- Shows the privacy line: "Your files never leave your device."

### B2. `src/components/ui/FileQueue.tsx`
- A list of files with thumbnail (for images), name, original size, status (waiting, processing, done, error), result size and % saved when done, a per-file Download button, and a Remove button.
- "Download all" button: one file downloads directly; more than one downloads a ZIP named after the tool (e.g. `toolshark-compressed-images.zip`).
- "Clear all" button.
- Every object URL created for previews and downloads must be revoked when a file is removed or the list is cleared, so memory isn't leaked.

### B3. `src/lib/shared/files.ts` (with tests)
- `formatBytes(bytes)`: e.g. `1536` gives `"1.5 KB"`, `1048576` gives `"1 MB"` (1 KB = 1024 bytes here, for display only)
- `percentSaved(original, result)`
- `renameWithExtension(filename, newExt)`: `photo.HEIC` + `jpg` gives `photo.jpg`; `my.photo.png` + `webp` gives `my.photo.webp`; a name with no extension just gets the new one added
- `makeZip(files: {name, data}[]): Promise<Blob>` using `fflate` (**allowed new package**, it's small). Duplicate names get `-2`, `-3` suffixes.

### B4. Image worker: `src/workers/image.worker.ts`
- Decodes with `createImageBitmap(blob, { imageOrientation: 'from-image' })` so phone photos aren't sideways. Draws on an `OffscreenCanvas`. Encodes with `convertToBlob({ type, quality })`.
- Accepts messages like `{ id, op: 'encode' | 'compressToTarget' | 'resize', file, options }`, and replies with `{ id, ok, blob, width, height, error }`. Can also send progress messages.
- Create it with `new Worker(new URL('../workers/image.worker.ts', import.meta.url), { type: 'module' })`, through a small wrapper `src/lib/image/workerClient.ts` that gives back Promises.
- **Fallback:** if `OffscreenCanvas` or `createImageBitmap` isn't available (older Safari), run the same code on the main thread with a normal `<canvas>`. Keep the encode logic in one shared module used by both paths, so it isn't written twice.
- Processing runs one file at a time, so a 20-photo batch doesn't run out of memory on a phone.
- Free the memory of each bitmap after use (`bitmap.close()`).

## Part C: The 5 Image tools

Logic goes in `src/lib/image/`, UI in `src/components/tools/image/`. Each tool page gets its "How to use" text in `toolGuides.ts`. "Formula used" is not needed for image tools; use a "Good to know" section instead (2 to 4 bullet points, for example "Everything runs on your device").

### C1. `image-compressor` (highest priority, build first)
This tool is mainly for people filling exam and government forms, who need a photo "under 50 KB" or similar.

- Inputs: target size presets **20 KB, 50 KB, 100 KB, 200 KB, 500 KB**, plus Custom (5 to 5000 KB). Output format: JPG (default) or WebP. Multiple files.
- **KB rule:** treat the target as `KB × 1000` bytes. Some portals count 1 KB as 1000 bytes and some as 1024, so aiming for 1000 makes the file pass on both. Explain this in one line under the presets.
- **Algorithm** (write it as a pure function in `src/lib/image/targetSize.ts` that takes an `encode(quality, scale) => Promise<number /*bytes*/>` function as a parameter, so it can be unit-tested with a fake encoder and no canvas):
  1. Start at scale 1.0. Binary search quality between 0.05 and 0.95 for up to 8 steps, and keep the **highest** quality whose output is ≤ target.
  2. If even quality 0.05 is over the target, multiply the scale by `sqrt(target ÷ size at quality 0.05) × 0.95` and search again. Repeat up to 6 times. Never go below 50 px on the shorter side.
  3. If the target still can't be met, return an error: "Couldn't get this image under X KB. Try a larger target."
  4. If the original file is **already** under the target and is in the requested format, return it unchanged with the note "Already under X KB".
- Output: the compressed image, its exact byte size shown in KB (1000 bytes) and in bytes, final dimensions, and % saved. **The output must never be over the target.**
- Unit tests with a fake encoder: the result is always ≤ target; it picks the highest passing quality; it scales down when needed; it returns an error when it's impossible; it returns the original when the original is already small enough.

### C2. `image-resizer`
- Modes: by pixels (width and height, lock aspect ratio on by default), by percentage, or by **preset**:
  - Indian passport photo, 2 × 2 in: 600 × 600 px
  - Passport photo 35 × 45 mm: 413 × 531 px
  - Exam form photo: 200 × 230 px
  - Exam form signature: 140 × 60 px
  - Square: 1080 × 1080 px
  - Each preset shows a one-line description. Add the note: "Always check your form's exact size requirement."
- When the target ratio differs from the image: **Crop to fill** (centre crop, default) or **Fit inside** (pad with white).
- Optional "Max file size (KB)" field. When set, **reuse the image-compressor's target-size function** after resizing. Don't copy the code.
- Output format: JPG, PNG or WebP. JPG fills transparent areas with white.
- Unit tests for the size and crop maths, as pure functions in `src/lib/image/resizeMath.ts`: aspect-lock rounding, crop rectangle for fill, padding offsets for fit. Example: a 4000 × 3000 image with crop-to-fill to 600 × 600 gives a source crop of 3000 × 3000 starting at x = 500, y = 0.

### C3. `heic-to-jpg`
- Accepts `.heic` and `.heif` (iPhone photos). Output JPG (quality slider, default 0.9) or PNG. Multiple files.
- Use `heic-to` (**allowed new package**). If it doesn't install or doesn't work in the browser under the COOP/COEP headers, use `heic2any` instead and record why in DECISIONS.md.
- If possible, load the HEIC library only on this page and only when a file is added (dynamic `import()`), so other pages don't download it.
- Clear error for files that aren't really HEIC.

### C4. `image-converter`
- Inputs: JPG, PNG, WebP, AVIF, GIF (first frame only, say so in the UI) and BMP. Outputs: JPG, PNG or WebP, with a quality slider for JPG and WebP.
- Check whether the browser can decode AVIF. If it can't, show "Your browser can't open AVIF files. Try Chrome or Firefox." instead of failing silently.
- JPG output fills transparency with white.

### C5. `exif-remover`
- For each file, show what metadata was found, in a simple list: camera make and model, date taken, GPS location (as latitude, longitude text, **no map**, since a map would load external tiles), software, and a count of other tags. Use `exifr` (**allowed new package**) to read it.
- Show a clear warning banner when GPS data is found: "This photo contains your location."
- **Removing metadata without losing quality:**
  - JPEG: remove the APP1 (EXIF and XMP), APP13 (IPTC) and COM segments by editing the file bytes directly. Keep everything else, including APP0 and the APP2 ICC colour profile. Write this as a pure function `stripJpegMetadata(bytes: Uint8Array): Uint8Array` in `src/lib/image/stripMetadata.ts`.
  - PNG: remove the `eXIf`, `tEXt`, `iTXt` and `zTXt` chunks the same way (`stripPngMetadata`).
  - Other formats: re-encode through the canvas, and tell the user it was re-encoded.
  - **Orientation catch:** if a JPEG's EXIF orientation is not 1 (normal), removing EXIF would make the photo appear rotated. In that case re-encode through the canvas with `imageOrientation: 'from-image'` instead, and tell the user.
- Unit tests for both strip functions using small **hand-built byte arrays** (start marker, an APP0 segment, an APP1 segment with fake EXIF bytes, a COM segment, a tiny scan, end marker). Check that the removed segments are gone and everything else is byte-for-byte identical. Do the same for PNG chunks (CRC values can be fake, since the function doesn't check them).
- After stripping, re-read the output with `exifr` in the UI and show "No metadata found" to confirm.

## Part D: Registry, docs, commit
- Set the 5 image tools to `status: 'live'`.
- Update `docs/STATUS.md` (live tool count, test count, anything skipped), and `docs/DECISIONS.md` (worker design, HEIC library choice, ZIP library).
- Save this prompt as `docs/prompts/04-trim-and-image.md`.
- Commit message for Parts B to D: `feat(image): add 5 live image tools, file dropzone, queue, zip and image worker`.

## Acceptance criteria (all must be true)
1. `npm run check`, `npm test` and `npm run build` pass. The build has 53 pages.
2. The registry has 7 categories and 44 tools, and no page, nav link or search result shows a removed tool or the `converters` category.
3. Compress a real 2 to 5 MB phone photo to **50 KB**: the output is **≤ 50,000 bytes**, opens correctly, and isn't rotated. Do the same for 20 KB. Record the actual byte sizes in STATUS.md.
4. Resize with the "Exam form photo" preset plus max 50 KB: the output is exactly 200 × 230 px and ≤ 50,000 bytes.
5. A photo with GPS data, run through the EXIF remover: the output shows no metadata when re-read, and for a JPEG with orientation 1 the output is byte-identical to the original except for the removed segments.
6. The page stays responsive (you can scroll and click) while a batch of 10 photos is being compressed.
7. No request goes to any external domain on any image tool page (check the browser Network tab).
8. Every image tool works at 360px width, and drag and drop, file picker and paste all work on desktop.
9. Only these new packages were added: `fflate`, `exifr`, `heic-to` (or `heic2any`).
10. If you don't have a HEIC file to test with, say so in STATUS.md. Don't mark C3 as tested.

## Do NOT do in this task
- Don't build PDF or developer tools.
- Don't add the shark or animations.
- Don't add a cropping UI with drag handles (centre crop is enough for v1; add the idea to BACKLOG.md).

When finished, print the summary required by AGENTS.md.
