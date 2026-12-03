import { assertFinite, roundTo } from '../shared/number';

export type LetterGrade = 'A' | 'B' | 'C' | 'D' | 'F';

export interface TestGradeResult {
  percentage: number;
  letterGrade: LetterGrade;
}

export type FinalGradeStatus =
  | 'reachable'
  | 'not-reachable'
  | 'already-reached';

export interface RequiredFinalGradeResult {
  requiredPct: number;
  status: FinalGradeStatus;
}

export function getLetterGrade(percentage: number): LetterGrade {
  if (percentage >= 90) return 'A';
  if (percentage >= 80) return 'B';
  if (percentage >= 70) return 'C';
  if (percentage >= 60) return 'D';
  return 'F';
}

export function calculateTestGrade(
  earned: number,
  total: number
): TestGradeResult {
  if (!Number.isFinite(earned) || earned < 0) {
    throw new Error('Points earned cannot be negative.');
  }
  if (!Number.isFinite(total) || total <= 0) {
    throw new Error('Total points must be greater than 0.');
  }
  const percentage = roundTo(
    assertFinite((earned / total) * 100, 'Test grade'),
    2
  );
  return {
    percentage,
    letterGrade: getLetterGrade(percentage),
  };
}

export function calculateRequiredFinalGrade(
  currentPct: number,
  targetPct: number,
  finalWeightPct: number
): RequiredFinalGradeResult {
  if (!Number.isFinite(currentPct) || currentPct < 0) {
    throw new Error('Current grade cannot be negative.');
  }
  if (!Number.isFinite(targetPct) || targetPct < 0) {
    throw new Error('Target grade cannot be negative.');
  }
  if (
    !Number.isFinite(finalWeightPct) ||
    finalWeightPct <= 0 ||
    finalWeightPct > 100
  ) {
    throw new Error('Final exam weight must be between 0% and 100%.');
  }

  const w = finalWeightPct / 100;
  const requiredRaw = assertFinite(
    (targetPct - currentPct * (1 - w)) / w,
    'Required final grade'
  );
  const requiredPct = roundTo(requiredRaw, 2);

  let status: FinalGradeStatus = 'reachable';
  if (requiredPct > 100) {
    status = 'not-reachable';
  } else if (requiredPct <= 0) {
    status = 'already-reached';
  }

  return {
    requiredPct,
    status,
  };
}
