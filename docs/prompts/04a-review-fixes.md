# Prompt 04a: Fixes from Claude's review of prompts 03 and 04

Read `AGENTS.md`, `docs/SPEC.md` and `docs/STATUS.md` before starting. Follow AGENTS.md for the whole task. This is a fix task from a code review. Do only what is listed here.

## Fix 1 (important, privacy): EXIF remover leaves data that sits after the image

**Problem:** `stripJpegMetadata` in `src/lib/image/stripMetadata.ts` copies everything from the first SOS marker to the end of the file, unchanged. Many phone photos carry extra data **after** the image's end marker (EOI, `FF D9`): Samsung and Google Pixel "motion photos" append an MP4 video (which can contain a GPS location), and iPhone and Samsung photos append secondary images via MPF. The tool currently keeps all of this and still tells the user "No metadata found", which breaks the main promise of the tool.

**What to change in `stripJpegMetadata`:**
1. After the first SOS, don't copy to the end of the file. Walk through the compressed image data to find the real end of the **primary** image:
   - Inside compressed data, `FF 00` is an escaped data byte and `FF D0` to `FF D7` are restart markers. Both are part of the data, so keep going.
   - `FF D9` is EOI. Keep the bytes up to and including it, then **stop and drop everything after it**.
   - Any other `FF xx` marker between scans (progressive JPEGs have DHT, SOS, DRI etc. between scans) has a 2-byte length. Skip over its whole payload using the length, and don't scan inside the payload for `FF D9`. If that marker is APP1, APP13 or COM, drop it; otherwise keep it.
