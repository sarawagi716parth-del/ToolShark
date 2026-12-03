# Prompt 03: Health & Everyday Calculators

Read `AGENTS.md`, `docs/SPEC.md` and `docs/STATUS.md` fully before writing any code. Follow AGENTS.md for the whole task. Prompts 01, 02 and 02a are done: the shared calculator building blocks already exist (`parseNumber`, `roundTo`, `assertFinite`, `NumberField`, `SelectField`, `SegmentedToggle`, `ResultPanel`, `DataTable`, `CalculatorShell`).

## Goal of this task
Build the 5 Health tools and the 5 Everyday tools from SPEC.md sections 8.3 and 8.4 so they fully work. Then switch these 10 tools to `status: 'live'`.

## Rules for this task
- **Reuse the existing shared components and helpers.** Do not create new versions of them. If one needs a small extension (for example a date input), add it in `src/components/ui/` as a new shared component and note it in DECISIONS.md.
- Follow every calculator rule from Prompt 02 Part A4: live results, example values filled in on load, inline errors, never NaN/Infinity, "How to use" and "Formula used" sections in plain language, and `assertFinite` on every computed output.
- Logic goes in `src/lib/health/` and `src/lib/everyday/`. UI goes in `src/components/tools/health/` and `src/components/tools/everyday/`.
- **Date logic must not depend on the user's time zone.** Work with plain calendar dates (year, month, day). Parse `YYYY-MM-DD` strings into your own date objects or use UTC-only methods. Never use `new Date('2026-01-01')` followed by local-time getters, because that shifts the day for users west of UTC. Every function that needs "today" takes it as a parameter, so tests can pass a fixed date. Only the UI reads the real current date.

## Part A: Shared additions

### A1. `src/lib/shared/units.ts` (with tests)
Constants and helpers used by health and everyday tools:
- `KG_PER_LB = 0.45359237`, `CM_PER_IN = 2.54`, `SQM_PER_SQFT = 0.09290304`, `LITRES_PER_US_GALLON = 3.785411784`
- `feetInchesToCm(feet, inches)`, `lbToKg(lb)`, `kgToLb(kg)`, `cmToFeetInches(cm)` (returns whole feet and inches rounded to 1 decimal)

### A2. `src/lib/shared/dates.ts` (with tests)
- A `CalendarDate` type `{ year, month, day }` (month 1 to 12).
- `parseIsoDate(s: string): CalendarDate | null` (rejects invalid dates such as `2026-02-30`)
- `toIsoDate(d)`, `isLeapYear(year)`, `daysInMonth(year, month)`
- `addDays(d, n)`, `daysBetween(a, b)` (b minus a, can be negative), `dayOfWeek(d)` (0 = Sunday)
- Tests must include leap years (2024-02-29 valid, 2025-02-29 invalid, 1900 not leap, 2000 leap) and crossing year boundaries.

### A3. `DateField` component in `src/components/ui/`
A labelled native `<input type="date">` that returns an ISO string, with an inline error slot. It must use the same label, help and error pattern as `NumberField`.

### A4. Health disclaimer
The health category already shows "For information only, not medical advice." Make sure it appears on every health tool page directly under the calculator, not only at the top.

## Part B: Health tools

Every health tool has a Metric / Imperial toggle (`SegmentedToggle`). Imperial height is entered as feet + inches. Convert to metric internally and do all the math in metric.

### B1. `bmi-calculator`
- Inputs: unit system, weight, height.
- BMI = weight (kg) ÷ height (m)².
- Categories (WHO): under 18.5 Underweight, 18.5 to under 25 Normal, 25 to under 30 Overweight, 30 and above Obese.
- Add a checkbox "Use Asian cut-offs" (off by default). When on: under 18.5 Underweight, 18.5 to under 23 Normal, 23 to under 25 Overweight, 25 and above Obese. Add one line explaining that many Asian health bodies use lower cut-offs.
- Outputs: BMI to 1 decimal (main), category, and the healthy weight range for that height (the weights that give BMI 18.5 to 24.9, or 18.5 to 22.9 with Asian cut-offs), shown in the chosen unit.
- Validation: height 50 to 272 cm, weight 2 to 650 kg.
- Tests: 70 kg, 175 cm gives **22.9**, Normal (raw 22.857). 154 lb, 5 ft 9 in gives **22.7** (raw 22.74, within 0.01). A BMI of 24 is **Normal** under WHO cut-offs and **Overweight** under Asian cut-offs. Test both.

