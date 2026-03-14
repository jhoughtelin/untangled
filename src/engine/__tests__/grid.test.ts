import { describe, it, expect } from 'vitest';
import { createGrid, posEquals, getNeighbors, isValidMove } from '../grid';
import { PuzzleDefinition } from '../types';

const simplePuzzle: PuzzleDefinition = {
  rows: 5,
  cols: 5,
  dots: [
    [0, { row: 0, col: 0 }, { row: 0, col: 4 }],
    [1, { row: 4, col: 0 }, { row: 4, col: 4 }],
  ],
  walls: [],
  requireFill: false,
};

describe('createGrid', () => {
  it('creates grid with correct dimensions', () => {
    const grid = createGrid(simplePuzzle);
    expect(grid.length).toBe(5);
    expect(grid[0].length).toBe(5);
  });

  it('places dots in correct positions', () => {
    const grid = createGrid(simplePuzzle);
    expect(grid[0][0].dot).toBe(0);
    expect(grid[0][4].dot).toBe(0);
    expect(grid[4][0].dot).toBe(1);
    expect(grid[4][4].dot).toBe(1);
  });

  it('marks walls', () => {
    const puzzleWithWalls: PuzzleDefinition = {
      ...simplePuzzle,
      walls: [{ row: 2, col: 2 }],
    };
    const grid = createGrid(puzzleWithWalls);
    expect(grid[2][2].wall).toBe(true);
    expect(grid[0][0].wall).toBe(false);
  });
});

describe('posEquals', () => {
  it('returns true for same position', () => {
    expect(posEquals({ row: 1, col: 2 }, { row: 1, col: 2 })).toBe(true);
  });

  it('returns false for different position', () => {
    expect(posEquals({ row: 1, col: 2 }, { row: 1, col: 3 })).toBe(false);
  });
});

describe('getNeighbors', () => {
  it('returns 4 neighbors for center cell', () => {
    const neighbors = getNeighbors({ row: 2, col: 2 }, 5, 5);
    expect(neighbors.length).toBe(4);
  });

  it('returns 2 neighbors for corner cell', () => {
    const neighbors = getNeighbors({ row: 0, col: 0 }, 5, 5);
    expect(neighbors.length).toBe(2);
  });
});

describe('isValidMove', () => {
  it('allows move to adjacent empty cell', () => {
    const grid = createGrid(simplePuzzle);
    expect(isValidMove(grid, { row: 0, col: 0 }, { row: 0, col: 1 }, 0)).toBe(true);
  });

  it('blocks move to wall cell', () => {
    const puzzleWithWalls: PuzzleDefinition = {
      ...simplePuzzle,
      walls: [{ row: 0, col: 1 }],
    };
    const grid = createGrid(puzzleWithWalls);
    expect(isValidMove(grid, { row: 0, col: 0 }, { row: 0, col: 1 }, 0)).toBe(false);
  });

  it('blocks move to non-adjacent cell', () => {
    const grid = createGrid(simplePuzzle);
    expect(isValidMove(grid, { row: 0, col: 0 }, { row: 0, col: 2 }, 0)).toBe(false);
  });
});
