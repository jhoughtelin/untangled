import { describe, it, expect } from 'vitest';
import { solvePuzzle, isSolvable } from '../solver';
import { PuzzleDefinition } from '../types';

describe('solver', () => {
  it('solves a simple puzzle', () => {
    const puzzle: PuzzleDefinition = {
      rows: 3,
      cols: 3,
      dots: [[0, { row: 0, col: 0 }, { row: 0, col: 2 }]],
      walls: [],
      requireFill: false,
    };
    const result = solvePuzzle(puzzle);
    expect(result.solvable).toBe(true);
    expect(result.paths.get(0)?.length).toBeGreaterThanOrEqual(3);
  });

  it('solves a two-color puzzle', () => {
    const puzzle: PuzzleDefinition = {
      rows: 3,
      cols: 3,
      dots: [
        [0, { row: 0, col: 0 }, { row: 0, col: 2 }],
        [1, { row: 2, col: 0 }, { row: 2, col: 2 }],
      ],
      walls: [],
      requireFill: false,
    };
    const result = solvePuzzle(puzzle);
    expect(result.solvable).toBe(true);
  });

  it('detects unsolvable puzzle', () => {
    // Two pairs that must cross on a 2x2 grid
    const puzzle: PuzzleDefinition = {
      rows: 2,
      cols: 2,
      dots: [
        [0, { row: 0, col: 0 }, { row: 1, col: 1 }],
        [1, { row: 0, col: 1 }, { row: 1, col: 0 }],
      ],
      walls: [],
      requireFill: false,
    };
    expect(isSolvable(puzzle)).toBe(false);
  });

  it('handles walls correctly', () => {
    // Path must go around wall
    const puzzle: PuzzleDefinition = {
      rows: 3,
      cols: 3,
      dots: [[0, { row: 0, col: 0 }, { row: 0, col: 2 }]],
      walls: [{ row: 0, col: 1 }],
      requireFill: false,
    };
    const result = solvePuzzle(puzzle);
    expect(result.solvable).toBe(true);
    // Path must go through row 1 to avoid wall
    const path = result.paths.get(0)!;
    expect(path.some(p => p.row === 1)).toBe(true);
  });

  it('checks fill requirement', () => {
    // 3x3 grid with one pair - can connect but can't fill all 9 cells with one path
    const puzzle: PuzzleDefinition = {
      rows: 3,
      cols: 3,
      dots: [[0, { row: 0, col: 0 }, { row: 0, col: 1 }]],
      walls: [],
      requireFill: true,
    };
    // Only one pair: path can't fill all 9 cells
    expect(isSolvable(puzzle)).toBe(false);
  });
});
