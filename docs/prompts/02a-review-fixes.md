# Prompt 02a: Fixes from Claude's review of prompts 01 and 02

Read AGENTS.md, docs/SPEC.md and docs/STATUS.md before starting. Follow AGENTS.md for the whole task. This is a small fix task from a code review. Do only what is listed here.

## Fix 1: Results that overflow silently show 0 (bug)

Problem: `roundTo`, `formatNumber` and `formatCurrency` in `src/lib/shared/number.ts` return `0` when given `Infinity` or `NaN`. So when a calculation overflows, the user sees a wrong answer instead of an error.

How to reproduce:
- ROI calculator: invested `1`, returned `1000000`, period `0.1` months. The annualized ROI shows `0.00%`. The real value overflows to `Infinity`.
- Standard deviation calculator: input `1e308, 1e308`. The mean shows `0`, but the sum overflowed.

What to change:
- Add `assertFinite(value: number, label: string): number` to `src/lib/shared/number.ts`. It returns the value if it is finite, and otherwise throws `Error(`${label} is too large to calculate. Try smaller values.`)`.
- In every calculator function under `src/lib/finance/` and `src/lib/math/`, pass every computed output through `assertFinite` before rounding. The UI already catches thrown errors and shows the "Enter valid values" state. Make sure that state also shows the thrown error's message.
- Change `roundTo` so it returns non-finite input unchanged (`Infinity` stays `Infinity`, `NaN` stays `NaN`), instead of returning `0`. `formatNumber` and `formatCurrency` should return `"—"` for non-finite input rather than `"0"`. This way, any future bug shows up visibly instead of hiding as a wrong number.
- Add tests for both repro cases above: they must throw, not return `0`. Add tests for the new `roundTo`, `formatNumber` and `formatCurrency` behaviour.

## Fix 2: parseNumber accepts badly placed commas (bug)

Problem: `parseNumber("1,2,3")` returns `123` and `parseNumber("1,00")` returns `100`. A typo should show an error, not quietly become a different number.

What to change: Commas are allowed only in the integer part, and only in one of these two valid groupings:
- Western: 1 to 3 digits, then groups of exactly 3 digits. Examples: `1,000`, `12,345,678`.
- Indian: 1 or 2 digits, then zero or more groups of exactly 2 digits, then a final group of exactly 3 digits. Examples: `1,000`, `10,00,000`, `12,34,56,789`.

Anything else with a comma returns `null`.

Tests to add:
- Valid: `1,000` -> `1000`, `10,00,000` -> `1000000`, `12,34,56,789` -> `123456789`, `1,234,567.89` -> `1234567.89`, `-1,000` -> `-1000`
- Invalid (`null`): `1,2,3`, `1,00`, `1,0000`, `1000,`, `,1000`, `1,000.5,0`, `1.000,5`

## Fix 3: Standard deviation input with thousands separators (UX)

Problem: In `standard-deviation-calculator`, commas separate numbers, so `1,000` is read as two numbers: `1` and `0`. Semicolons aren't treated as separators either (`2;3` gets ignored).

What to change:
- Treat commas, semicolons, spaces, tabs and new lines all as separators.
- Under the textarea, add the help text: "Separate numbers with commas, spaces, semicolons or new lines. Don't use thousands separators (write 1000, not 1,000)."
- Test: `"1, 2;3\n4\t5"` gives values `[1, 2, 3, 4, 5]`.

## Fix 4: Docs drift
- `docs/SPEC.md` section 4 says Node 20 and section 10 assumes it. Update both to match D-008: Node 24 LTS (minimum 22.23.4), Astro 7, Tailwind v4 via `@tailwindcss/vite`.
- `README.md`: make sure the Node requirement says `24 LTS (minimum 22.23.4)`.
- Add these two items to `docs/BACKLOG.md` under "Ideas from builds":
  - "Canonical URLs are relative (/finance/emi-calculator/). Make them absolute once the production domain is known (set site in astro.config.mjs)."
  - "Compound interest calculator only accepts whole years. Consider a Years/Months toggle."
- In `docs/STATUS.md`, add this line under "Review log": `2026-12-04, Claude reviewed prompts 01 and 02: check/test/build pass, 67 pages, headers correct on dev and preview, no external requests, distribution functions match SciPy (normal CDF error < 3e-8), browser smoke test of all 12 tools at 1280px and 360px clean. Issued fix prompt 02a (overflow showing 0, comma parsing, std dev separators, docs drift).`
- Save this prompt as `docs/prompts/02a-review-fixes.md`.

## Acceptance criteria
1. `npm run check`, `npm test` and `npm run build` pass with zero errors.
2. Every test listed in Fixes 1 to 3 exists and passes.
3. In the browser: the ROI repro from Fix 1 shows an error message, not `0.00%`. `1,2,3` typed into any number field shows the field's error.
4. No new npm packages.
5. Commit message: `fix: surface overflow errors, strict comma parsing, std dev separators, docs sync`.

## Do NOT do in this task
- Don't build any new tools.
- Don't refactor anything not listed above.

When finished, print the summary required by AGENTS.md.
