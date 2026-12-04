Read `AGENTS.md`, `docs/SPEC.md`, `docs/STATUS.md` and `tests/e2e/fixtures/README.md` before starting. Prompts 01 to 06a are done and Claude has verified 06a, so **every test in this prompt is expected to pass**. Follow AGENTS.md for the whole task, including pushing at the end.

## Why this task exists
Until now you've tested file tools by uploading files through the browser subagent. Antigravity asks the user to approve **every** browser file upload, even in Turbo mode, so the user has to sit and click "Allow" all the time. From now on, every browser check that involves a file is done by **Playwright tests that run from the terminal**: the test script sets the files on the page itself, so no upload pop-ups appear. This also gives us repeatable regression tests that run in CI on every push.

**During this task, do not upload any file through the browser subagent.** If you want to see a page, use the browser only to look at it.

## Part A: Setup
1. Add the dev dependency `@playwright/test` (the only new package allowed), then run `npx playwright install chromium` once.
2. Create `playwright.config.ts`:
   - `testDir: 'tests/e2e'`, `timeout: 120_000`, `expect: { timeout: 15_000 }`, `workers: process.env.CI ? 1 : 2`, `retries: process.env.CI ? 1 : 0`
   - reporters: `list` and `html` with `open: 'never'`
   - `use`: `baseURL: 'http://localhost:4322'`, `acceptDownloads: true`, `trace: 'retain-on-failure'`
   - `webServer`: `command: 'npm run serve -- --port 4322'`, `url: 'http://localhost:4322'`, `reuseExistingServer: !process.env.CI`, `timeout: 120_000`. Port 4322 keeps it separate from the user's own dev server on 4321.
   - projects:
     - `desktop`: Desktop Chrome, viewport 1280 × 800, runs all tests
     - `mobile`: viewport 360 × 800, `isMobile: true`, `hasTouch: true`, `deviceScaleFactor: 3`, and `testMatch` limited to `smoke.spec.ts` and `sign-touch.spec.ts`
3. Add these `package.json` scripts:
   - `"test:e2e": "npm run build && playwright test"`
   - `"test:e2e:quick": "playwright test"` (when `dist/` is already fresh)
   - `"test:all": "npm run check && npm test && npm run test:e2e"`
4. **Vitest must not pick up the Playwright files.** Vitest's default pattern includes `*.spec.ts`, so add `tests/e2e/**` to Vitest's `exclude` (keep the default excludes using `configDefaults.exclude`). Confirm `npm test` still runs only the unit tests.
5. Add `playwright-report/` and `test-results/` to `.gitignore`.

## Part B: Test helpers in `tests/e2e/helpers/`
- `test.ts`: export a custom `test` (via `test.extend`) that, for every page:
  - records `console` errors and `pageerror`s
  - **blocks and records** every request whose URL is not on `localhost:4322` (allow `blob:` and `data:`)
  - after each test, fails if there were console errors, page errors or blocked external requests, listing them
  Every spec imports `test` and `expect` from here.
- `files.ts`: `fixture(name)` returns the full path in `tests/e2e/fixtures/`. `upload(page, names, locator?)` uses `setInputFiles` on the given locator or the page's first `input[type=file]`. `download(page, buttonName)` clicks the button, waits for the `download` event and returns `{ bytes: Uint8Array, filename: string }`.
- `pdf.ts` (runs in Node with `pdf-lib`): `pageCount`, `pageSizes`, `rotations`, `imageXObjects(bytes)` which returns, for each image on each page, `{ page, name, width, height, filter, hasSMask, hasMaskArray, sha256 }`, and `containsText(bytes, text)` (search the raw bytes as latin1).
- `images.ts`: `jpegSize(bytes)` (read the SOF0/SOF2 marker), `pngSize(bytes)` (read IHDR), `hasExifApp1(bytes)` (an `FF E1` segment starting with `Exif\0\0`), `endsAtEoi(bytes)` (last two bytes are `FF D9`).
- `zip.ts`: unzip with `fflate`'s `unzipSync` and return `{ name, bytes }[]`.

## Part C: Tests
Use the exact fixture files and expected values below. Use accessible locators (`getByRole`, `getByLabel`), not CSS classes.

