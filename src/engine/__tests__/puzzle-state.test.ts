import { describe, it, expect } from 'vitest';
import {
  createGameState,
  startPath,
  extendPath,
  clearPath,
  isLevelComplete,
} from '../puzzle-state';
import { PuzzleDefinition } from '../types';

const simplePuzzle: PuzzleDefinition = {
  rows: 3,
  cols: 3,
  dots: [
    [0, { row: 0, col: 0 }, { row: 0, col: 2 }],
  ],
  walls: [],
  requireFill: false,
};

describe('createGameState', () => {
  it('initializes with empty paths', () => {
    const state = createGameState(simplePuzzle);
    expect(state.paths.size).toBe(0);
    expect(state.hasUndone).toBe(false);
  });
});

describe('startPath', () => {
  it('starts a path from a dot', () => {
    const state = createGameState(simplePuzzle);
    const result = startPath(state, { row: 0, col: 0 });
    expect(result).toBe(true);
    expect(state.paths.get(0)?.length).toBe(1);
  });

  it('rejects starting from empty cell', () => {
    const state = createGameState(simplePuzzle);
    const result = startPath(state, { row: 1, col: 1 });
    expect(result).toBe(false);
  });
});

describe('extendPath', () => {
  it('extends path to adjacent cell', () => {
    const state = createGameState(simplePuzzle);
    startPath(state, { row: 0, col: 0 });
    const result = extendPath(state, 0, { row: 0, col: 1 });
    expect(result).toBe(true);
    expect(state.paths.get(0)?.length).toBe(2);
  });

  it('truncates other color path when crossing', () => {
    const puzzle: PuzzleDefinition = {
      rows: 3,
      cols: 3,
      dots: [
        [0, { row: 0, col: 0 }, { row: 2, col: 0 }],
        [1, { row: 1, col: 0 }, { row: 1, col: 2 }],
      ],
      walls: [],
      requireFill: false,
    };
    const state = createGameState(puzzle);
    // Draw color 1 across row 1
    startPath(state, { row: 1, col: 0 });
    extendPath(state, 1, { row: 1, col: 1 });
    extendPath(state, 1, { row: 1, col: 2 });
    expect(state.paths.get(1)?.length).toBe(3);

    // Draw color 0 through row 1 col 0 -> this takes color 1's start dot cell
    startPath(state, { row: 0, col: 0 });
    extendPath(state, 0, { row: 1, col: 0 });
    // Color 1 path should be truncated since we took its start dot cell
    expect(state.paths.get(1)).toBeUndefined();
  });
});

describe('clearPath', () => {
  it('removes path and updates grid', () => {
    const state = createGameState(simplePuzzle);
    startPath(state, { row: 0, col: 0 });
    extendPath(state, 0, { row: 0, col: 1 });
    clearPath(state, 0);
    expect(state.paths.get(0)).toBeUndefined();
    expect(state.grid[0][1].pathColor).toBeNull();
    expect(state.hasUndone).toBe(true);
  });
});

describe('isLevelComplete', () => {
  it('returns false when not all pairs connected', () => {
    const state = createGameState(simplePuzzle);
    expect(isLevelComplete(state)).toBe(false);
  });

  it('returns true when all pairs connected', () => {
    const state = createGameState(simplePuzzle);
    startPath(state, { row: 0, col: 0 });
    extendPath(state, 0, { row: 0, col: 1 });
    extendPath(state, 0, { row: 0, col: 2 });
    expect(isLevelComplete(state)).toBe(true);
  });

  it('checks fill requirement', () => {
    const fillPuzzle: PuzzleDefinition = {
      ...simplePuzzle,
      requireFill: true,
    };
    const state = createGameState(fillPuzzle);
    startPath(state, { row: 0, col: 0 });
    extendPath(state, 0, { row: 0, col: 1 });
    extendPath(state, 0, { row: 0, col: 2 });
    // Connected but not all cells filled
    expect(isLevelComplete(state)).toBe(false);
  });
});
