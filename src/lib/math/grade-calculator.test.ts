import { describe, expect, it } from 'vitest';
import {
  calculateRequiredFinalGrade,
  calculateTestGrade,
} from './grade-calculator';

describe('grade-calculator', () => {
  it('computes test grade percentage and letter grade', () => {
    expect(calculateTestGrade(45, 50)).toEqual({
      percentage: 90,
      letterGrade: 'A',
    });
    expect(calculateTestGrade(80, 100).letterGrade).toBe('B');
    expect(calculateTestGrade(70, 100).letterGrade).toBe('C');
    expect(calculateTestGrade(60, 100).letterGrade).toBe('D');
    expect(calculateTestGrade(59, 100).letterGrade).toBe('F');
    expect(calculateTestGrade(0, 50)).toEqual({
      percentage: 0,
      letterGrade: 'F',
    });
  });

  it('computes required final exam grade and status messages', () => {
    expect(calculateRequiredFinalGrade(85, 90, 30)).toEqual({
      requiredPct: 101.67,
      status: 'not-reachable',
    });
    expect(calculateRequiredFinalGrade(85, 88, 30)).toEqual({
      requiredPct: 95,
      status: 'reachable',
    });
    expect(calculateRequiredFinalGrade(95, 70, 20)).toEqual({
      requiredPct: -30,
      status: 'already-reached',
    });
  });

  it('rejects invalid inputs', () => {
    expect(() => calculateTestGrade(-1, 50)).toThrow();
    expect(() => calculateTestGrade(10, 0)).toThrow();
    expect(() => calculateRequiredFinalGrade(-1, 90, 30)).toThrow();
    expect(() => calculateRequiredFinalGrade(85, 90, 0)).toThrow();
    expect(() => calculateRequiredFinalGrade(85, 90, 101)).toThrow();
  });
});
