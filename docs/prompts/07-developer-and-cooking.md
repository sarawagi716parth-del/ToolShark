Read `AGENTS.md`, `docs/SPEC.md` and `docs/STATUS.md` fully before writing any code. Follow AGENTS.md for the whole task, especially "Testing in the browser": never upload files through the browser subagent; every browser check is a Playwright test run with the npm scripts. Ask any questions now, at the start; after that, work through to the end without stopping.

## Goal of this task
1. Fix two problems in the e2e test setup that Claude found when running your Prompt 06b tests (Part 0).
2. Build the last 10 tools of v1: the 9 Developer & text tools from SPEC.md section 8.5 and `cooking-converter` from section 8.4, each with unit tests **and** Playwright tests.
3. At the end, all 44 tools are `live` and the site has no "coming soon" tools left.

## Allowed new packages
- Runtime: `papaparse` (+ `@types/papaparse` as a dev dependency), `qrcode` (+ `@types/qrcode` dev), `diff` (check whether it ships its own types; if not, add `@types/diff` dev).
- Dev only: `jsqr` (to decode generated QR codes inside e2e tests).
- Nothing else. The licence notices generator from 06a must pick up the new runtime packages automatically; its test will fail if it doesn't.

## Part 0: Fix the e2e setup (do first, commit separately)

Claude ran your 06b suite and found two problems. Neither is an app bug.

**0.1. The test server can fail to start.** Astro only allows one `astro preview` per project at a time (a lock file). On top of that, Astro 7 **automatically moves `astro preview` into the background when it detects it's being run by an AI agent**, and Playwright then sees the process exit and reports "Process from config.webServer exited early". Fix: in `playwright.config.ts`, change the webServer command to `npm run serve -- --port 4322 --ignore-lock`. The `--ignore-lock` flag forces a normal foreground server and ignores the lock, so the tests work even while the user's own preview is running on 4321. Claude verified this fix.

**0.2. Two tests are flaky because they click before the page is interactive.** Tool pages are Astro islands. Until React hydrates the island, clicks and selections can be lost or reset. Claude reproduced both:
- "Image converter converts transparent PNG to 400x400 JPEG" sometimes downloaded `logo-alpha.webp`: `selectOption('image/jpeg')` happened before hydration, and React reset the select to its default.
- "Compress PDF target mode hits Under 500 KB" timed out: the "Target size" radio click happened before hydration, so the "Under 500 KB" button never appeared.
Fix:
1. Add `openPage(page, path)` to `tests/e2e/helpers/files.ts` (or a new `nav.ts`). It calls `page.goto(path)`, then waits until hydration is finished: `await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0)`. (Astro removes the `ssr` attribute from each island once it has hydrated.)
2. Replace **every** `page.goto(...)` in `tests/e2e/` with `openPage(...)`. Don't add fixed `waitForTimeout` sleeps anywhere.
3. Add the script `"test:e2e:stress": "playwright test --repeat-each=3"` to `package.json`, and add `npm run test:e2e:stress` to the allowed commands list in AGENTS.md.
4. Run `npm run build` and then `npm run test:e2e:stress`. It must pass with **0 failures and 0 flaky tests**.

Commit: `test(e2e): wait for island hydration, ignore preview lock, add stress script` and push.

## Part A: Shared pieces

- `src/components/ui/TextAreaField.tsx`: a labelled textarea with optional help text, an error slot, a character count, and `spellCheck={false}` for code input. Same label/help/error pattern as `NumberField`.
- Reuse the existing copy button pattern from `ResultPanel`. If there isn't a standalone `CopyButton` yet, extract one into `src/components/ui/CopyButton.tsx` and use it everywhere. It shows "Copied" for 2 seconds after clicking.
- `src/lib/shared/download.ts`: `downloadText(text, filename, mime)` and `downloadBytes(bytes, filename, mime)`, using object URLs that are revoked after the click. Use these for every download in this task.
- Text tools accept pasted text up to **10 MB**. File inputs (CSV, JSON, Base64) accept files up to **10 MB** and reject bigger ones with a clear message.

## Part B: Developer & text tools

Logic goes in `src/lib/developer/<tool>.ts` with unit tests; UI goes in `src/components/tools/developer/`. Each tool gets "How to use" and "Good to know" text in `toolGuides.ts`. Every output has Copy and Download buttons.

