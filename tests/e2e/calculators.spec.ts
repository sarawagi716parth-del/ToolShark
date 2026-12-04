import { openPage } from './helpers/files';
import { expect, test } from './helpers/test';

test('EMI calculator computes monthly EMI', async ({ page }) => {
  await openPage(page, '/finance/emi-calculator/');

  await page.getByLabel('Loan amount').fill('1,000,000');
  await page.getByLabel('Annual interest rate').fill('10');
  await page.getByLabel('Loan tenure (years)').fill('20');

  await expect(page.locator('main')).toContainText('9,650.22');
});

test('BMI calculator computes metric BMI', async ({ page }) => {
  await openPage(page, '/health/bmi-calculator/');

  await page.getByLabel('Weight', { exact: true }).fill('70');
  await page.getByLabel('Height', { exact: true }).fill('175');

  await expect(page.locator('main')).toContainText('22.9');
});

test('Age calculator computes exact age between dates', async ({ page }) => {
  await openPage(page, '/everyday/age-calculator/');

  const birthField = page.getByLabel('Date of birth');
  const asOfField = page.getByLabel('Age on date');
  await birthField.fill('1995-08-15');
  await asOfField.fill('2026-12-04');
  await expect(asOfField).toHaveValue('2026-12-04');

  await expect(page.locator('main')).toContainText(
    '31 years, 3 months, 19 days'
  );
});

test('Percentage calculator computes X% of Y', async ({ page }) => {
  await openPage(page, '/math/percentage-calculator/');

  await page.getByLabel('Percentage (X)').fill('15');
  await page.getByLabel('Of value (Y)').fill('200');

  const mode1Section = page.getByRole('region', {
    name: 'What is X percent of Y',
  });
  await expect(mode1Section).toContainText('30');
});

test('Cooking converter switches cleanly between US and metric cups', async ({
  page,
}) => {
  await openPage(page, '/everyday/cooking-converter/');

  await page.getByLabel('Ingredient').selectOption('all-purpose-flour');
  await page.getByLabel('Amount').fill('1');
  await page.getByLabel('From unit').selectOption('cups');
  await page.getByRole('radio', { name: /US cup/ }).click();

  await expect(page.locator('main')).toContainText('120 g');

  await page.getByRole('radio', { name: /Metric cup/ }).click();
  await expect(page.locator('main')).toContainText('126.8 g');
});
