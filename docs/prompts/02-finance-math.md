# Prompt 02: Finance & Math Calculators

Read `AGENTS.md`, `docs/SPEC.md` and `docs/STATUS.md` fully before writing any code. Follow AGENTS.md for the whole task. Prompt 01 (scaffold) is already done: the registry, layout and all pages exist, with every tool marked `coming-soon`.

## Goal of this task
Build the 6 Finance tools and the 6 Math tools from SPEC.md sections 8.1 and 8.2 so they fully work, plus the shared calculator building blocks that later calculator tasks will reuse. Then switch these 12 tools to `status: 'live'` in the registry.

## Part A: Shared building blocks (build these first)

### A1. `src/lib/shared/number.ts` (with tests)
- `parseNumber(input: string): number | null`
  - Trims spaces. Accepts plain numbers, decimals, negatives, and thousands separators in both Western (`1,000,000`) and Indian (`10,00,000`) style by removing commas.
  - Accepts scientific notation (`1.2e3`).
  - Returns `null` for empty, `"-"`, `"."`, letters, or anything that is not a finite number. Never returns `NaN` or `Infinity`.
- `roundTo(value: number, decimals: number): number`, rounding half away from zero and avoiding float noise (for example `roundTo(1.005, 2)` must be `1.01`).
- `formatNumber(value: number, decimals = 2, locale?: string): string` using `Intl.NumberFormat`.
- `formatCurrency(value: number, currency: string, locale?: string): string` using `Intl.NumberFormat`.

### A2. Currency preference
- `src/lib/shared/currency.ts`: a list of supported currencies (INR, USD, EUR, GBP, AED, CAD, AUD, SGD), `getDefaultCurrency()` (INR if `navigator.language` ends in `-IN`, else USD), and get/set helpers that save the user's choice in `localStorage` under the key `toolshark.currency`. Wrap every `localStorage` call in try/catch so it never crashes.
- All finance tools show a small currency dropdown and share this saved choice.

### A3. Shared React UI in `src/components/ui/` (reuse these in every calculator)
- `NumberField`: label, text input with `inputMode="decimal"`, optional prefix/suffix (like `₹` or `%`), optional help text, inline error message below the field. Uses `parseNumber`. Must have a proper `<label for>` link.
- `SelectField`: label plus native `<select>`.
- `SegmentedToggle`: for switching modes (like "Years / Months", "Metric / Imperial"). Keyboard accessible.
- `ResultPanel`: a highlighted box with one main result (big) and a list of secondary results (label + value). Every value has a small Copy button.
- `DataTable`: a simple responsive table that scrolls horizontally on small screens, with a "Download CSV" button.
- `CalculatorShell`: the standard layout for a calculator. Inputs on the left and results on the right on desktop, stacked on mobile.

### A4. Calculator behaviour rules (apply to all 12 tools)
- Results update live as the user types. No "Calculate" button needed.
- Each tool starts with sensible example values filled in, so the result shows immediately on page load.
- If any input is invalid or out of range, show an inline error on that field and show "Enter valid values to see the result" in the results panel. Never show `NaN`, `Infinity`, `undefined` or a negative amount where that makes no sense.
- Show money to 2 decimals and percentages to 2 decimals unless stated otherwise.
- Add a short "How to use" section (2 to 4 sentences) and a "Formula used" section in plain language under each calculator, written in the tool page.
- Each tool page uses its React component as an island with `client:load`.

## Part B: Finance tools

Put logic in `src/lib/finance/<tool>.ts` and UI in `src/components/tools/finance/`.

### B1. `emi-calculator`
- Inputs: loan amount, annual interest rate %, tenure with a Years/Months toggle.
- Formula: monthly rate r = annual rate / 12 / 100, n = months. EMI = P × r × (1+r)^n ÷ ((1+r)^n − 1). If the rate is 0, EMI = P ÷ n.
- Outputs: monthly EMI (main), total interest, total payment, a simple bar showing the principal vs interest split, and a **yearly** amortization table (Year, Principal paid, Interest paid, Closing balance).
- Validation: amount > 0, rate 0 to 50, tenure 1 to 600 months.
- Tests (to 2 decimals): P = 1,000,000, rate 10%, 240 months, EMI = **9650.22**, total interest = **1316051.95**. Rate 0, P = 120000, 12 months, EMI = **10000**. The amortization table's principal column must add up to P (within 0.01) and the final closing balance must be 0.