### B1. `json-formatter`
- **Never change the data.** `JSON.parse` silently corrupts large numbers (`12345678901234567890` becomes `12345678901234567000`) and drops duplicate keys. So **don't use `JSON.parse` for formatting**. Write a small JSON parser in `src/lib/developer/json/parse.ts` that builds a tree and keeps each number's **original text** and every key in order. Format, minify and sort from that tree.
- Actions: Format (indent 2 spaces, 4 spaces or tab; default 2), Minify, and a "Sort keys A to Z" checkbox (recursive). The output updates live.
- **Errors:** show "Invalid JSON at line L, column C: <reason>", where the position is the **first character that makes the input invalid**. Highlight that line in the input if practical.
- Unit tests:
  - `{"b":2,"a":[1,2]}` formatted with 2 spaces gives exactly `{\n  "b": 2,\n  "a": [\n    1,\n    2\n  ]\n}`; with sort keys, `"a"` comes first.
  - `{"id":12345678901234567890,"x":1.50}` formatted keeps `12345678901234567890` and `1.50` exactly.
  - Minify of a formatted document gives back the original compact text.
  - `{"a":1,}` gives an error at **line 1, column 8** (the `}` after the trailing comma).
  - `{\n  "a": 1\n  "b": 2\n}` gives an error at **line 3, column 3** (missing comma before `"b"`).
  - Empty input shows a hint, not an error. Strings with escapes (`\"`, `\\`, `A`, emoji) round-trip unchanged.

### B2. `csv-to-json`
Two directions on one page (a toggle): **CSV to JSON** and **JSON to CSV**. Use `papaparse` for CSV parsing and writing. Input by paste or file upload (`.csv`, `.tsv`, `.txt`, `.json`).
- **CSV to JSON** options: first row is header (default on; when off, output arrays), delimiter (Auto, comma, semicolon, tab, pipe), and "Convert numbers and true/false" (default on).
  - **Write your own type conversion; don't use papaparse's `dynamicTyping`**, because it destroys values like phone numbers and IDs. Rules: a value becomes a number only if it matches `^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$` **and** is within `Number.MAX_SAFE_INTEGER` for integers. `true`/`false` (any case) become booleans. Everything else, including empty cells, stays a string.
  - Tests: `name,age\nAsha,30\nRavi,25` gives `[{"name":"Asha","age":30},{"name":"Ravi","age":25}]`. With conversion off, `"30"`. `"Patel, R",40` keeps the comma inside the name. `007`, `09876543210` and `12345678901234567890` all stay **strings**. A semicolon-delimited file is detected by Auto.
- **JSON to CSV:** accepts an array of objects, a single object (one row) or an array of arrays. Columns are the union of keys in first-seen order. Nested objects and arrays are written as JSON text in the cell.
  - "Protect against spreadsheet formulas" (default **on**): **string** values starting with `=`, `+`, `-`, `@`, tab or carriage return get a leading `'`, so Excel doesn't run them as formulas. Numbers are never changed.
  - "Add BOM for Excel" checkbox (default off): adds a UTF-8 BOM so Excel shows Hindi and other non-English text correctly.
  - Tests: `[{"a":1,"b":"x,y"},{"a":2,"c":true}]` gives `a,b,c\r\n1,"x,y",\r\n2,,true` (papaparse uses `\r\n` by default; match whatever newline you choose and keep it consistent). `[{"x":"=SUM(A1)","n":-5}]` gives `'=SUM(A1)` and `-5`.

