export interface ToolGuide {
  howToUse: string;
  formulaUsed: string;
}

export const toolGuides: Record<string, ToolGuide> = {
  'emi-calculator': {
    howToUse:
      'Choose your currency, enter the loan principal, annual interest rate, and loan tenure in either years or months. Results update live as you type, showing your monthly EMI, total interest, principal-versus-interest split, and a yearly repayment table you can download as CSV.',
    formulaUsed:
      'Monthly rate r equals annual rate divided by 12 and 100, and n is the total months. EMI = P x r x (1 + r)^n / ((1 + r)^n - 1), or P / n when the interest rate is 0%.',
  },
  'mortgage-calculator': {
    howToUse:
      'Select your currency, enter the home price, choose whether your down payment is a percentage or a fixed amount, and enter the interest rate and loan term in years. The calculator updates your monthly payment, loan amount, total cost, and yearly amortization table live.',
    formulaUsed:
      'Loan amount equals home price minus down payment. Monthly mortgage payment uses the standard fixed-rate loan formula: Loan x r x (1 + r)^n / ((1 + r)^n - 1), where r is the monthly rate and n is term years times 12.',
  },
  'compound-interest-calculator': {
    howToUse:
      'Enter your starting principal, annual interest rate, investment duration in years, compounding frequency, and any optional monthly contribution. Review your projected final balance, total contributions, interest earned, and the year-by-year table.',
    formulaUsed:
      'The nominal annual rate with k compounding periods per year is converted to an effective monthly rate i = (1 + rate / 100 / k)^(k / 12) - 1. Each month, the balance grows by (1 + i) and adds the monthly contribution at the end of the month.',
  },
  'salary-to-hourly': {
    howToUse:
      'Select your currency, type your pay amount, choose the matching pay period, and adjust your hours per week, days per week, and weeks per year. All five equivalent pay figures update immediately with one-click Copy buttons.',
    formulaUsed:
      'Your input is first converted to an annual salary based on your work schedule, then divided to find weekly pay (yearly / weeks), daily pay (weekly / days), hourly pay (yearly / (hours x weeks)), and monthly pay (yearly / 12).',
  },
  'margin-markup-calculator': {
    howToUse:
      'Pick which two values you already know from the dropdown (such as Cost + Selling Price or Cost + Margin %), then enter those numbers. The calculator solves for the remaining cost, selling price, gross profit, margin percentage, and markup percentage.',
    formulaUsed:
      'Profit = Selling Price - Cost. Profit Margin % = (Profit / Selling Price) x 100, while Markup % = (Profit / Cost) x 100.',
  },
  'roi-calculator': {
    howToUse:
      'Choose your currency, enter the initial amount invested, the total amount returned, and the holding period in years or months. You immediately see your total ROI percentage, net gain or loss, and annualized return.',
    formulaUsed:
      'ROI % = ((Amount Returned - Amount Invested) / Amount Invested) x 100. Annualized ROI % = ((Amount Returned / Amount Invested)^(1 / years) - 1) x 100.',
  },
  'percentage-calculator': {
    howToUse:
      'Use any of the three cards on this page depending on the question you want to answer: finding X% of a number, finding what percentage X is of Y, or measuring percentage increase or decrease between two values. Results and Copy buttons update live.',
    formulaUsed:
      'X% of Y = (X / 100) x Y; X as a % of Y = (X / Y) x 100; Percentage change = ((Final - Initial) / |Initial|) x 100.',
  },
  'grade-calculator': {
    howToUse:
      'Switch between "Test grade" to score a completed assignment and "What do I need on my final?" to plan an upcoming exam. Enter your points or percentages and the calculator displays your grade and whether your target score is reachable.',
    formulaUsed:
      'Test grade % = (Points Earned / Total Points) x 100 with standard 90/80/70/60 letter cutoffs. Required final score = (Target - Current x (1 - w)) / w, where w is final exam weight divided by 100.',
  },
  'p-value-calculator': {
    howToUse:
      'Choose whether your test statistic is a z-score (normal distribution) or a t-score (Student t-distribution), enter the score and degrees of freedom if applicable, and select left-tailed, right-tailed, or two-tailed. The p-value and 0.05 significance check update automatically.',
    formulaUsed:
      'p-values are computed from the cumulative distribution function (CDF): left-tailed = CDF(score), right-tailed = 1 - CDF(score), and two-tailed = 2 x min(CDF(score), 1 - CDF(score)), using Cody rational approximation for the normal CDF and the regularized incomplete beta function for Student t.',
  },
  'confidence-interval-calculator': {
    howToUse:
      'Enter your sample mean, sample standard deviation, and sample size (at least 2), then pick a 90%, 95%, or 99% confidence level. The lower and upper interval bounds, margin of error, and critical t* value appear immediately.',
    formulaUsed:
      'Confidence Interval = Mean +/- t* x (s / sqrt(n)), where t* is the inverse Student t quantile at 1 - (1 - confidence) / 2 with n - 1 degrees of freedom.',
  },
  'sig-fig-calculator': {
    howToUse:
      'Select "Count sig figs" to inspect a typed number (including trailing decimals or scientific notation like 1.200e3) or "Round to N sig figs" to round any value to a chosen precision. Results update as you type.',
    formulaUsed:
      'Counting follows standard significant figure rules on the text digits (leading zeros never count; trailing zeros count only when a decimal point is present; scientific notation counts only the coefficient). Rounding shifts the number to N significant digits half away from zero.',
  },
  'standard-deviation-calculator': {
    howToUse:
      'Paste or type numbers separated by commas, spaces, or new lines into the text box. The calculator shows how many numbers were parsed, lists any ignored text tokens, and computes count, sum, mean, median, min, max, range, standard deviation, and variance.',
    formulaUsed:
      'Mean is the sum divided by n. Population variance divides the sum of squared deviations from the mean by n, while sample variance divides by n - 1; standard deviation is the square root of variance.',
  },
};
