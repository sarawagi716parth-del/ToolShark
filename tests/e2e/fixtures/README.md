# E2E test fixtures

Small files used by the Playwright tests in `tests/e2e/`. Total about 2 MB. These ARE committed to git.
Created by Claude on 2026-12-04. Each file targets a specific behaviour; several were used to find and then verify fixes for real bugs.

| File | What it is | Used to check |
|---|---|---|
| `photo-gps.jpg` | 1200 × 900 JPEG, EXIF orientation 1, Make "TestPhone", GPS (28.6 N, 77.2 E). About 215 KB | Image compressor to 50 KB; EXIF/GPS removal |
| `photo-exif6-gps.jpg` | 800 × 600 stored pixels, **EXIF orientation 6** (a portrait phone photo), GPS, red marker in the stored top-left corner | Tools must show it upright (600 × 800); no EXIF in outputs; JPG to PDF upright |
| `motion-photo.jpg` | `photo-gps.jpg` + 3 KB of fake MP4 data after the end marker, containing the text `xyz+28.6000+077.2000/` | EXIF remover must drop data after EOI |
| `logo-alpha.png` | 400 × 400 PNG, blue circle on transparent background | PNG to JPG conversion (transparency to white) |
| `sample.heic` | 640 × 480 HEIC | HEIC to JPG |
| `text.pdf` | 5-page A4 text PDF. Info: Author "Jane Secret", Subject, Keywords, Title "Quarterly Report". XMP: `dc:creator` "Jane Secret", `xmp:CreatorTool` "SecretTool 9" | Merge/split/rotate/sign/compress outputs must not contain "Jane Secret" |
| `signtest.pdf` | 5 pages of 612 × 842: rotation 0, 90, 270 (CropBox offset 36,36), 0 (content starts with an unrestored `0.5 0 0 0.5 0 0 cm`), 180 | Merge page order; signature placement |
| `enc_user.pdf` | `text.pdf` encrypted with user password `1234` | "password-protected" message |
| `enc_owner.pdf` | `text.pdf` encrypted with **owner password only** (opens without a password, editing locked) | "locked against editing" message; PDF to JPG still works |
| `special-small.pdf` | 1 page, 4 images. `/I1`: 400 × 300 JPEG with EXIF orientation 6 inside the stream. `/I2`: 400 × 300 CMYK JPEG. `/I3`: 1200 × 900 JPEG logo with a colour-key `/Mask` array. `/I4`: 400 × 300 Flate RGB image with an `/SMask` | compress-pdf: `/I1` must stay 400 × 300 (not rotated); `/I2` untouched; `/I3` skipped as colour-key; `/I4` keeps its SMask |
| `scan-a85-chain.pdf` | 2-page scan made by reportlab; images use `[/ASCII85Decode /DCTDecode]` | compress-pdf must re-compress both images and replace the chain with a single `/DCTDecode` |

Behaviour measured by Claude on 2026-12-04, after prompt 06a (all fixed):
- `special-small.pdf` at Recommended: 605.6 KB → 257.1 KB, "2 images re-compressed · 3 skipped (1 CMYK colour, 1 colour-key transparency, 1 soft mask)". `/I1` stays 400 × 300; `/I2` and `/I3` byte-identical; `/I4` keeps its SMask.
- `scan-a85-chain.pdf` at Recommended: 606,678 → 197,248 bytes (67.5% smaller), "2 images re-compressed", filters become a single `/DCTDecode`. Target 500 KB: 287,394 bytes.
- `enc_owner.pdf` in merge: "This PDF is locked against editing by its creator..." with a link to `/pdf/pdf-to-jpg/`; it converts to 5 images in PDF to JPG.
- `text.pdf` signed: page 1 goes from 0 to 1 image XObject; no "Jane Secret" in the output.
- `sample.heic` → `sample.jpg`, 640 × 480.
- `motion-photo.jpg` in EXIF remover → `motion-photo-clean.jpg`, ends at EOI, trailer gone, page mentions "extra data".
