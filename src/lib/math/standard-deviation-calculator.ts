import { parseNumber, roundTo } from '../shared/number';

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
 * Splits text on commas, spaces, and newlines into valid finite numbers
 * and a list of any tokens that could not be parsed.
 */
export function parseNumberList(input: string): ParsedNumberList {
  const tokens = input
    .split(/[\s,]+/)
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
  const sumRaw = values.reduce((acc, v) => acc + v, 0);
  const meanRaw = sumRaw / count;

  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(count / 2);
  const medianRaw =
    count % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];

  const minRaw = sorted[0];
  const maxRaw = sorted[count - 1];
  const rangeRaw = maxRaw - minRaw;

  const squaredDiffSum = values.reduce((acc, v) => {
    const diff = v - meanRaw;
    return acc + diff * diff;
  }, 0);

  const popVarRaw = squaredDiffSum / count;
  const popSdRaw = Math.sqrt(popVarRaw);

  const sampleVarRaw = count >= 2 ? squaredDiffSum / (count - 1) : null;
  const sampleSdRaw = sampleVarRaw !== null ? Math.sqrt(sampleVarRaw) : null;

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