### `smoke.spec.ts` (desktop + mobile)
- For the home page, all 7 category pages, and **every tool with `status: 'live'` in `src/data/tools.ts`** (import the registry directly): the page returns 200, there's no horizontal scrollbar (`document.documentElement.scrollWidth <= window.innerWidth`), and after typing `abc` into every text input and textarea, the page text doesn't contain `NaN`, `Infinity` or `undefined`. (The console-error and external-request checks come from the helper.)
- A separate test: `/licenses/` returns 200, links to `/third-party-notices.txt` and `/licenses/GPL-3.0.txt`, and the notices file contains `heic-to` together with `GNU LESSER GENERAL PUBLIC LICENSE`, and `pdfjs-dist` together with `Apache License`. The footer on the home page has an "Open-source licences" link to `/licenses/`.

### `calculators.spec.ts` (desktop)
Fill in the fields by their labels and check the result text:
- EMI: "Loan amount" 1,000,000, "Annual interest rate" 10, "Loan tenure (years)" 20 → shows `9,650.22`
- BMI: 70 kg, 175 cm → `22.9`
- Age: born 1995-08-15, age on 2026-12-04 → `31 years, 3 months, 19 days`
- Percentage: 15% of 200 → `30`

### `image.spec.ts` (desktop)
- **Compressor:** `photo-gps.jpg`, 50 KB preset → the download is ≤ 50,000 bytes, its name ends in `-50kb.jpg`, `jpegSize` works, and `hasExifApp1` is false.
- **Resizer:** `photo-gps.jpg`, "Exam form photo" preset plus max 50 KB → exactly 200 × 230 and ≤ 50,000 bytes.
- **EXIF remover, trailer:** `motion-photo.jpg` → no EXIF APP1, `endsAtEoi` true, the bytes don't contain `xyz+28.6000`, and the page shows the "extra data" note.
- **EXIF remover, orientation:** `photo-exif6-gps.jpg` → output is 600 × 800 (upright) with no EXIF APP1.
- **HEIC to JPG:** `sample.heic` → a JPEG of 640 × 480.
- **Converter:** `logo-alpha.png` to JPG → a JPEG of 400 × 400.

### `pdf.spec.ts` (desktop)
- **Merge** `text.pdf` + `signtest.pdf` → 10 pages: the first 5 are A4 (≈595 × 842), the last 5 are 612 × 842. Doesn't contain `Jane Secret`.
- **Split** `text.pdf`, "Every page as its own file" → a ZIP of 5 PDFs with 1 page each.
- **Rotate** `text.pdf`, "Rotate all right" → every page's rotation is 90.
- **Rotate privacy:** the same output doesn't contain `Jane Secret` or `SecretTool`.
- **JPG to PDF** `photo-exif6-gps.jpg` (defaults) → 1 page that is portrait (height > width), no embedded image has an EXIF APP1, and the bytes don't contain `TestPhone`.
- **PDF to JPG** `text.pdf` at 150 DPI, all pages → a ZIP of 5 JPEGs, each 1240 × 1754.
- **Compress `special-small.pdf`** at Recommended. Compare `imageXObjects` before and after:
  - `/I2` (CMYK): same sha256 (untouched)
  - `/I4`: still has an SMask
  - output is smaller than the input
  - `/I1` (JPEG with EXIF orientation 6 inside) is still 400 × 300, i.e. not rotated
  - `/I3` (colour-key logo) has the same sha256, and the page shows `colour-key transparency` in the skipped list
  - the page shows `2 images re-compressed`
- **Compress `scan-a85-chain.pdf`** at Recommended → the page shows `2 images re-compressed`, the output is under 50% of the input size (measured: 606,678 → 197,248 bytes), and every image's filter is a single `/DCTDecode`.
- **Compress, target mode:** `scan-a85-chain.pdf` with "Target size" → 500 KB → output ≤ 500,000 bytes.
- **Compress `text.pdf`** at Recommended → the output is never bigger than the input, and it doesn't contain `Jane Secret` or `SecretTool`.
- **Encrypted, user password:** `enc_user.pdf` in merge → the page shows "password-protected".
- **Encrypted, owner only:** `enc_owner.pdf` in merge → the page shows "locked against editing" and a link to `/pdf/pdf-to-jpg/`.
- **Encrypted, owner only, PDF to JPG:** `enc_owner.pdf` → a ZIP of 5 images.
- **Sign:** draw a signature with the mouse on the pad labelled "Draw your signature here", upload `text.pdf`, click "Place signature", "Save signed PDF", and download → page 1 has exactly one more image XObject than before, and the output doesn't contain `Jane Secret` or `SecretTool`.