### B3. `qr-code-generator`
Use `qrcode`. Content types (tabs): **Text / URL**, **Wi-Fi**, **Contact**, **UPI payment** (new, see note below).
- **Wi-Fi:** network name, password, security (WPA/WPA2, WEP, None), hidden network checkbox. Format: `WIFI:T:WPA;S:<ssid>;P:<password>;H:false;;` (with `T:nopass` and no `P:` for None). Escape `\`, `;`, `,`, `"` and `:` with a backslash. Test: SSID `My;Net`, password `p"ss:1` gives `WIFI:T:WPA;S:My\;Net;P:p\"ss\:1;H:false;;`.
- **Contact:** first name, last name, phone, email, organisation, as a vCard 3.0:
  `BEGIN:VCARD\nVERSION:3.0\nN:<last>;<first>;;;\nFN:<first> <last>\nTEL;TYPE=CELL:<phone>\nEMAIL:<email>\nORG:<org>\nEND:VCARD`. Leave out empty lines, and escape `\`, `,`, `;` and new lines in values. Test this builder.
- **UPI payment:** UPI ID (validate with `^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$`), payee name, optional amount (2 decimals), optional note. Builds `upi://pay?pa=<id>&pn=<name>&am=<amount>&cu=INR&tn=<note>` with each value `encodeURIComponent`-encoded and empty optional parts left out. Show: "ToolShark only creates the QR code. It doesn't process or see any payment. Always test-scan before printing." Test: `asha@okaxis`, `Asha Shop`, `150` gives `upi://pay?pa=asha%40okaxis&pn=Asha%20Shop&am=150.00&cu=INR`.
- Options: size (256 to 1024 px, default 512), error correction (L, M, Q, H; default M), foreground and background colour, margin (0 to 8 modules, default 2).
- **Scan warning:** if the colour contrast is below 4:1, or the foreground is lighter than the background, show "This QR code may not scan reliably."
- Download PNG (at the chosen size) and SVG. Filename `toolshark-qr.png` / `.svg`.

### B4. `word-counter`
- Use `Intl.Segmenter` so every language counts correctly: words = segments with `isWordLike` (granularity `word`), characters = grapheme segments (so an emoji with a skin tone counts as 1), sentences = non-blank segments with granularity `sentence`, paragraphs = non-empty blocks separated by a blank line.
- Also: characters without spaces, reading time at 238 words per minute, speaking time at 130 words per minute (show like "1 min 15 sec").
- Tests: `Hello world. How are you?` gives words 5, sentences 2, characters 25, characters without spaces 21. `a👍🏽b` gives characters 3. `नमस्ते दुनिया` gives words 2. Two paragraphs separated by a blank line gives paragraphs 2.

### B5. `text-diff-checker`
- Two text areas (Original, Changed). Use the `diff` package. Granularity: Lines (default), Words, Characters. Options: ignore whitespace, ignore case. Views: Side by side (default on desktop) and Inline (default on mobile).
- Show counts: lines (or words/characters) added and removed.
- Use the `diff` package's `timeout` option (5000 ms). If it times out, show "These texts are too large or too different to compare in the browser."
- Tests: `a\nb\nc` vs `a\nB\nc` by lines gives 1 removed, 1 added. Same with "ignore case" gives no changes. Identical texts give "No differences".

### B6. `password-generator`
- Length 4 to 128 (default 16, slider plus number input), character sets: uppercase, lowercase, digits, symbols (all on by default). The symbol set is exactly `!@#$%^&*()-_=+[]{};:,.<>/?~` (27 characters). Option "Exclude look-alike characters" removes `I l 1 O 0 o`. How many: 1 to 50 (default 1).
- Every password contains **at least one character from each selected set**. Place those guaranteed characters at random positions.
- **Randomness:** only `crypto.getRandomValues`. Pick indexes with **rejection sampling** (no `% n` bias): draw a 32-bit value and reject it if it's ≥ `2^32 − (2^32 % n)`. Write `randomIndex(n, source)` with an injectable byte source for tests.
- Show strength: entropy bits = length × log2(pool size), with labels: below 40 Weak, 40 to below 60 Fair, 60 to below 80 Strong, 80 and above Very strong. Example: length 16, all sets (pool 89) gives **103.6 bits**, Very strong.
- Never store passwords (no localStorage), and never log them.
- Tests: length is exact; every selected set is present (run 1,000 times); look-alikes never appear when excluded; `randomIndex` rejects the boundary values from a fake source; the entropy example above.

### B7. `base64-encoder-decoder`
- **Text mode:** Encode and Decode, UTF-8 through `TextEncoder`/`TextDecoder`. Option "URL-safe" (uses `-` and `_`, no `=` padding). Decoding accepts both alphabets, ignores whitespace and accepts missing padding. Invalid input shows "This isn't valid Base64."
  - Tests: `Hello, World!` gives `SGVsbG8sIFdvcmxkIQ==`. `नमस्ते` gives `4KSo4KSu4KS44KWN4KSk4KWH`. `??>>` gives `Pz8+Pg==`, and URL-safe gives `Pz8-Pg`. `SGVsbG8sIFdvcmxkIQ` (no padding) decodes to `Hello, World!`. `SGV$` is invalid.