2. Also drop **APP2 segments whose payload starts with `MPF\0`** (Multi-Picture Format index, which points to the trailing images we're removing). Keep APP2 segments that start with `ICC_PROFILE\0` (colour profile).
3. Return how many bytes of trailing data were removed, along with the cleaned bytes. Change the return type to `{ bytes: Uint8Array; trailingBytesRemoved: number }` and update callers.
4. In the EXIF remover UI, if `trailingBytesRemoved > 0`, show: "Also removed X KB of extra data hidden after the image (for example a motion photo video or extra pictures)." Before cleaning, if the original file has data after EOI, show it in the metadata list as "Extra embedded data: X KB".
5. **Tests** (hand-built byte arrays, like the existing tests):
   - JPEG + 5000 bytes of trailer after EOI: output ends exactly at EOI, `trailingBytesRemoved` = 5000.
   - A two-scan (progressive-style) JPEG where a DHT segment *between* the scans contains the bytes `FF D9` in its payload: the stripper doesn't stop early, and both scans are kept.
   - Compressed data containing `FF 00` and `FF D3`: both kept, not treated as markers.
   - APP2 `MPF\0` removed, APP2 `ICC_PROFILE\0` kept.
   - The existing tests still pass (update them for the new return type).

## Fix 2 (privacy): "Already under target" returns the original file with its metadata

**Problem:** in `image-compressor` (and `image-resizer` with max KB), when the original is already under the target, the original file is returned unchanged, GPS included. Every other path re-encodes through the canvas, which drops metadata. A user uploading this photo to a portal would unknowingly share their location.

**What to change:** in the "already under target" path, if the file is a JPEG, run `stripJpegMetadata` on it (lossless, and makes it slightly smaller) and return the cleaned bytes. If it's a PNG, run `stripPngMetadata`. Keep the note "Already under X KB", plus "(metadata removed)".

## Fix 3 (memory): compressor keeps every trial encode in memory

**Problem:** in `processImageOp`'s `compressToTarget` branch, the `cache` Map keeps every encoded Blob from the search (up to about 70). For a 12 MP photo the early high-quality encodes are several MB each, so a batch can use hundreds of MB and crash the tab on a phone.

**What to change:** only keep Blobs whose size is **≤ the target**, and only keep the best one: the highest scale, then the highest quality at that scale. Throw away every over-target Blob right after reading its size. The final result must still come from that kept Blob, so it isn't encoded again.

## Fix 4 (quality): downscaling looks jagged, especially for signatures

**Problem:** nowhere in the code sets image smoothing quality. Shrinking a big photo to 140 × 60 (signature) or 200 × 230 (exam photo) in one step gives jagged, aliased edges and hard-to-read signatures.

**What to change** in `renderCanvasBlob` / the draw helper in `imageProcessor.ts`:
1. Always set `ctx.imageSmoothingEnabled = true` and `ctx.imageSmoothingQuality = 'high'` before drawing.
2. When the image is being shrunk to less than half its size, shrink in steps: halve the width and height repeatedly on an intermediate canvas until the next halving would go below the target, then do the final draw at the exact target size. Use `OffscreenCanvas` in the worker and a normal canvas in the fallback. Write the step-size maths as a pure function `computeDownscaleSteps(srcW, srcH, dstW, dstH)` in `resizeMath.ts`, with tests (e.g. 4000 × 3000 to 200 × 150 gives steps 2000 × 1500, 1000 × 750, 500 × 375, 250 × 188, then the final 200 × 150).
3. This applies to the compressor's scaling as well as the resizer.

## Fix 5 (UX): downloaded files have the same name as the original

**Problem:** compressing `photo.jpg` downloads `photo.jpg`, so users can't tell the files apart and may overwrite the original.

**What to change:** name outputs like this:
- Compressor: `photo-50kb.jpg` (the target in KB)
- Resizer: `photo-200x230.jpg` (the final size)
- EXIF remover: `photo-clean.jpg`
- HEIC to JPG: `photo.jpg` (the extension already changes, so this is fine as is)
- Image converter: new extension; if the extension doesn't change (JPG to JPG), add `-converted`

Put this in one helper, `outputFilename(original, suffix, newExt)`, in `src/lib/shared/files.ts`, with tests. ZIP files keep their current names.

## Fix 6 (robustness): a crashed worker isn't terminated

In `src/lib/image/workerClient.ts`, `handleError` sets `sharedWorker = null` without calling `terminate()` on the broken worker. Call `worker.terminate()` first. Keep the main-thread fallback, but if the main-thread attempt also fails, reject with: "This image is too large for your device's memory. Try a smaller image or close other tabs."

## Fix 7: Docs
1. Add to `docs/BACKLOG.md` under "Ideas from builds": "`src/pages/[category]/[tool].astro` imports every tool component (30 now, about 47 at the end of v1). If it gets hard to manage, split into one `<CategoryTools>` Astro component per category, each holding that category's imports and switch."
2. Add this line under "Review log" in `docs/STATUS.md`:
   `2026-12-04, Claude reviewed prompts 03 and 04: check/test/build pass (119 tests, 53 pages), date tests pass in UTC-8, UTC+5:30 and UTC+14, age/working-days/weekday logic matches Python on 4,007 random date pairs, 0 npm vulnerabilities, all 27 live pages smoke-tested at 1280px and 360px with no errors or external requests, heic-to lazy-loads correctly. Real 12 MP photo compressed to 47,664 B (50 KB target) and 19,882 B (20 KB target). Issued fix prompt 04a (trailing-data privacy leak in EXIF remover, metadata kept on already-small files, compressor memory, downscale smoothing, output filenames, worker terminate).`
3. Save this prompt as `docs/prompts/04a-review-fixes.md`.

## Acceptance criteria
1. `npm run check`, `npm test` and `npm run build` pass.
2. All tests listed above exist and pass.
3. In the browser: take any JPEG, append some junk bytes to its end (for example `copy /b photo.jpg + junk.bin motion.jpg` on Windows), and run it through the EXIF remover. The UI reports the extra data, the output ends at EOI, and the output still opens correctly.
4. Resize a large photo with the "Exam form signature" preset (140 × 60). The edges look smooth, not jagged. Describe what you saw in STATUS.md.
5. Compressing a 10-photo batch still works, and the page stays responsive.
6. No new npm packages.
7. Commit message: `fix(image): strip trailing data, clean already-small files, lower memory, smoother downscaling, clearer filenames`.

## Do NOT do in this task
- Don't build PDF or developer tools.
- Don't do the `[tool].astro` split now (it's backlog only).

When finished, print the summary required by AGENTS.md.
