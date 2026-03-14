import { CellState, Position, PuzzleDefinition } from './types';

export function createGrid(puzzle: PuzzleDefinition): CellState[][] {
  const grid: CellState[][] = [];

  for (let r = 0; r < puzzle.rows; r++) {
    const row: CellState[] = [];
    for (let c = 0; c < puzzle.cols; c++) {
      row.push({ dot: null, pathColor: null, wall: false });
    }
    grid.push(row);
  }

  for (const [colorId, pos1, pos2] of puzzle.dots) {
    grid[pos1.row][pos1.col].dot = colorId;
    grid[pos2.row][pos2.col].dot = colorId;
  }

  for (const wall of puzzle.walls) {
    grid[wall.row][wall.col].wall = true;
  }

  return grid;
}

export function posEquals(a: Position, b: Position): boolean {
  return a.row === b.row && a.col === b.col;
}

export function getNeighbors(pos: Position, rows: number, cols: number): Position[] {
  const directions = [
    { row: -1, col: 0 },
    { row: 1, col: 0 },
    { row: 0, col: -1 },
    { row: 0, col: 1 },
  ];

  return directions
    .map((d) => ({ row: pos.row + d.row, col: pos.col + d.col }))
    .filter((p) => p.row >= 0 && p.row < rows && p.col >= 0 && p.col < cols);
}

export function isValidMove(
  grid: CellState[][],
  from: Position,
  to: Position,
  colorId: number
): boolean {
  const dr = Math.abs(from.row - to.row);
  const dc = Math.abs(from.col - to.col);
  if (dr + dc !== 1) return false;

  if (to.row < 0 || to.row >= grid.length || to.col < 0 || to.col >= grid[0].length) {
    return false;
  }

  const cell = grid[to.row][to.col];
  if (cell.wall) return false;

  return true;
}
