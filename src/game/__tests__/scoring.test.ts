import { describe, it, expect } from 'vitest';
import { calculateScore, ScoreResult } from '../scoring';

describe('calculateScore', () => {
  it('calculates base score from grid size and pairs', () => {
    const result = calculateScore({
      rows: 5,
      cols: 5,
      numPairs: 3,
      isPerfect: false,
      timeMs: 60000,
      parTimeMs: 30000,
      isFirstAttempt: false,
    });
    expect(result.basePoints).toBe(40); // 5*5 + 3*5 = 40
    expect(result.totalPoints).toBeGreaterThan(0);
  });

  it('applies perfect solve multiplier', () => {
    const perfect = calculateScore({
      rows: 5, cols: 5, numPairs: 3,
      isPerfect: true, timeMs: 60000, parTimeMs: 30000, isFirstAttempt: false,
    });
    const imperfect = calculateScore({
      rows: 5, cols: 5, numPairs: 3,
      isPerfect: false, timeMs: 60000, parTimeMs: 30000, isFirstAttempt: false,
    });
    expect(perfect.totalPoints).toBeGreaterThan(imperfect.totalPoints);
    expect(perfect.perfectBonus).toBe(true);
  });

  it('applies speed bonus when under par time', () => {
    const fast = calculateScore({
      rows: 5, cols: 5, numPairs: 3,
      isPerfect: false, timeMs: 10000, parTimeMs: 30000, isFirstAttempt: false,
    });
    const slow = calculateScore({
      rows: 5, cols: 5, numPairs: 3,
      isPerfect: false, timeMs: 60000, parTimeMs: 30000, isFirstAttempt: false,
    });
    expect(fast.totalPoints).toBeGreaterThan(slow.totalPoints);
    expect(fast.speedBonus).toBe(true);
  });

  it('applies first attempt bonus', () => {
    const first = calculateScore({
      rows: 5, cols: 5, numPairs: 3,
      isPerfect: false, timeMs: 60000, parTimeMs: 30000, isFirstAttempt: true,
    });
    const retry = calculateScore({
      rows: 5, cols: 5, numPairs: 3,
      isPerfect: false, timeMs: 60000, parTimeMs: 30000, isFirstAttempt: false,
    });
    expect(first.totalPoints).toBeGreaterThan(retry.totalPoints);
  });
});