### B2. `bmr-calculator`
- Inputs: unit system, sex (male/female), age, weight, height.
- Mifflin-St Jeor: male BMR = 10 × kg + 6.25 × cm − 5 × age + 5. Female BMR = 10 × kg + 6.25 × cm − 5 × age − 161.
- Output: BMR in kcal/day, rounded to a whole number.
- Validation: age 15 to 100.
- Tests: male, 70 kg, 175 cm, 30 years gives **1649** (raw 1648.75). Female, 60 kg, 165 cm, 25 years gives **1345** (raw 1345.25).

### B3. `calorie-calculator`
- Inputs: the same as BMR, plus an activity level select with these multipliers: Sedentary 1.2, Lightly active 1.375, Moderately active 1.55, Very active 1.725, Extra active 1.9 (show a short description for each).
- **Reuse the BMR function. Don't copy it.**
- TDEE = BMR × multiplier.
- Outputs: maintenance calories (main), plus a table of targets: Mild loss (TDEE − 250, about 0.25 kg/week), Loss (TDEE − 500, about 0.5 kg/week), Fast loss (TDEE − 1000, about 1 kg/week), Mild gain (TDEE + 250), Gain (TDEE + 500). Whole numbers.
- If any loss target is below 1500 kcal for males or 1200 kcal for females, show that row's value with the note "Below the usual safe minimum. Talk to a doctor before going this low." Don't hide the number.
- Test: male, 70 kg, 175 cm, 30 years, moderately active gives TDEE **2556** (raw 2555.56), Loss target **2056**. Add a test where a target falls below the minimum and the flag is set.

### B4. `body-fat-calculator`
- Inputs: unit system, sex, height, neck, waist, and hip (hip only for female; hide the field for male).
- US Navy method (all measurements in cm):
  - Male: body fat % = 495 ÷ (1.0324 − 0.19077 × log10(waist − neck) + 0.15456 × log10(height)) − 450
  - Female: body fat % = 495 ÷ (1.29579 − 0.35004 × log10(waist + hip − neck) + 0.22100 × log10(height)) − 450
  - log10 means the base-10 logarithm (`Math.log10`).
- Outputs: body fat % to 1 decimal (main), category, fat mass and lean mass if the user optionally enters weight.
- Categories (ACE): Male: 2–5 Essential fat, 6–13 Athletes, 14–17 Fitness, 18–24 Average, 25 and above Obese. Female: 10–13 Essential fat, 14–20 Athletes, 21–24 Fitness, 25–31 Average, 32 and above Obese. Use "below X" boundaries so decimals like 13.5 fall into the right group (for male: below 6, below 14, below 18, below 25, otherwise Obese).
- Validation: waist must be bigger than neck for male; waist + hip must be bigger than neck for female. Results below 2% or above 60% show "These measurements don't look right. Please check them."
- Tests: male, height 178, neck 38, waist 85 gives **16.4** (raw 16.436). Female, height 165, neck 32, waist 70, hip 95 gives **24.9** (raw 24.856).

### B5. `due-date-calculator`
- Inputs: first day of last period (`DateField`), average cycle length in days (default 28, allowed 21 to 45).
- Due date = last period date + 280 days + (cycle length − 28) days.
- Outputs: due date (main, written out like "Thursday, 8 October 2026"), current week and day of pregnancy as of today (weeks = floor(days since last period ÷ 7), days = the remainder), current trimester (week 0–13 first, 14–27 second, 28+ third), and days remaining.
- If the last period date is in the future, or more than 44 weeks ago, show an error.
- Tests: last period 2026-01-01, cycle 28 gives due date **2026-10-08**. Cycle 30 gives **2026-10-10**. With "today" = 2026-06-01: **21 weeks 4 days**, second trimester.

## Part C: Everyday tools

### C1. `age-calculator`
- Inputs: date of birth, and "age on" date (defaults to today).
- Output: age in years, months and days (main, e.g. "31 years, 3 months, 19 days"), plus total months, total weeks, total days, and the next birthday date with days until it.
- Rule for month ends: count whole years, then whole months, then days. When the anniversary day doesn't exist in a month (like 29 Feb in a non-leap year, or the 31st in a 30-day month), use the last day of that month.
- Validation: birth date can't be after the "age on" date.
- Tests: born 1995-08-15, on 2026-12-04 gives **31 years, 3 months, 19 days**, total days **11434**. Born 2000-02-29, on 2025-02-28 gives **25 years, 0 months, 0 days**. On 2025-03-01 it gives **25 years, 0 months, 1 day**. Born 2026-01-31, on 2026-02-28 gives **0 years, 1 month, 0 days**.

