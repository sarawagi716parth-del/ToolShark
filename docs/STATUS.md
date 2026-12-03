# Status

Last updated: 2026-12-04 by Antigravity (Prompt 02a)

## Current phase
v1, Prompt 02 (Finance + Math) complete. 12 tools are live (`6` Finance, `6` Math & Statistics), with shared calculator utilities and UI components in place. Remaining 45 tools are still `coming-soon`.

## Build prompts
| # | Prompt | Status |
|---|---|---|
| 01 | Scaffold | Done (phone Wi-Fi test not run from agent; Network URLs printed) |
| 02 | Finance + Math | Done |
| 02a | Review fixes | Done |
| 03 | Health + Everyday | Not started |
| 04 | Converters | Not started |
| 05 | Developer & text | Not started |
| 06 | Image | Not started |
| 07 | PDF (except compress) | Not started |
| 08 | Compress PDF | Not started |
| 09 | v1 QA pass | Not started |

## What was built (Prompt 02)
- Shared libraries:
  - `src/lib/shared/number.ts` (`parseNumber`, `roundTo`, `formatNumber`, `formatCurrency`) + unit tests.
  - `src/lib/shared/currency.ts` (8 supported currencies, `getDefaultCurrency`, `localStorage` persistence under `toolshark.currency`) + unit tests.
- Shared UI (`src/components/ui/`): `NumberField.tsx`, `SelectField.tsx`, `SegmentedToggle.tsx`, `ResultPanel.tsx` (with Copy buttons), `DataTable.tsx` (with CSV download), `CalculatorShell.tsx`, plus `src/components/tools/finance/CurrencySelect.tsx`.
- 6 Finance tools (`src/lib/finance/*.ts` + tests, `src/components/tools/finance/*.tsx`): `emi-calculator`, `mortgage-calculator`, `compound-interest-calculator`, `salary-to-hourly`, `margin-markup-calculator`, `roi-calculator`.
- 6 Math tools (`src/lib/math/distributions.ts` + `src/lib/math/*.ts` + tests, `src/components/tools/math/*.tsx`): `percentage-calculator`, `grade-calculator`, `p-value-calculator`, `confidence-interval-calculator`, `sig-fig-calculator`, `standard-deviation-calculator`.
- Tool pages: wired all 12 tools as `client:load` React islands in `src/pages/[category]/[tool].astro` with "How to use" and "Formula used" sections (`src/data/toolGuides.ts`), and marked all 12 `live` in `src/data/tools.ts`.

## Verification results (Prompt 02 / 02a)
- `npm run check`: passed (`62 files`, `0 errors`, `0 warnings`, `0 hints`).
- `npm test`: `Test Files  16 passed (16)` | `Tests  60 passed (60)`.
- `npm run build`: passed (`67 page(s) built`).
- Browser QA on `http://localhost:4321/` (`npm run serve`) at `1280x800` and `360x740`:
  - Prompt 02a checks: ROI overflow (`1`, `1000000`, `0.1` months) displays `"Annualized ROI is too large to calculate. Try smaller values."`; Standard Deviation (`1e308, 1e308`) displays `"Sum is too large to calculate. Try smaller values."`; `1,2,3` displays `"Enter a valid number"` inline; Indian grouping `10,00,000` parses as `1,000,000`; `1, 2;3\n4\t5` reads 5 values cleanly; `360x740` mobile check showed zero horizontal overflow.
  - Checked all 12 live tool pages by hand/browser automation with live updates, `"abc"`, empty `""`, `"0"`, and `"-5"` inputs: zero `NaN`, `Infinity`, `undefined`, or crashes observed; inline errors and `"Enter valid values to see the result"` displayed cleanly; no page-level horizontal overflow at `360px`.
  - Confirmed currency preference (`EUR`) persisted across page reload and across Finance tool pages.
  - Confirmed CSV download buttons triggered `emi-amortization.csv`, `mortgage-amortization.csv`, and `compound-interest-schedule.csv` (raw downloaded file contents could not be read back in the browser sandbox because `download.path()` was `null`).
  - Confirmed `/finance/` and `/math/` show no "Coming soon" badges while `/health/` still shows "Coming soon".

## Live tools (12)
- Finance: `emi-calculator`, `mortgage-calculator`, `compound-interest-calculator`, `salary-to-hourly`, `margin-markup-calculator`, `roi-calculator`
- Math & Statistics: `percentage-calculator`, `grade-calculator`, `p-value-calculator`, `confidence-interval-calculator`, `sig-fig-calculator`, `standard-deviation-calculator`

## Known issues
- Physical phone testing over Wi-Fi (from Prompt 01) still needs manual verification on your device.
- In the automated browser sandbox, CSV download triggers were verified by filename/event, though downloaded file bytes on disk were inaccessible (`download.path() === null`).

## Review log
- 2026-12-04, Claude reviewed prompts 01 and 02: check/test/build pass, 67 pages, headers correct on dev and preview, no external requests, distribution functions match SciPy (normal CDF error < 3e-8), browser smoke test of all 12 tools at 1280px and 360px clean. Issued fix prompt 02a (overflow showing 0, comma parsing, std dev separators, docs drift).
