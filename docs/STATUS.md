# Status

Last updated: 2026-12-04 by Antigravity (Prompt 03)

## Current phase
v1, Prompt 03 (Health + Everyday) complete. 22 tools are live (`6` Finance, `6` Math & Statistics, `5` Health & Fitness, `5` Everyday, Time & DIY). Remaining 35 tools are still `coming-soon`.

## Build prompts
| # | Prompt | Status |
|---|---|---|
| 01 | Scaffold | Done (phone Wi-Fi test not run from agent; Network URLs printed) |
| 02 | Finance + Math | Done |
| 02a | Review fixes | Done |
| 03 | Health + Everyday | Done |
| 04 | Converters | Not started |
| 05 | Developer & text | Not started |
| 06 | Image | Not started |
| 07 | PDF (except compress) | Not started |
| 08 | Compress PDF | Not started |
| 09 | v1 QA pass | Not started |

## What was built (Prompt 03)
- Shared libraries & UI:
  - `src/lib/shared/units.ts` (`KG_PER_LB`, `CM_PER_IN`, `SQM_PER_SQFT`, `LITRES_PER_US_GALLON`, `feetInchesToCm`, `lbToKg`, `kgToLb`, `cmToFeetInches`) + unit tests.
  - `src/lib/shared/dates.ts` (`CalendarDate`, `parseIsoDate`, `toIsoDate`, `isLeapYear`, `daysInMonth`, `addDays`, `daysBetween`, `dayOfWeek`, `formatCalendarDateLong`) + unit tests.
  - `src/components/ui/DateField.tsx` (labelled `<input type="date">` matching `NumberField` error/help pattern).
- 5 Health tools (`src/lib/health/*.ts` + tests, `src/components/tools/health/*.tsx`): `bmi-calculator`, `bmr-calculator`, `calorie-calculator`, `body-fat-calculator`, `due-date-calculator`, with medical disclaimer shown both at top and directly under each health calculator.
- 5 Everyday tools (`src/lib/everyday/*.ts` + tests, `src/components/tools/everyday/*.tsx`): `age-calculator`, `date-difference-calculator`, `square-footage-calculator`, `paint-calculator`, `tile-calculator`.
- Tool pages & guides: wired all 10 new tools as `client:load` islands in `src/pages/[category]/[tool].astro`, added guides in `src/data/toolGuides.ts`, and marked all 10 `live` in `src/data/tools.ts` (`22` live total).

## Verification results (Prompt 03)
- `npm run check`: passed (`97 files`, `0 errors`, `0 warnings`, `0 hints`).
- `TZ=America/Los_Angeles npm test`: passed (`Test Files  28 passed (28)` | `Tests  99 passed (99)`).
- `TZ=Asia/Kolkata npm test`: passed (`Test Files  28 passed (28)` | `Tests  99 passed (99)`).
- `npm run build`: passed (`67 page(s) built`).
- Browser QA on `http://localhost:4321/` (`npm run serve`) at `1280x800` and `360x740`:
  - Verified all 10 new Health & Everyday tool pages render live results, respond cleanly to `"abc"`, `""`, `"0"`, and `"-5"` without `NaN`, `Infinity`, `undefined`, or crashes, and fit within `360x740` with zero horizontal overflow.
  - Confirmed Metric/Imperial toggles, Asian BMI cut-offs, Calorie safe-minimum warning, Body Fat Hip field visibility, Due Date future-date validation, Date Difference swap/working-days, Square Footage multi-row add/remove, Paint openings validation, Tile box calculation, and `"For information only, not medical advice."` directly below each health calculator.
  - Confirmed `/health/` and `/everyday/` show 0 "Coming soon" badges while `/converters/` still shows "Coming soon".

## Live tools (22)
- Finance (6): `emi-calculator`, `mortgage-calculator`, `compound-interest-calculator`, `salary-to-hourly`, `margin-markup-calculator`, `roi-calculator`
- Math & Statistics (6): `percentage-calculator`, `grade-calculator`, `p-value-calculator`, `confidence-interval-calculator`, `sig-fig-calculator`, `standard-deviation-calculator`
- Health & Fitness (5): `bmi-calculator`, `bmr-calculator`, `calorie-calculator`, `body-fat-calculator`, `due-date-calculator`
- Everyday, Time & DIY (5): `age-calculator`, `date-difference-calculator`, `square-footage-calculator`, `paint-calculator`, `tile-calculator`

## Known issues
- Physical phone testing over Wi-Fi (from Prompt 01) still needs manual verification on your device.
- In the automated browser sandbox during Prompt 02 QA, CSV download triggers were verified by filename/event, though downloaded file bytes on disk were inaccessible (`download.path() === null`).

## Review log
- 2026-12-04, Claude reviewed prompts 01 and 02: check/test/build pass, 67 pages, headers correct on dev and preview, no external requests, distribution functions match SciPy (normal CDF error < 3e-8), browser smoke test of all 12 tools at 1280px and 360px clean. Issued fix prompt 02a (overflow showing 0, comma parsing, std dev separators, docs drift).