### B2. `mortgage-calculator`
- Inputs: home price, down payment with an Amount/% toggle, annual rate %, term in years.
- Loan = price − down payment. Monthly payment uses the same formula as EMI (reuse the EMI function; don't copy it).
- Outputs: monthly payment (main), loan amount, total interest, total cost (down payment + all payments), and a yearly amortization table.
- Validation: down payment must be less than the price.
- Test: price 300000, down 20%, rate 6.5%, 30 years. Loan = **240000**, monthly = **1516.96**.

### B3. `compound-interest-calculator`
- Inputs: principal, annual rate %, years, compounding frequency (yearly, half-yearly, quarterly, monthly, daily = 365), optional monthly contribution (default 0).
- Method: convert to an effective monthly rate i = (1 + rate/100/k)^(k/12) − 1, where k is compounding periods per year. Then go month by month for years × 12 months: balance = balance × (1 + i) + monthly contribution (contribution added at the end of each month).
- Outputs: final amount (main), total contributed (principal + contributions), total interest earned, and a year-by-year table (Year, Contributions so far, Interest so far, Balance).
- Tests: P = 10000, 8%, 10 years, monthly compounding, no contribution, gives **22196.40**. Same, but with a contribution of 1000/month, gives **205142.44**. P = 10000, 8%, 10 years, yearly compounding, gives **21589.25**.

### B4. `salary-to-hourly`
- Inputs: pay amount, pay period (hourly, daily, weekly, monthly, yearly), hours per week (default 40), days per week (default 5), weeks per year (default 52).
- Convert the input to yearly first, then derive all the others: hourly = yearly ÷ (hours per week × weeks per year), daily = weekly ÷ days per week, weekly = yearly ÷ weeks per year, monthly = yearly ÷ 12.
- Output: a result list showing all 5 periods.
- Test: 52000 yearly with defaults gives hourly **25**, weekly **1000**, monthly **4333.33**, daily **200**.

### B5. `margin-markup-calculator`
- Inputs: a mode selector with 4 modes: (1) cost + price, (2) cost + margin %, (3) cost + markup %, (4) price + margin %.
- Definitions: profit = price − cost. Margin % = profit ÷ price × 100. Markup % = profit ÷ cost × 100.
- Outputs: cost, price, profit, margin %, markup %.
- Validation: margin must be below 100%. Cost and price must be positive.
- Tests: cost 50, price 80 gives profit **30**, margin **37.5**, markup **60**. Cost 50, margin 37.5% gives price **80**. Cost 50, markup 60% gives price **80**. Price 80, margin 37.5% gives cost **50**.

### B6. `roi-calculator`
- Inputs: amount invested, amount returned, investment period with a Years/Months toggle.
- ROI % = (returned − invested) ÷ invested × 100. Annualized ROI % = ((returned ÷ invested)^(1 ÷ years) − 1) × 100.
- Outputs: ROI % (main), gain or loss amount, annualized ROI %.
- Test: invested 1000, returned 1500, 3 years gives ROI **50.00**, annualized **14.47**. A loss case (1000 to 800) must show a negative ROI correctly.

## Part C: Math tools

Logic goes in `src/lib/math/<tool>.ts`, UI in `src/components/tools/math/`.

### C1. `percentage-calculator`
- Three modes shown together as three small cards on one page:
  1. What is X% of Y? (15% of 200 = **30**)
  2. X is what % of Y? (30 of 200 = **15%**)
  3. % change from X to Y. (80 to 100 = **+25%**, 100 to 80 = **−20%**). Show "increase" or "decrease". If X is 0, show an error saying a change from zero can't be expressed as a percentage.

### C2. `grade-calculator`
- Mode 1, "Test grade": points earned + total points gives a percentage and a letter grade (A ≥ 90, B ≥ 80, C ≥ 70, D ≥ 60, F below). Test: 45 of 50 = **90%**, grade **A**.
- Mode 2, "What do I need on my final?": current grade %, target grade %, final exam weight %. Required = (target − current × (1 − w)) ÷ w, where w = weight ÷ 100.
  - Test: current 85, target 90, weight 30% gives **101.67**. When the result is above 100, show the number and the message "Not reachable with a normal score". When it's 0 or below, show "You've already reached your target".

### C3. `p-value-calculator`
- Inputs: test type (z or t), score, degrees of freedom (only for t), tail (left, right, two-tailed).
- Implement in `src/lib/math/distributions.ts` (with its own tests, because C4 reuses it):
  - `normalCdf(z)` using a high-accuracy method (for example the Cody or Hart algorithm), accurate to at least 1e-7.
  - `studentTCdf(t, df)` using the regularized incomplete beta function, computed with a continued fraction (Lentz's method).
  - `studentTInv(p, df)` by bisection or Newton's method on `studentTCdf`, accurate to 1e-6.
- Output: p-value to 4 decimals, plus a plain line: "Significant at 0.05" or "Not significant at 0.05".
- Tests (within 1e-4): z = 1.96 two-tailed gives **0.0500**. z = 1.645 right-tailed gives **0.0500**. t = 2.228, df = 10, two-tailed gives **0.0500**. t = −0.5, df = 5, two-tailed gives **0.6383**.

### C4. `confidence-interval-calculator`
- Inputs: sample mean, sample standard deviation, sample size n (≥ 2), confidence level (90, 95, 99).
- Uses the t-distribution with n − 1 degrees of freedom: margin = t* × sd ÷ √n, where t* = `studentTInv(1 − (1 − level)/2, n − 1)`.
- Outputs: the interval [lower, upper] (main), margin of error, and t*.
- Test: mean 100, sd 15, n 25, 95% gives t* **2.0639**, margin **6.19**, interval **[93.81, 106.19]**.

### C5. `sig-fig-calculator`
- Mode 1, count significant figures in a number typed as text. Work on the string, not a JavaScript number, so trailing zeros are not lost. Rules: non-zero digits count; zeros between non-zero digits count; leading zeros never count; trailing zeros count only if there's a decimal point; for scientific notation count only the coefficient.
  - Tests: `0.00450` gives **3**. `1200` gives **2**. `1200.` gives **4**. `1.200e3` gives **4**. `105` gives **3**. `0` gives **1**.
- Mode 2, round a number to N significant figures and return a **string**.
  - Tests: 123456 to 3 gives **"123000"**. 0.0012345 to 2 gives **"0.0012"**. 2.5 to 1 gives **"3"**.

### C6. `standard-deviation-calculator`
- Input: a textarea where numbers can be separated by commas, spaces, or new lines. Show how many numbers were read, and list any tokens that were ignored.
- Outputs: count, sum, mean, median, min, max, range, population std dev, sample std dev, population variance, sample variance.
- With fewer than 2 numbers, the sample values show "Needs at least 2 values".
- Test: `2, 4, 4, 4, 5, 5, 7, 9` gives mean **5**, median **4.5**, population sd **2**, sample sd **2.1381**, sample variance **4.5714**.

## Part D: Registry, docs, commit
- Set these 12 tools to `status: 'live'` in `src/data/tools.ts`. Update the registry test if it checks statuses.
- On each live tool page, the "This tool is coming soon" placeholder must be replaced by the real tool.
- Update `docs/STATUS.md`: mark prompt 02 done, list the 12 live tools, paste the test summary line (number of tests passed), and note anything skipped.
- Add decisions to `docs/DECISIONS.md` (for example which normal CDF algorithm you used).
- Save this prompt as `docs/prompts/02-finance-math.md` if it isn't already there.

## Acceptance criteria (all must be true)
1. `npm run check`, `npm test` and `npm run build` pass with zero errors.
2. Every test value given in this prompt exists as a unit test and passes.
3. All 12 tool pages work in the browser with live results, at desktop width and at 360px width.
4. Typing letters, leaving fields empty, or entering 0 or negative values never shows NaN, Infinity, or a crash. Check this by hand on every tool and say in STATUS.md that you did.
5. Finance tools remember the chosen currency across pages and after a reload.
6. The amortization and yearly tables download as CSV correctly.
7. No new npm packages were added. Everything here is plain TypeScript.
8. Commit message: `feat(finance,math): add 12 live calculators and shared calculator UI`.

## Do NOT do in this task
- Do not build any other category's tools.
- Do not add charts libraries; the principal vs interest bar is a simple CSS bar.
- Do not add animations or the shark.
- Do not restyle the layout from prompt 01 beyond what these tools need.

When finished, print the summary required by AGENTS.md.