### C2. `date-difference-calculator`
- Inputs: start date, end date, checkbox "Include end date" (off by default), checkbox "Count working days only (Mon to Fri)".
- Outputs: total days (main), the same span as years, months and days (using the age calculator's function; reuse it), weeks + days, and the number of working days when that option is on.
- If the end date is before the start date, swap them and show a small note "Dates were swapped".
- Tests: 2026-01-01 to 2026-12-31 gives **364** days, or **365** with the end date included, and **11 months, 30 days**. Working days 2026-12-01 to 2026-12-31 with the end date included gives **23**. Working days 2026-01-01 to 2026-01-31 with the end date included gives **22**.

### C3. `square-footage-calculator`
- Inputs: shape (rectangle, circle, triangle), unit (feet, metres) and the shape's dimensions (rectangle: length and width; circle: radius; triangle: base and height). Optionally, "Add another area" to sum several shapes, up to 10 rows.
- Outputs: total area in sq ft (main) and sq m, plus each row's area.
- Tests: rectangle 12 × 10 ft gives **120 sq ft**, **11.15 sq m**. Circle radius 5 ft gives **78.54 sq ft**. Triangle base 10, height 6 ft gives **30 sq ft**.

### C4. `paint-calculator`
- Inputs: unit (metric/imperial), room length, room width, wall height, number of doors, number of windows, number of coats (default 2), and paint coverage per unit (default 10 m² per litre for metric, 350 sq ft per US gallon for imperial; editable).
- Wall area = 2 × (length + width) × height − doors × door area − windows × window area. Door area: 1.9 m² (or 21 sq ft). Window area: 1.5 m² (or 15 sq ft).
- Paint needed = wall area × coats ÷ coverage.
- Outputs: paint needed to 2 decimals (main), "buy" amount rounded up to the next whole litre or gallon, and the paintable wall area.
- If doors and windows take up all the wall area, show an error.
- Test: 4 × 5 m room, 2.7 m high, 1 door, 1 window, 2 coats, 10 m²/L gives wall area **45.2 m²**, paint **9.04 L**, buy **10 L**.

### C5. `tile-calculator`
- Inputs: unit (metric/imperial), floor length and width (m or ft), tile length and width (cm or inches), wastage % (default 10), optional tiles per box.
- Tiles needed = ceil(floor area ÷ tile area × (1 + wastage ÷ 100)). Convert everything to the same unit before dividing.
- Outputs: tiles needed (main), floor area, tiles without wastage (to 2 decimals), and boxes needed (ceil) when tiles per box is given.
- Test: floor 4 × 5 m, tile 60 × 60 cm, 10% wastage gives tiles without wastage **55.56**, tiles needed **62**. With 4 tiles per box, boxes = **16**.

## Part D: Registry, docs, commit
- Set these 10 tools to `status: 'live'` in `src/data/tools.ts`.
- Add each tool's "How to use" and "Formula used" text to `src/data/toolGuides.ts`, the same way as the Prompt 02 tools.
- Update `docs/STATUS.md`: prompt 03 done, the 10 live tools (22 total), the test count, and anything skipped.
- Add decisions to `docs/DECISIONS.md` (for example the date handling approach).
- Save this prompt as `docs/prompts/03-health-everyday.md`.

## Acceptance criteria (all must be true)
1. `npm run check`, `npm test` and `npm run build` pass with zero errors.
2. Every test value in this prompt exists as a unit test and passes.
3. All 10 tools work in the browser at desktop and at 360px width, with letters, empty fields, 0 and negative values never causing NaN, Infinity or a crash.
4. Change your computer's time zone to something west of UTC (for example America/Los_Angeles) or run the tests with `TZ=America/Los_Angeles npm test`. All date tests must still pass. Also run them with `TZ=Asia/Kolkata`. Record both results in STATUS.md.
5. Metric and Imperial give the same result for the same body (test at least one pair per health tool).
6. No new npm packages.
7. Commit message: `feat(health,everyday): add 10 live calculators with shared date and unit helpers`.

## Do NOT do in this task
- Don't build any other category's tools.
- Don't change Finance or Math tools except to reuse shared helpers.
- Don't add a date library (no dayjs, date-fns, moment). Use the helpers from A2.

When finished, print the summary required by AGENTS.md.
