import { Position, PuzzleDefinition } from './types';

export interface SolveResult {
  solvable: boolean;
  paths: Map<number, Position[]>;
}

/** Max nodes to explore before giving up (prevents browser lockup) */
const DEFAULT_NODE_BUDGET = 500_000;

export function solvePuzzle(puzzle: PuzzleDefinition, nodeBudget = DEFAULT_NODE_BUDGET): SolveResult {
  const { rows, cols, dots } = puzzle;
  // Grid tracks which color occupies each cell (-1 = empty, -2 = wall)
  const grid: number[][] = Array.from({ length: rows }, () => Array(cols).fill(-1));

  // Mark walls
  for (const wall of puzzle.walls) {
    grid[wall.row][wall.col] = -2;
  }

  // Mark dot positions (dots are passable by their own color)
  for (const [colorId, pos1, pos2] of dots) {
    grid[pos1.row][pos1.col] = colorId;
    grid[pos2.row][pos2.col] = colorId;
  }

  const paths = new Map<number, Position[]>();
  const counter = { remaining: nodeBudget };

  if (solveRecursive(grid, dots, 0, paths, rows, cols, puzzle.requireFill, counter)) {
    return { solvable: true, paths };
  }

  return { solvable: false, paths: new Map() };
}

function solveRecursive(
  grid: number[][],
  dots: Array<[number, Position, Position]>,
  colorIndex: number,
  paths: Map<number, Position[]>,
  rows: number,
  cols: number,
  requireFill: boolean,
  counter: { remaining: number }
): boolean {
  if (counter.remaining <= 0) return false;

  if (colorIndex >= dots.length) {
    // All colors connected - check fill requirement
    if (requireFill) {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (grid[r][c] === -1) return false;
        }
      }
    }
    return true;
  }

  const [colorId, start, end] = dots[colorIndex];
  const path: Position[] = [start];

  // The start cell is already marked in the grid
  if (findPath(grid, path, end, colorId, rows, cols, dots, colorIndex, paths, requireFill, counter)) {
    return true;
  }

  return false;
}

function findPath(
  grid: number[][],
  path: Position[],
  target: Position,
  colorId: number,
  rows: number,
  cols: number,
  dots: Array<[number, Position, Position]>,
  colorIndex: number,
  paths: Map<number, Position[]>,
  requireFill: boolean,
  counter: { remaining: number }
): boolean {
  if (counter.remaining <= 0) return false;
  counter.remaining--;

  const current = path[path.length - 1];

  // Reached target
  if (current.row === target.row && current.col === target.col) {
    paths.set(colorId, [...path]);
    // Try to solve remaining colors
    if (solveRecursive(grid, dots, colorIndex + 1, paths, rows, cols, requireFill, counter)) {
      return true;
    }
    paths.delete(colorId);
    return false;
  }

  // Try all 4 directions
  const directions = [
    { row: -1, col: 0 },
    { row: 1, col: 0 },
    { row: 0, col: -1 },
    { row: 0, col: 1 },
  ];

  for (const dir of directions) {
    const next: Position = { row: current.row + dir.row, col: current.col + dir.col };

    if (next.row < 0 || next.row >= rows || next.col < 0 || next.col >= cols) continue;

    const cell = grid[next.row][next.col];

    // Can move to: empty cell, or the target dot cell (which has our colorId)
    if (cell === -1 || (next.row === target.row && next.col === target.col && cell === colorId)) {
      // Mark cell
      const prevValue = grid[next.row][next.col];
      grid[next.row][next.col] = colorId;
      path.push(next);

      if (findPath(grid, path, target, colorId, rows, cols, dots, colorIndex, paths, requireFill, counter)) {
        return true;
      }

      // Backtrack
      path.pop();
      grid[next.row][next.col] = prevValue;
    }
  }

  return false;
}

/** Quick check if a puzzle is solvable */
export function isSolvable(puzzle: PuzzleDefinition): boolean {
  return solvePuzzle(puzzle).solvable;
}