### `sign-touch.spec.ts` (mobile only)
Draw on the signature pad with **touch pointer events** (dispatch `pointerdown`, several `pointermove`s and `pointerup` with `pointerType: 'touch'` on the canvas) → "Signature ready" appears and `window.scrollY` didn't change.

### Rules for failures
- Every test above is expected to pass. Don't use `test.skip`, and don't loosen an expected value to make a test pass.
- If a test fails, first check that the **test** is right (locator, timing, expected value from this prompt). If the test is right and the **app** is wrong, don't change app code in this task. Mark it `test.fail(true, 'New bug found in 06b: <short description>')`, describe it in `docs/STATUS.md` under "Known issues" (steps, expected, actual), and list it in your final summary so Claude can include it in a fix prompt.

## Part D: CI
Add an `e2e` job to `.github/workflows/ci.yml` that runs after the existing job: checkout, Node from `.nvmrc` with npm cache, `npm ci`, `npx playwright install --with-deps chromium`, `npm run test:e2e`. Upload `playwright-report/` as an artifact when the job fails.

## Part E: Rules and docs
1. In `AGENTS.md`, add a new section **"Testing in the browser"** with exactly these rules:
   1. Never upload or download files through the browser subagent. Every check that needs a file is a Playwright test in `tests/e2e/`, run with `npm run test:e2e`.
   2. Use the browser subagent only to look at pages on `http://localhost:4321` or `http://localhost:4322`.
   3. Run commands only through these, so they match the user's allow list: `npm ci`, `npm run check`, `npm test`, `npm run test:e2e`, `npm run test:e2e:quick`, `npm run build`, `npm run dev`, `npm run serve`, `npx playwright install chromium`, and `git status`, `git diff`, `git log`, `git add`, `git commit`, `git push`. Ask before any other command (for example `npm install <package>`).
   4. Ask all your questions at the start of a task. After that, work through to the end without stopping for confirmation.
   5. End every task with a short **"Manual checks for you"** list containing only what automation can't check (for example a real iPhone photo or a real phone). If there's nothing, write "None".
2. Add `npm run test:e2e` passes (with only the `test.fail` markers a prompt explicitly names) to AGENTS.md "Before you finish any task" and to SPEC.md section 11.
3. SPEC.md section 4: add a row `| E2E tests | Playwright (Chromium) | Browser flows run from the terminal; no manual uploads |`.
4. `docs/DECISIONS.md`: add an entry. Why: Antigravity requires approval for every browser file upload even in Turbo, so manual browser testing needs constant user clicks. Playwright tests remove manual uploads, give repeatable regression checks, and run in CI.
5. `docs/STATUS.md`: add a "Testing" section with the commands, and record the e2e summary. Also add this line under "Review log":
   `2026-12-04, Claude verified 06a: 181 tests pass, 54 pages, 0 vulnerabilities. EXIF-oriented JPEG in compress stays upright (/I1 400x300, render matches original). Colour-key and CMYK images untouched, SMask kept. Filter-chain scan now 67.5% smaller (was 0%). XMP author removed from merge/split/extract/rotate/sign/compress outputs. Owner-locked PDFs get the correct message and still convert in PDF to JPG. Licence page, notices (heic-to LGPL, pdf.js Apache) and GPL text served locally. Compress memory: 40-page scan peak 0.96 GB (was 2.70 GB), 12-page 0.74 GB (was 1.21 GB). All 34 live pages plus /licenses/ smoke-tested at 1280px and 360px with no errors or external requests.`
6. Save this prompt as `docs/prompts/06b-automated-browser-tests.md`.

## Acceptance criteria
1. `npm run check`, `npm test` and `npm run build` pass, and `npm test` does **not** run any file from `tests/e2e/`.
2. `npm run test:e2e` passes with **no** `test.fail` or `test.skip`, except "New bug found in 06b" entries (ideally none). Paste the Playwright summary into STATUS.md and your final message.
3. No file was uploaded through the browser subagent during this task. The user saw no upload approval prompts.
4. The CI `e2e` job is green on GitHub after the push. If you can't check, say so.
5. Only `@playwright/test` was added.
6. Committed and pushed: `test(e2e): add Playwright browser tests, fixtures and CI job; stop browser uploads`.

## Do NOT do in this task
- Don't change app behaviour. If tests find a bug, report it (see "Rules for failures").
- Don't change app code, except tiny accessibility fixes needed for stable locators (like adding a missing `aria-label`). List each one in STATUS.md.

When finished, print the summary required by AGENTS.md, including the "Manual checks for you" list.
