import { assertFinite, roundTo } from '../shared/number';
import { calculateBmr, type BiologicalSex } from './bmr-calculator';

export type ActivityLevelId =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'very'
  | 'extra';

export interface ActivityLevelOption {
  id: ActivityLevelId;
  label: string;
  description: string;
  multiplier: number;
}

export const ACTIVITY_LEVELS: ActivityLevelOption[] = [
  {
    id: 'sedentary',
    label: 'Sedentary (1.2)',
    description: 'Little or no exercise, desk job',
    multiplier: 1.2,
  },
  {
    id: 'light',
    label: 'Lightly active (1.375)',
    description: 'Light exercise or sports 1-3 days/week',
    multiplier: 1.375,
  },
  {
    id: 'moderate',
    label: 'Moderately active (1.55)',
    description: 'Moderate exercise 3-5 days/week',
    multiplier: 1.55,
  },
  {
    id: 'very',
    label: 'Very active (1.725)',
    description: 'Hard exercise 6-7 days/week',
    multiplier: 1.725,
  },
  {
    id: 'extra',
    label: 'Extra active (1.9)',
    description: 'Very hard exercise or physical job',
    multiplier: 1.9,
  },
];

export interface CalorieTarget {
  id: string;
  label: string;
  pace: string;
  calories: number;
  belowSafeMinimum: boolean;
}

export interface CalorieResult {
  bmr: number;
  tdee: number;
  safeMinimum: number;
  targets: CalorieTarget[];
}

export function calculateCalories(
  sex: BiologicalSex,
  age: number,
  weightKg: number,
  heightCm: number,
  activityLevel: ActivityLevelId
): CalorieResult {
  const level = ACTIVITY_LEVELS.find((a) => a.id === activityLevel);
  if (!level) {
    throw new Error('Invalid activity level.');
  }

  const bmrResult = calculateBmr(sex, age, weightKg, heightCm);
  const tdeeRaw = assertFinite(
    bmrResult.rawBmr * level.multiplier,
    'Daily maintenance calories'
  );
  const tdee = roundTo(tdeeRaw, 0);
  const safeMinimum = sex === 'male' ? 1500 : 1200;

  const makeTarget = (
    id: string,
    label: string,
    pace: string,
    delta: number,
    isLoss: boolean
  ): CalorieTarget => {
    const raw = assertFinite(tdeeRaw + delta, label);
    const calories = Math.max(0, roundTo(raw, 0));
    return {
      id,
      label,
      pace,
      calories,
      belowSafeMinimum: isLoss && calories < safeMinimum,
    };
  };

  const targets: CalorieTarget[] = [
    makeTarget('mild-loss', 'Mild weight loss', '~0.25 kg / week', -250, true),
    makeTarget('loss', 'Weight loss', '~0.5 kg / week', -500, true),
    makeTarget('fast-loss', 'Fast weight loss', '~1 kg / week', -1000, true),
    makeTarget('mild-gain', 'Mild weight gain', '~0.25 kg / week', 250, false),
    makeTarget('gain', 'Weight gain', '~0.5 kg / week', 500, false),
  ];

  return {
    bmr: bmrResult.bmr,
    tdee,
    safeMinimum,
    targets,
  };
}
