import { assertFinite, parseNumber, roundTo } from '../shared/number';

export interface ParsedNumberList {
  values: number[];
  ignoredTokens: string[];
}

export interface StatisticsResult {
  count: number;
  sum: number;
  mean: number;
  median: number;
  min: number;
  max: number;
  range: number;
  populationStdDev: number;
  sampleStdDev: number | null;
  populationVariance: number;
  sampleVariance: number | null;
}

/**
 * Splits text on commas, semicolons, spaces, tabs, and newlines into valid
 * finite numbers and a list of any tokens that could not be parsed.
 */
export function parseNumberList(input: string): ParsedNumberList {
  const tokens = input
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);

  const values: number[] = [];
  const ignoredTokens: string[] = [];

  for (const token of tokens) {
    const parsed = parseNumber(token);
    if (parsed === null) {
      ignoredTokens.push(token);
    } else {
      values.push(parsed);
    }
  }

  return { values, ignoredTokens };
}

export function calculateStatistics(values: number[]): StatisticsResult {
  if (values.length === 0) {
    throw new Error('Enter at least one valid number.');
  }
  for (const v of values) {
    if (!Number.isFinite(v)) {
      throw new Error('All values must be finite numbers.');
    }
  }

  const count = values.length;
  const sumRaw = assertFinite(
    values.reduce((acc, v) => acc + v, 0),
    'Sum'
  );
  const meanRaw = assertFinite(sumRaw / count, 'Mean');

  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(count / 2);
  const medianRaw = assertFinite(
    count % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid],
    'Median'
  );

  const minRaw = assertFinite(sorted[0], 'Minimum');
  const maxRaw = assertFinite(sorted[count - 1], 'Maximum');
  const rangeRaw = assertFinite(maxRaw - minRaw, 'Range');

  const squaredDiffSum = assertFinite(
    values.reduce((acc, v) => {
      const diff = v - meanRaw;
      return acc + diff * diff;
    }, 0),
    'Variance'
  );

  const popVarRaw = assertFinite(squaredDiffSum / count, 'Population variance');
  const popSdRaw = assertFinite(Math.sqrt(popVarRaw), 'Population standard deviation');

  const sampleVarRaw =
    count >= 2
      ? assertFinite(squaredDiffSum / (count - 1), 'Sample variance')
      : null;
  const sampleSdRaw =
    sampleVarRaw !== null
      ? assertFinite(Math.sqrt(sampleVarRaw), 'Sample standard deviation')
      : null;

  return {
    count,
    sum: roundTo(sumRaw, 4),
    mean: roundTo(meanRaw, 4),
    median: roundTo(medianRaw, 4),
    min: roundTo(minRaw, 4),
    max: roundTo(maxRaw, 4),
    range: roundTo(rangeRaw, 4),
    populationStdDev: roundTo(popSdRaw, 4),
    sampleStdDev: sampleSdRaw !== null ? roundTo(sampleSdRaw, 4) : null,
    populationVariance: roundTo(popVarRaw, 4),
    sampleVariance: sampleVarRaw !== null ? roundTo(sampleVarRaw, 4) : null,
  };
}
