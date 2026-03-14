export interface ScoreInput {
  rows: number;
  cols: number;
  numPairs: number;
  isPerfect: boolean;
  timeMs: number;
  parTimeMs: number;
  isFirstAttempt: boolean;
}

export interface ScoreResult {
  basePoints: number;
  totalPoints: number;
  perfectBonus: boolean;
  speedBonus: boolean;
  firstAttemptBonus: boolean;
  multiplier: number;
}

export function calculateScore(input: ScoreInput): ScoreResult {
  const basePoints = input.rows * input.cols + input.numPairs * 5;

  let multiplier = 1.0;
  const perfectBonus = input.isPerfect;
  const speedBonus = input.timeMs < input.parTimeMs;
  const firstAttemptBonus = input.isFirstAttempt;

  if (perfectBonus) multiplier *= 1.5;
  if (speedBonus) multiplier *= 1.2;
  if (firstAttemptBonus) multiplier *= 1.3;

  const totalPoints = Math.round(basePoints * multiplier);

  return {
    basePoints,
    totalPoints,
    perfectBonus,
    speedBonus,
    firstAttemptBonus,
    multiplier,
  };
}
