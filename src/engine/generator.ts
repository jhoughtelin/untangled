import { Position, PuzzleDefinition } from './types';
import { isSolvable } from './solver';

/** Simple seeded PRNG (mulberry32) */
function createRng(seed: number): () => number {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export interface GenerateOptions {
  wallCount?: number;
  requireFill?: boolean;
}

export function generatePuzzle(
  rows: number,
  cols: number,
  numPairs: number,
  seed?: number,
  options?: GenerateOptions
): PuzzleDefinition {
  const rng = createRng(seed ?? Date.now());
  const wallCount = options?.wallCount ?? 0;
  const requireFill = options?.requireFill ?? false;

  for (let attempt = 0; attempt < 100; attempt++) {
    const result = tryGenerate(rows, cols, numPairs, rng);
    if (!result) continue;

    if (wallCount > 0) {
      const dotCells = new Set<string>();
      for (const [, p1, p2] of result.dots) {
        dotCells.add(`${p1.row},${p1.col}`);
        dotCells.add(`${p2.row},${p2.col}`);
      }

      const emptyCells: Position[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (!dotCells.has(`${r},${c}`)) {
            emptyCells.push({ row: r, col: c });
          }
        }
      }

      if (emptyCells.length < wallCount) continue;

      const shuffled = shuffle(emptyCells, rng);
      result.walls = shuffled.slice(0, wallCount);
    }

    result.requireFill = requireFill;

    if (isSolvable(result)) return result;
  }

  throw new Error(`Failed to generate ${rows}x${cols} puzzle with ${numPairs} pairs`);
}

function tryGenerate(
  rows: number,
  cols: number,
  numPairs: number,
  rng: () => number
): PuzzleDefinition | null {
  const grid: number[][] = Array.from({ length: rows }, () => Array(cols).fill(-1));
  const paths: Position[][] = [];

  for (let colorId = 0; colorId < numPairs; colorId++) {
    const path = growPath(grid, rows, cols, colorId, rng);
    if (!path || path.length < 3) return null;
    paths.push(path);
  }

  const dots: Array<[number, Position, Position]> = paths.map((path, i) => [
    i,
    path[0],
    path[path.length - 1],
  ]);

  // Verify all dot pairs are non-adjacent (distance >= 2)
  for (const [, pos1, pos2] of dots) {
    const dist = Math.abs(pos1.row - pos2.row) + Math.abs(pos1.col - pos2.col);
    if (dist < 2) return null;
  }

  return {
    rows,
    cols,
    dots,
    walls: [],
    requireFill: false,
  };
}

function growPath(
  grid: number[][],
  rows: number,
  cols: number,
  colorId: number,
  rng: () => number
): Position[] | null {
  const emptyCells: Position[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === -1) {
        emptyCells.push({ row: r, col: c });
      }
    }
  }

  if (emptyCells.length < 3) return null;

  const start = emptyCells[Math.floor(rng() * emptyCells.length)];
  const path: Position[] = [start];
  grid[start.row][start.col] = colorId;

  const minLength = 3;
  const maxLength = Math.min(Math.floor(rows * cols / 3), 15);
  const targetLength = minLength + Math.floor(rng() * (maxLength - minLength + 1));

  for (let step = 0; step < targetLength - 1; step++) {
    const current = path[path.length - 1];
    const directions = shuffle(
      [
        { row: -1, col: 0 },
        { row: 1, col: 0 },
        { row: 0, col: -1 },
        { row: 0, col: 1 },
      ],
      rng
    );

    let moved = false;
    for (const dir of directions) {
      const next = { row: current.row + dir.row, col: current.col + dir.col };
      if (
        next.row >= 0 &&
        next.row < rows &&
        next.col >= 0 &&
        next.col < cols &&
        grid[next.row][next.col] === -1
      ) {
        path.push(next);
        grid[next.row][next.col] = colorId;
        moved = true;
        break;
      }
    }

    if (!moved) break;
  }

  return path.length >= 3 ? path : null;
}