- **File mode:** a file (up to 10 MB) becomes Base64, with an option to output a data URL (`data:<mime>;base64,...`). In reverse, pasted Base64 or a data URL becomes a file download. Detect the type from the first bytes (PNG `89 50 4E 47`, JPEG `FF D8 FF`, PDF `%PDF`, GIF `GIF8`, ZIP `PK\x03\x04`, otherwise `.bin`) and name it `toolshark-decoded.<ext>`.

### B8. `color-converter`
- Input accepts any of: HEX (`#rgb`, `#rrggbb`, `#rrggbbaa`), `rgb()`/`rgba()`, `hsl()`/`hsla()`, `oklch()`, plus a native colour picker. Show all formats with copy buttons and a large swatch.
- Output formats: `#3366cc`, `rgb(51, 102, 204)`, `hsl(220, 60%, 50%)`, `oklch(53.25% 0.1679 262.29)` (L as % with 2 decimals, C with 4 decimals, H with 2 decimals). When chroma is below 0.0001 (greys), show hue as `0`.
- Implement sRGB ⇄ OKLab ⇄ OKLCH yourself in `src/lib/developer/color.ts` (standard Björn Ottosson matrices). No colour library.
- An OKLCH colour outside the sRGB range is clipped to the nearest valid colour, with the note "Outside the sRGB range, shown clipped".
- **Contrast checker:** the WCAG contrast ratio against white and against black, with AA (4.5), AA large text (3) and AAA (7) pass/fail.
- Tests: `#ff0000` gives `oklch(62.80% 0.2577 29.23)` and `hsl(0, 100%, 50%)`. `#3366cc` gives `hsl(220, 60%, 50%)` and `oklch(53.25% 0.1679 262.29)`. `#fff` gives hue 0. Parsing the OKLCH output back gives the same hex (each channel within 1). Contrast `#777777` on white = **4.48** (fails AA, passes AA large). `#3366cc` on white = **5.37** (passes AA, fails AAA).

### B9. `px-to-rem-converter`
- Base font size (default 16 px) and viewport width (default 1440 px). Two-way conversions: px ⇄ rem, px ⇄ vw. Plus a table of common sizes (8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 48, 56, 64, 72, 96 px) showing rem and vw, each copyable as CSS (`1.5rem`).
- Show up to 4 decimals and trim trailing zeros (`1.5rem`, not `1.5000rem`).
- Tests: 24 px at base 16 gives `1.5rem`. 1.25 rem gives `20px`. 24 px at base 10 gives `2.4rem`. 72 px at 1440 gives `5vw`. 2.5 vw at 1440 gives `36px`.

## Part C: `cooking-converter` (Everyday)

- Convert between **cups, tablespoons, teaspoons, millilitres, grams and ounces** for a chosen ingredient. A cup-size toggle: **US cup (236.588 mL, default)** or **Metric cup (250 mL)**. 1 tbsp = 1/16 cup, 1 tsp = 1/48 cup, 1 oz = 28.3495 g.
- Ingredient weights per **1 US cup**, from the King Arthur Baking ingredient weight chart (store as grams per US cup, convert to grams per mL internally):
  | Ingredient | g per US cup |
  |---|---|
  | All-purpose flour (maida) | 120 |
  | Chickpea flour (besan) | 85 |
  | Granulated sugar | 198 |
  | Brown sugar (packed) | 213 |
  | Powdered sugar | 113 |
  | Butter | 226 |
  | Milk | 227 |
  | Water | 236.6 (1 g per mL) |
  | Vegetable oil | 198 |
  | Honey | 336 |
  | Rolled oats | 89 |
  | Cocoa powder (unsweetened) | 84 |
  | Rice (long grain, uncooked) | 198 |
  | Cornstarch | 112 |
- Note under the tool: "Weights are typical values from the King Arthur Baking ingredient weight chart. Real weights vary with how you fill the cup; for baking, weighing is more accurate."
- Results to 1 decimal for grams and up to 2 decimals for volumes, plus a friendly fraction for cups (¼, ⅓, ½, ⅔, ¾) when within 0.02 of one.
- Tests: 1 US cup flour = **120 g**. 1 metric cup flour = **126.8 g**. 2 tbsp butter = **28.3 g**. 100 g sugar = **0.51 US cup** (≈ ½ cup shown). 1 cup water = **236.6 mL** = **236.6 g**. 1 cup honey in oz = **11.9 oz**.
- Add to `docs/BACKLOG.md`: "Cooking converter: add Indian ingredients (atta, ghee, sooji, dal) once reliable weights are verified."

