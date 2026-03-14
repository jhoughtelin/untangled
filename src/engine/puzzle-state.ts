import { createGrid, posEquals, isValidMove } from './grid';
import { GameState, Position, PuzzleDefinition } from './types';

export function createGameState(puzzle: PuzzleDefinition): GameState {
  return {
    puzzle,
    grid: createGrid(puzzle),
    paths: new Map(),
    hasUndone: false,
    moveCount: 0,
    startTime: Date.now(),
  };
}

export function startPath(state: GameState, pos: Position): boolean {
  const cell = state.grid[pos.row][pos.col];
  if (cell.dot === null) return false;

  const colorId = cell.dot;

  if (state.paths.has(colorId)) {
    clearPath(state, colorId);
  }

  if (cell.pathColor !== null && cell.pathColor !== colorId) {
    truncatePathAt(state, cell.pathColor, pos);
  }

  state.paths.set(colorId, [pos]);
  state.grid[pos.row][pos.col].pathColor = colorId;
  state.moveCount++;

  return true;
}

export function extendPath(state: GameState, colorId: number, pos: Position): boolean {
  const path = state.paths.get(colorId);
  if (!path || path.length === 0) return false;

  const lastPos = path[path.length - 1];

  // Backtrack
  if (path.length >= 2 && posEquals(path[path.length - 2], pos)) {
    const removed = path.pop()!;
    state.grid[removed.row][removed.col].pathColor =
      state.grid[removed.row][removed.col].dot === colorId ? colorId : null;
    return true;
  }

  if (posEquals(lastPos, pos)) return false;
  if (path.some((p) => posEquals(p, pos))) return false;
  if (!isValidMove(state.grid, lastPos, pos, colorId)) return false;

  const targetCell = state.grid[pos.row][pos.col];

  if (targetCell.pathColor !== null && targetCell.pathColor !== colorId) {
    truncatePathAt(state, targetCell.pathColor, pos);
  }

  path.push(pos);
  state.grid[pos.row][pos.col].pathColor = colorId;

  return true;
}

function truncatePathAt(state: GameState, colorId: number, pos: Position): void {
  const path = state.paths.get(colorId);
  if (!path) return;

  const idx = path.findIndex((p) => posEquals(p, pos));
  if (idx === -1) return;

  const removed = path.splice(idx);
  for (const cell of removed) {
    const gridCell = state.grid[cell.row][cell.col];
    if (gridCell.dot !== colorId) {
      gridCell.pathColor = null;
    }
  }

  if (path.length <= 0) {
    state.paths.delete(colorId);
  }
}

export function clearPath(state: GameState, colorId: number): void {
  const path = state.paths.get(colorId);
  if (!path) return;

  for (const pos of path) {
    const cell = state.grid[pos.row][pos.col];
    cell.pathColor = null;
  }

  state.paths.delete(colorId);
  state.hasUndone = true;
}

export function isLevelComplete(state: GameState): boolean {
  const { puzzle, grid, paths } = state;

  for (const [colorId, pos1, pos2] of puzzle.dots) {
    const path = paths.get(colorId);
    if (!path || path.length < 2) return false;

    const start = path[0];
    const end = path[path.length - 1];

    const connectsForward =
      (posEquals(start, pos1) && posEquals(end, pos2)) ||
      (posEquals(start, pos2) && posEquals(end, pos1));

    if (!connectsForward) return false;
  }

  if (puzzle.requireFill) {
    for (let r = 0; r < puzzle.rows; r++) {
      for (let c = 0; c < puzzle.cols; c++) {
        const cell = grid[r][c];
        if (!cell.wall && cell.pathColor === null && cell.dot === null) {
          return false;
        }
      }
    }
  }

  return true;
}