## Part D: Playwright tests (new spec files, use `openPage` from Part 0)

Create `tests/e2e/developer.spec.ts` and add a cooking test to `calculators.spec.ts`. Fill fields by label and read results from the page. Download where there's a download.
- **JSON formatter:** paste `{"id":12345678901234567890,"b":[1,2]}`, format, and the output contains `12345678901234567890`. Paste `{"a":1,}` and the page shows "line 1, column 8".
- **CSV to JSON:** upload a CSV created in the test with `setInputFiles` using a buffer (`name,phone\nAsha,09876543210`). Download the JSON; it parses to `[{"name":"Asha","phone":"09876543210"}]`.
- **JSON to CSV:** paste `[{"x":"=SUM(A1)","n":-5}]`. The downloaded CSV contains `'=SUM(A1)` and `-5`.
- **QR:** Wi-Fi tab with SSID `My;Net`, password `p"ss:1`. Read the QR canvas pixels with `page.evaluate` (`getImageData`), decode them in Node with `jsqr`, and the text equals `WIFI:T:WPA;S:My\;Net;P:p\"ss\:1;H:false;;`. Same for UPI (`asha@okaxis`, `Asha Shop`, 150). The PNG download is a valid PNG of the chosen size.
- **Word counter:** paste `Hello world. How are you?` and the page shows 5 words and 2 sentences.
- **Diff:** `a\nb\nc` vs `a\nB\nc` shows 1 added and 1 removed.
- **Password:** length 24, generate 5. Each shown password is 24 characters and contains all 4 sets.
- **Base64:** text `नमस्ते` encodes to `4KSo4KSu4KS44KWN4KSk4KWH`. File mode: upload `logo-alpha.png`, take the Base64 output, switch to decode, paste it, and the downloaded file is **byte-identical** to the fixture and named `toolshark-decoded.png`.
- **Colour:** enter `#3366cc` and the page shows `hsl(220, 60%, 50%)` and `oklch(53.25% 0.1679 262.29)`, and the contrast against white shows 5.37.
- **px to rem:** 24 px gives `1.5rem`.
- **Cooking:** 1 US cup of all-purpose flour gives 120 g; switch to metric cup and it gives 126.8 g.
The existing `smoke.spec.ts` covers the new pages automatically once they're `live`.

## Part E: Registry, docs, commit
- Set all 10 tools to `status: 'live'`. **44 of 44 tools live**, none `coming-soon`. If the UI has any "Coming soon" code paths that are now unused, keep them (harmless) but make sure no page shows "Coming soon".
- SPEC.md section 8.5: add "UPI payment" to the QR row. Section 8.4: update the cooking row to the ingredient list above. Section 12: mark 07 as done.
- `docs/DECISIONS.md`: own JSON parser (keeps big numbers and key order), own CSV type conversion (keeps leading zeros and IDs), CSV formula protection, UPI QR added (common need in India; ToolShark only builds the QR), OKLCH implemented in-house, King Arthur weights for cooking.
- `docs/STATUS.md`: live count 44/44, unit and e2e test counts, stress-run result, and the "Manual checks for you" list.
- Save this prompt as `docs/prompts/07-developer-and-cooking.md`.
- Commit `feat(developer,everyday): add 9 developer tools and cooking converter; all 44 v1 tools live` and **push**.

## Acceptance criteria (all must be true)
1. `npm run check`, `npm test` and `npm run build` pass; the build has 54 pages.
2. Every unit test value in this prompt exists and passes.
3. `npm run test:e2e:stress` passes (every e2e test run 3 times) with **0 failures and 0 flaky tests**, run after the final build. Paste the summary.
4. The smoke test now covers all 44 tools at 1280px and 360px with no errors, no external requests and no horizontal scroll.
5. The licence notices include `papaparse`, `qrcode` and `diff`, and the notices test passes.
6. No file was uploaded through the browser subagent.
7. Only the packages listed above were added.
8. Committed and pushed, and the CI e2e job is green. If you can't check CI, say so.

## Do NOT do in this task
- Don't add the shark, animations, accounts or analytics.
- Don't change existing tools' behaviour, except what Part 0 requires in tests.
- Don't use `JSON.parse` for the JSON formatter, or papaparse `dynamicTyping` for CSV.

When finished, print the summary required by AGENTS.md, including the "Manual checks for you" list.
