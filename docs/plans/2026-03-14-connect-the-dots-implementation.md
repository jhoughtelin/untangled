# Connect the Dots - Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a mobile-first web puzzle game where players connect colored dot pairs on a grid without crossing paths, featuring curated level packs, endless mode, cosmetic unlocks, and daily engagement hooks.

**Architecture:** Component-based TypeScript with four layers: engine (pure logic), rendering (Pixi.js v8), game (state/progression/persistence), and UI (DOM overlays). The engine layer is framework-agnostic and fully testable. Rendering uses Pixi.js for the gameplay canvas. Menus use HTML/CSS overlays.

**Tech Stack:** TypeScript (strict), Pixi.js v8, GSAP, Vite, Vitest

---

## Task 1: Project Scaffolding

**Files:**
- Replace: `package.json`
- Replace: `tsconfig.json`
- Replace: `src/index.ts` → `src/main.ts`
- Create: `index.html`
- Create: `src/styles.css`
- Create: `vite.config.ts`

**Step 1: Scaffold Vite project with dependencies**

```bash
npm create vite@latest . -- --template vanilla-ts
```

If it won't overwrite, manually update files. Install deps:

```bash
npm install pixi.js gsap
npm install -D vitest
```

**Step 2: Configure `vite.config.ts`**

```typescript
import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: true, // expose on local network for mobile testing
  },
});
```

**Step 3: Set up `index.html`**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="mobile-web-app-capable" content="yes" />
  <title>Connect the Dots</title>
  <link rel="stylesheet" href="/src/styles.css" />
</head>
<body>
  <div id="game-canvas"></div>
  <div id="ui-overlay"></div>
  <script type="module" src="/src/main.ts"></script>
</body>
</html>
```

**Step 4: Set up `src/styles.css`**

```css
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #1a1a2e;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #fff;
  touch-action: none;
  -webkit-user-select: none;
  user-select: none;
}

#game-canvas {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

#ui-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 10;
}

#ui-overlay > * {
  pointer-events: auto;
}
```

**Step 5: Set up `src/main.ts` with basic Pixi app**

```typescript
import { Application } from 'pixi.js';

async function init() {
  const app = new Application();
  await app.init({
    background: '#1a1a2e',
    resizeTo: window,
    antialias: true,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
  });

  const container = document.getElementById('game-canvas');
  if (container) {
    container.appendChild(app.canvas);
  }

  console.log('Connect the Dots initialized');
}

init();
```

**Step 6: Update `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "strict": true,
    "skipLibCheck": true,
    "outDir": "dist",
    "sourceMap": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"]
  },
  "include": ["src"]
}
```

**Step 7: Verify it runs**

```bash
npx vite dev
```

Open browser, verify black canvas renders with no errors.

**Step 8: Commit**

```bash
git add -A
git commit -m "feat: scaffold Vite + Pixi.js v8 + TypeScript project"
```

---

## Task 2: Grid & Cell Engine (Pure Logic)

**Files:**
- Create: `src/engine/types.ts`
- Create: `src/engine/grid.ts`
- Test: `src/engine/__tests__/grid.test.ts`

**Step 1: Define core types in `src/engine/types.ts`**

```typescript
export interface Position {
  row: number;
  col: number;
}

export interface CellState {
  /** Color ID of dot placed here, or null */
  dot: number | null;
  /** Color ID of path passing through, or null */
  pathColor: number | null;
  /** Is this cell a wall? */
  wall: boolean;
}

export interface PuzzleDefinition {
  rows: number;
  cols: number;
  /** Array of dot pairs: [colorId, pos1, pos2] */
  dots: Array<[number, Position, Position]>;
  /** Wall positions */
  walls: Position[];
  /** Does this puzzle require filling all cells? */
  requireFill: boolean;
}

export interface PathSegment {
  colorId: number;
  cells: Position[];
}

export interface GameState {
  puzzle: PuzzleDefinition;
  grid: CellState[][];
  paths: Map<number, Position[]>;
  /** Track if player has undone/redrawn any path */
  hasUndone: boolean;
  /** Number of moves (path draw actions) */
  moveCount: number;
  /** Start time in ms */
  startTime: number;
}
```

**Step 2: Write failing tests for grid in `src/engine/__tests__/grid.test.ts`**

```typescript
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
```

**Step 3: Run tests to verify they fail**

```bash
npx vitest run src/engine/__tests__/grid.test.ts
```

Expected: FAIL - modules not found.

**Step 4: Implement `src/engine/grid.ts`**

```typescript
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
  // Must be adjacent
  const dr = Math.abs(from.row - to.row);
  const dc = Math.abs(from.col - to.col);
  if (dr + dc !== 1) return false;

  // Must be in bounds
  if (to.row < 0 || to.row >= grid.length || to.col < 0 || to.col >= grid[0].length) {
    return false;
  }

  const cell = grid[to.row][to.col];

  // Can't move to wall
  if (cell.wall) return false;

  return true;
}
```

**Step 5: Run tests to verify they pass**

```bash
npx vitest run src/engine/__tests__/grid.test.ts
```

Expected: All PASS.

**Step 6: Commit**

```bash
git add src/engine/
git commit -m "feat: add grid engine with cell types, grid creation, and move validation"
```

---

## Task 3: Puzzle State & Path Management

**Files:**
- Create: `src/engine/puzzle-state.ts`
- Test: `src/engine/__tests__/puzzle-state.test.ts`

**Step 1: Write failing tests in `src/engine/__tests__/puzzle-state.test.ts`**

```typescript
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

    // Draw color 0 through row 1 col 0 -> row 1 col 1 (should truncate color 1)
    startPath(state, { row: 0, col: 0 });
    extendPath(state, 0, { row: 1, col: 0 });
    // Color 1 path should be truncated since we took its start dot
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
```

**Step 2: Run tests to verify they fail**

```bash
npx vitest run src/engine/__tests__/puzzle-state.test.ts
```

**Step 3: Implement `src/engine/puzzle-state.ts`**

```typescript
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

  // Must start from a dot
  if (cell.dot === null) return false;

  const colorId = cell.dot;

  // If path already exists for this color, clear it first
  if (state.paths.has(colorId)) {
    clearPath(state, colorId);
  }

  // If another color's path is on this cell (shouldn't happen on dot), clear it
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

  // Check if moving back on own path (backtrack)
  if (path.length >= 2 && posEquals(path[path.length - 2], pos)) {
    // Remove last cell from path
    const removed = path.pop()!;
    state.grid[removed.row][removed.col].pathColor =
      state.grid[removed.row][removed.col].dot === colorId ? colorId : null;
    return true;
  }

  // Already at this position
  if (posEquals(lastPos, pos)) return false;

  // Already in this path
  if (path.some((p) => posEquals(p, pos))) return false;

  // Must be adjacent
  if (!isValidMove(state.grid, lastPos, pos, colorId)) return false;

  const targetCell = state.grid[pos.row][pos.col];

  // If target has a dot of a different color, can't go there
  if (targetCell.dot !== null && targetCell.dot !== colorId) return false;

  // If target has another color's path, truncate that path at this point
  if (targetCell.pathColor !== null && targetCell.pathColor !== colorId) {
    truncatePathAt(state, targetCell.pathColor, pos);
  }

  // If target has a dot of our color, this completes the connection
  path.push(pos);
  state.grid[pos.row][pos.col].pathColor = colorId;

  return true;
}

function truncatePathAt(state: GameState, colorId: number, pos: Position): void {
  const path = state.paths.get(colorId);
  if (!path) return;

  const idx = path.findIndex((p) => posEquals(p, pos));
  if (idx === -1) return;

  // Remove from idx onward (or from 0 to idx, whichever is shorter path to a dot)
  // Simple approach: remove the segment that contains pos
  const removed = path.splice(idx);
  for (const cell of removed) {
    const gridCell = state.grid[cell.row][cell.col];
    if (gridCell.dot !== colorId) {
      gridCell.pathColor = null;
    }
  }

  // If path is now empty or just one dot, remove it entirely
  if (path.length <= 0) {
    state.paths.delete(colorId);
  }
}

export function clearPath(state: GameState, colorId: number): void {
  const path = state.paths.get(colorId);
  if (!path) return;

  for (const pos of path) {
    const cell = state.grid[pos.row][pos.col];
    if (cell.dot !== colorId) {
      cell.pathColor = null;
    } else {
      cell.pathColor = null;
    }
  }

  state.paths.delete(colorId);
  state.hasUndone = true;
}

export function isLevelComplete(state: GameState): boolean {
  const { puzzle, grid, paths } = state;

  // Check all dot pairs are connected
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

  // Check fill requirement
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
```

**Step 4: Run tests**

```bash
npx vitest run src/engine/__tests__/puzzle-state.test.ts
```

Expected: All PASS.

**Step 5: Commit**

```bash
git add src/engine/
git commit -m "feat: add puzzle state management with path drawing, clearing, and completion detection"
```

---

## Task 4: Puzzle Generator

**Files:**
- Create: `src/engine/generator.ts`
- Test: `src/engine/__tests__/generator.test.ts`

**Step 1: Write failing tests in `src/engine/__tests__/generator.test.ts`**

```typescript
import { describe, it, expect } from 'vitest';
import { generatePuzzle } from '../generator';

describe('generatePuzzle', () => {
  it('generates a puzzle with correct dimensions', () => {
    const puzzle = generatePuzzle(5, 5, 3);
    expect(puzzle.rows).toBe(5);
    expect(puzzle.cols).toBe(5);
  });

  it('generates correct number of dot pairs', () => {
    const puzzle = generatePuzzle(5, 5, 3);
    expect(puzzle.dots.length).toBe(3);
  });

  it('all dots are within grid bounds', () => {
    const puzzle = generatePuzzle(7, 7, 5);
    for (const [, pos1, pos2] of puzzle.dots) {
      expect(pos1.row).toBeGreaterThanOrEqual(0);
      expect(pos1.row).toBeLessThan(7);
      expect(pos1.col).toBeGreaterThanOrEqual(0);
      expect(pos1.col).toBeLessThan(7);
      expect(pos2.row).toBeGreaterThanOrEqual(0);
      expect(pos2.row).toBeLessThan(7);
      expect(pos2.col).toBeGreaterThanOrEqual(0);
      expect(pos2.col).toBeLessThan(7);
    }
  });

  it('dot pairs are not adjacent', () => {
    for (let i = 0; i < 10; i++) {
      const puzzle = generatePuzzle(5, 5, 3);
      for (const [, pos1, pos2] of puzzle.dots) {
        const dist = Math.abs(pos1.row - pos2.row) + Math.abs(pos1.col - pos2.col);
        expect(dist).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('generates with seed for deterministic results', () => {
    const p1 = generatePuzzle(5, 5, 3, 42);
    const p2 = generatePuzzle(5, 5, 3, 42);
    expect(p1.dots).toEqual(p2.dots);
  });
});
```

**Step 2: Run tests to verify they fail**

```bash
npx vitest run src/engine/__tests__/generator.test.ts
```

**Step 3: Implement `src/engine/generator.ts`**

The algorithm: fill a grid with non-intersecting random paths, then place dots at endpoints.

```typescript
import { Position, PuzzleDefinition } from './types';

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

export function generatePuzzle(
  rows: number,
  cols: number,
  numPairs: number,
  seed?: number
): PuzzleDefinition {
  const rng = createRng(seed ?? Date.now());

  // Keep trying until we get a valid puzzle
  for (let attempt = 0; attempt < 100; attempt++) {
    const result = tryGenerate(rows, cols, numPairs, rng);
    if (result) return result;
  }

  // Fallback: return a simple puzzle (should rarely happen)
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
  // Find a random empty starting cell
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

  // Random walk to grow the path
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
```

**Step 4: Run tests**

```bash
npx vitest run src/engine/__tests__/generator.test.ts
```

Expected: All PASS.

**Step 5: Commit**

```bash
git add src/engine/generator.ts src/engine/__tests__/generator.test.ts
git commit -m "feat: add procedural puzzle generator with seeded RNG"
```

---

## Task 5: Scoring System

**Files:**
- Create: `src/game/scoring.ts`
- Test: `src/game/__tests__/scoring.test.ts`

**Step 1: Write failing tests in `src/game/__tests__/scoring.test.ts`**

```typescript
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
    expect(result.basePoints).toBe(50); // 5*5 + 3*? - some formula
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
```

**Step 2: Run tests to verify they fail**

```bash
npx vitest run src/game/__tests__/scoring.test.ts
```

**Step 3: Implement `src/game/scoring.ts`**

```typescript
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
  // Base: grid area + pairs * 5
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
```

**Step 4: Run tests**

```bash
npx vitest run src/game/__tests__/scoring.test.ts
```

**Step 5: Commit**

```bash
git add src/game/
git commit -m "feat: add scoring system with perfect, speed, and first-attempt bonuses"
```

---

## Task 6: Persistence (localStorage)

**Files:**
- Create: `src/game/persistence.ts`
- Test: `src/game/__tests__/persistence.test.ts`

**Step 1: Write failing tests in `src/game/__tests__/persistence.test.ts`**

```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { SaveData, loadSave, writeSave, getDefaultSave } from '../persistence';

// Mock localStorage
const store: Record<string, string> = {};
const mockStorage = {
  getItem: (key: string) => store[key] ?? null,
  setItem: (key: string, value: string) => { store[key] = value; },
  removeItem: (key: string) => { delete store[key]; },
  clear: () => { Object.keys(store).forEach((k) => delete store[k]); },
  get length() { return Object.keys(store).length; },
  key: (i: number) => Object.keys(store)[i] ?? null,
};

describe('persistence', () => {
  beforeEach(() => {
    mockStorage.clear();
  });

  it('returns default save when no data exists', () => {
    const save = loadSave(mockStorage as Storage);
    expect(save.points).toBe(0);
    expect(save.completedLevels).toEqual({});
    expect(save.equippedCosmetics.dotStyle).toBe('classic');
  });

  it('saves and loads data', () => {
    const save = getDefaultSave();
    save.points = 500;
    save.completedLevels['pack1_level1'] = { perfect: true, bestTimeMs: 5000 };
    writeSave(save, mockStorage as Storage);

    const loaded = loadSave(mockStorage as Storage);
    expect(loaded.points).toBe(500);
    expect(loaded.completedLevels['pack1_level1'].perfect).toBe(true);
  });

  it('handles corrupted data gracefully', () => {
    mockStorage.setItem('ctd_save', 'not-json');
    const save = loadSave(mockStorage as Storage);
    expect(save.points).toBe(0);
  });
});
```

**Step 2: Run tests to verify they fail**

```bash
npx vitest run src/game/__tests__/persistence.test.ts
```

**Step 3: Implement `src/game/persistence.ts`**

```typescript
const SAVE_KEY = 'ctd_save';

export interface LevelCompletion {
  perfect: boolean;
  bestTimeMs: number;
}

export interface EquippedCosmetics {
  dotStyle: string;
  lineStyle: string;
  background: string;
  completionEffect: string;
}

export interface StreakData {
  dailyStreak: number;
  lastPlayDate: string; // ISO date string YYYY-MM-DD
  winStreak: number;
}

export interface SaveData {
  points: number;
  completedLevels: Record<string, LevelCompletion>;
  unlockedCosmetics: string[];
  equippedCosmetics: EquippedCosmetics;
  streaks: StreakData;
  endlessBestStreak: Record<string, number>; // gridSize -> streak
  currentPack: number;
}

export function getDefaultSave(): SaveData {
  return {
    points: 0,
    completedLevels: {},
    unlockedCosmetics: ['classic_dot', 'solid_line', 'default_bg', 'confetti_effect'],
    equippedCosmetics: {
      dotStyle: 'classic',
      lineStyle: 'solid',
      background: 'default',
      completionEffect: 'confetti',
    },
    streaks: {
      dailyStreak: 0,
      lastPlayDate: '',
      winStreak: 0,
    },
    endlessBestStreak: {},
    currentPack: 0,
  };
}

export function loadSave(storage: Storage = localStorage): SaveData {
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return getDefaultSave();
    const parsed = JSON.parse(raw);
    // Merge with defaults to handle missing fields from older saves
    return { ...getDefaultSave(), ...parsed };
  } catch {
    return getDefaultSave();
  }
}

export function writeSave(data: SaveData, storage: Storage = localStorage): void {
  storage.setItem(SAVE_KEY, JSON.stringify(data));
}
```

**Step 4: Run tests**

```bash
npx vitest run src/game/__tests__/persistence.test.ts
```

**Step 5: Commit**

```bash
git add src/game/persistence.ts src/game/__tests__/persistence.test.ts
git commit -m "feat: add localStorage persistence with save/load and defaults"
```

---

## Task 7: Level Data & Pack Definitions

**Files:**
- Create: `src/data/colors.ts`
- Create: `src/data/packs.ts`
- Create: `src/data/cosmetics.ts`

**Step 1: Create color palette in `src/data/colors.ts`**

```typescript
/** Game colors - each color has a main and a light variant */
export const GAME_COLORS: Array<{ name: string; hex: string; light: string }> = [
  { name: 'red', hex: '#FF4444', light: '#FF8888' },
  { name: 'blue', hex: '#4488FF', light: '#88BBFF' },
  { name: 'green', hex: '#44CC44', light: '#88EE88' },
  { name: 'yellow', hex: '#FFCC00', light: '#FFE066' },
  { name: 'purple', hex: '#AA44FF', light: '#CC88FF' },
  { name: 'orange', hex: '#FF8800', light: '#FFAA44' },
  { name: 'cyan', hex: '#00CCCC', light: '#66EEEE' },
  { name: 'pink', hex: '#FF66AA', light: '#FF99CC' },
  { name: 'lime', hex: '#88DD00', light: '#BBFF44' },
  { name: 'teal', hex: '#009988', light: '#44CCBB' },
  { name: 'coral', hex: '#FF6655', light: '#FF9988' },
  { name: 'indigo', hex: '#5544CC', light: '#8877EE' },
];
```

**Step 2: Create pack definitions in `src/data/packs.ts`**

Create Pack 1 with 5 hand-crafted levels initially. The rest will be generated or added later.

```typescript
import { PuzzleDefinition } from '../engine/types';

export interface PackDefinition {
  id: string;
  name: string;
  description: string;
  theme: {
    background: string;
    gridLine: string;
    cellBg: string;
  };
  levels: PuzzleDefinition[];
  requiredToUnlockNext: number; // how many levels must be complete
}

export const PACKS: PackDefinition[] = [
  {
    id: 'pack1',
    name: 'First Steps',
    description: 'Learn the basics',
    theme: {
      background: '#1a1a2e',
      gridLine: '#2a2a4e',
      cellBg: '#16213e',
    },
    requiredToUnlockNext: 3,
    levels: [
      // Level 1: 5x5, 3 pairs, very simple
      {
        rows: 5, cols: 5,
        dots: [
          [0, { row: 0, col: 0 }, { row: 4, col: 0 }],
          [1, { row: 0, col: 4 }, { row: 4, col: 4 }],
          [2, { row: 2, col: 1 }, { row: 2, col: 3 }],
        ],
        walls: [],
        requireFill: false,
      },
      // Level 2: 5x5, 3 pairs, slightly harder
      {
        rows: 5, cols: 5,
        dots: [
          [0, { row: 0, col: 0 }, { row: 4, col: 4 }],
          [1, { row: 0, col: 4 }, { row: 4, col: 0 }],
          [2, { row: 2, col: 0 }, { row: 2, col: 4 }],
        ],
        walls: [],
        requireFill: false,
      },
      // Level 3: 5x5, 4 pairs
      {
        rows: 5, cols: 5,
        dots: [
          [0, { row: 0, col: 0 }, { row: 3, col: 3 }],
          [1, { row: 0, col: 4 }, { row: 3, col: 1 }],
          [2, { row: 4, col: 0 }, { row: 1, col: 3 }],
          [3, { row: 4, col: 4 }, { row: 1, col: 1 }],
        ],
        walls: [],
        requireFill: false,
      },
      // Level 4: 5x5, 4 pairs, must cross paths mentally
      {
        rows: 5, cols: 5,
        dots: [
          [0, { row: 0, col: 1 }, { row: 4, col: 3 }],
          [1, { row: 0, col: 3 }, { row: 4, col: 1 }],
          [2, { row: 2, col: 0 }, { row: 0, col: 4 }],
          [3, { row: 2, col: 4 }, { row: 4, col: 0 }],
        ],
        walls: [],
        requireFill: false,
      },
      // Level 5: 5x5, 4 pairs
      {
        rows: 5, cols: 5,
        dots: [
          [0, { row: 0, col: 2 }, { row: 4, col: 2 }],
          [1, { row: 1, col: 0 }, { row: 3, col: 4 }],
          [2, { row: 1, col: 4 }, { row: 3, col: 0 }],
          [3, { row: 0, col: 0 }, { row: 4, col: 4 }],
        ],
        walls: [],
        requireFill: false,
      },
    ],
  },
  // Pack 2-8 will be added with generated levels
];

export function getPackProgress(
  packId: string,
  completedLevels: Record<string, unknown>
): { completed: number; total: number } {
  const pack = PACKS.find((p) => p.id === packId);
  if (!pack) return { completed: 0, total: 0 };

  let completed = 0;
  for (let i = 0; i < pack.levels.length; i++) {
    if (completedLevels[`${packId}_${i}`]) completed++;
  }

  return { completed, total: pack.levels.length };
}
```

**Step 3: Create cosmetics in `src/data/cosmetics.ts`**

```typescript
export interface CosmeticItem {
  id: string;
  name: string;
  category: 'dot' | 'line' | 'background' | 'effect';
  price: number; // 0 = free/default
  preview: string; // description for the shop
}

export const COSMETICS: CosmeticItem[] = [
  // Dot styles
  { id: 'classic_dot', name: 'Classic', category: 'dot', price: 0, preview: 'Simple circles' },
  { id: 'gem_dot', name: 'Gems', category: 'dot', price: 200, preview: 'Sparkling gems' },
  { id: 'star_dot', name: 'Stars', category: 'dot', price: 350, preview: 'Shining stars' },
  { id: 'flower_dot', name: 'Flowers', category: 'dot', price: 500, preview: 'Blooming flowers' },
  { id: 'neon_dot', name: 'Neon', category: 'dot', price: 750, preview: 'Glowing neon rings' },

  // Line styles
  { id: 'solid_line', name: 'Solid', category: 'line', price: 0, preview: 'Clean solid lines' },
  { id: 'glow_line', name: 'Glow', category: 'line', price: 200, preview: 'Soft glowing lines' },
  { id: 'dashed_line', name: 'Dashed', category: 'line', price: 300, preview: 'Dashed pattern' },
  { id: 'rainbow_line', name: 'Rainbow', category: 'line', price: 600, preview: 'Rainbow gradient' },
  { id: 'dotted_line', name: 'Dotted', category: 'line', price: 400, preview: 'Dotted trail' },

  // Backgrounds
  { id: 'default_bg', name: 'Midnight', category: 'background', price: 0, preview: 'Deep blue' },
  { id: 'dark_bg', name: 'Dark Mode', category: 'background', price: 150, preview: 'Pure black' },
  { id: 'paper_bg', name: 'Paper', category: 'background', price: 300, preview: 'Warm paper texture' },
  { id: 'chalk_bg', name: 'Chalkboard', category: 'background', price: 450, preview: 'Green chalkboard' },
  { id: 'galaxy_bg', name: 'Galaxy', category: 'background', price: 800, preview: 'Starry space' },

  // Completion effects
  { id: 'confetti_effect', name: 'Confetti', category: 'effect', price: 0, preview: 'Classic confetti' },
  { id: 'fireworks_effect', name: 'Fireworks', category: 'effect', price: 300, preview: 'Firework bursts' },
  { id: 'ripple_effect', name: 'Ripple', category: 'effect', price: 400, preview: 'Water ripple' },
  { id: 'sparkle_effect', name: 'Sparkle', category: 'effect', price: 500, preview: 'Magic sparkles' },
];

export function getCosmeticsByCategory(category: CosmeticItem['category']): CosmeticItem[] {
  return COSMETICS.filter((c) => c.category === category);
}
```

**Step 4: Commit**

```bash
git add src/data/
git commit -m "feat: add color palette, pack definitions, and cosmetic items"
```

---

## Task 8: Game State Manager

**Files:**
- Create: `src/game/state.ts`
- Create: `src/game/daily.ts`
- Create: `src/game/progression.ts`

**Step 1: Implement `src/game/state.ts`**

Central game state that ties persistence, scoring, and progression together.

```typescript
import { SaveData, loadSave, writeSave } from './persistence';
import { calculateScore, ScoreInput } from './scoring';
import { PuzzleDefinition } from '../engine/types';
import { PACKS, PackDefinition } from '../data/packs';

export class GameManager {
  save: SaveData;

  constructor() {
    this.save = loadSave();
  }

  persist(): void {
    writeSave(this.save);
  }

  addPoints(amount: number): void {
    this.save.points += amount;
    this.persist();
  }

  spendPoints(amount: number): boolean {
    if (this.save.points < amount) return false;
    this.save.points -= amount;
    this.persist();
    return true;
  }

  completeLevel(
    packId: string,
    levelIndex: number,
    scoreInput: ScoreInput
  ): { score: ReturnType<typeof calculateScore>; newUnlock: boolean } {
    const key = `${packId}_${levelIndex}`;
    const score = calculateScore(scoreInput);

    const existing = this.save.completedLevels[key];
    const isNewCompletion = !existing;

    // Only update if first completion or better time
    if (!existing || scoreInput.timeMs < existing.bestTimeMs) {
      this.save.completedLevels[key] = {
        perfect: score.perfectBonus || (existing?.perfect ?? false),
        bestTimeMs: Math.min(scoreInput.timeMs, existing?.bestTimeMs ?? Infinity),
      };
    }

    if (isNewCompletion) {
      this.save.points += score.totalPoints;
      this.save.streaks.winStreak++;
    }

    this.persist();

    return { score, newUnlock: isNewCompletion };
  }

  isPackUnlocked(packIndex: number): boolean {
    if (packIndex === 0) return true;
    const prevPack = PACKS[packIndex - 1];
    if (!prevPack) return false;

    let completed = 0;
    for (let i = 0; i < prevPack.levels.length; i++) {
      if (this.save.completedLevels[`${prevPack.id}_${i}`]) completed++;
    }

    return completed >= prevPack.requiredToUnlockNext;
  }

  isLevelCompleted(packId: string, levelIndex: number): boolean {
    return !!this.save.completedLevels[`${packId}_${levelIndex}`];
  }

  isLevelPerfect(packId: string, levelIndex: number): boolean {
    return this.save.completedLevels[`${packId}_${levelIndex}`]?.perfect ?? false;
  }

  unlockCosmetic(cosmeticId: string): boolean {
    if (this.save.unlockedCosmetics.includes(cosmeticId)) return false;
    this.save.unlockedCosmetics.push(cosmeticId);
    this.persist();
    return true;
  }

  equipCosmetic(category: keyof SaveData['equippedCosmetics'], id: string): void {
    this.save.equippedCosmetics[category] = id;
    this.persist();
  }

  updateDailyStreak(): void {
    const today = new Date().toISOString().split('T')[0];
    const lastPlay = this.save.streaks.lastPlayDate;

    if (lastPlay === today) return; // Already played today

    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    if (lastPlay === yesterday) {
      this.save.streaks.dailyStreak++;
    } else if (lastPlay !== today) {
      this.save.streaks.dailyStreak = 1;
    }

    this.save.streaks.lastPlayDate = today;
    this.persist();
  }

  getDailyStreakBonus(): number {
    const streak = this.save.streaks.dailyStreak;
    if (streak >= 30) return 500;
    if (streak >= 7) return 100;
    if (streak >= 3) return 50;
    return 10;
  }

  getNextUnsolvedLevel(): { packIndex: number; levelIndex: number } | null {
    for (let p = 0; p < PACKS.length; p++) {
      if (!this.isPackUnlocked(p)) break;
      const pack = PACKS[p];
      for (let l = 0; l < pack.levels.length; l++) {
        if (!this.isLevelCompleted(pack.id, l)) {
          return { packIndex: p, levelIndex: l };
        }
      }
    }
    return null;
  }
}
```

**Step 2: Implement `src/game/daily.ts`**

```typescript
import { generatePuzzle } from '../engine/generator';
import { PuzzleDefinition } from '../engine/types';

/** Generate a deterministic daily puzzle from the date */
export function getDailyPuzzle(date: Date = new Date()): PuzzleDefinition {
  const dateStr = date.toISOString().split('T')[0];
  // Create a numeric seed from the date string
  let seed = 0;
  for (let i = 0; i < dateStr.length; i++) {
    seed = ((seed << 5) - seed + dateStr.charCodeAt(i)) | 0;
  }

  // Grid size rotates through the week (Mon=5 ... Sun=9, capped)
  const dayOfWeek = date.getDay(); // 0=Sun, 1=Mon...
  const gridSizes = [9, 5, 5, 6, 6, 7, 8]; // Sun through Sat
  const size = gridSizes[dayOfWeek];
  const pairs = Math.max(3, Math.floor(size * 0.6));

  return generatePuzzle(size, size, pairs, Math.abs(seed));
}

export function getDailyPuzzleId(date: Date = new Date()): string {
  return `daily_${date.toISOString().split('T')[0]}`;
}
```

**Step 3: Implement `src/game/progression.ts`**

```typescript
import { PACKS } from '../data/packs';
import { COSMETICS } from '../data/cosmetics';
import { SaveData } from './persistence';

export interface ProgressionInfo {
  totalLevels: number;
  completedLevels: number;
  totalPoints: number;
  nextUnlockPreview: { name: string; price: number; category: string } | null;
}

export function getProgressionInfo(save: SaveData): ProgressionInfo {
  let totalLevels = 0;
  let completedLevels = 0;

  for (const pack of PACKS) {
    totalLevels += pack.levels.length;
    for (let i = 0; i < pack.levels.length; i++) {
      if (save.completedLevels[`${pack.id}_${i}`]) completedLevels++;
    }
  }

  // Find cheapest cosmetic not yet unlocked
  const locked = COSMETICS
    .filter((c) => !save.unlockedCosmetics.includes(c.id) && c.price > 0)
    .sort((a, b) => a.price - b.price);

  const nextUnlockPreview = locked.length > 0
    ? { name: locked[0].name, price: locked[0].price, category: locked[0].category }
    : null;

  return {
    totalLevels,
    completedLevels,
    totalPoints: save.points,
    nextUnlockPreview,
  };
}
```

**Step 4: Commit**

```bash
git add src/game/
git commit -m "feat: add game state manager, daily puzzle, and progression tracking"
```

---

## Task 9: Pixi.js Grid Renderer

**Files:**
- Create: `src/rendering/game-scene.ts`
- Create: `src/rendering/dot-renderer.ts`
- Create: `src/rendering/line-renderer.ts`

**Step 1: Implement `src/rendering/dot-renderer.ts`**

```typescript
import { Graphics, Container } from 'pixi.js';
import { GAME_COLORS } from '../data/colors';

export function createDot(
  colorId: number,
  x: number,
  y: number,
  radius: number
): Container {
  const container = new Container();
  container.position.set(x, y);

  // Outer glow
  const glow = new Graphics()
    .circle(0, 0, radius * 1.3)
    .fill({ color: GAME_COLORS[colorId].hex, alpha: 0.2 });
  container.addChild(glow);

  // Main dot
  const dot = new Graphics()
    .circle(0, 0, radius)
    .fill(GAME_COLORS[colorId].hex);
  container.addChild(dot);

  // Inner highlight
  const highlight = new Graphics()
    .circle(-radius * 0.2, -radius * 0.2, radius * 0.35)
    .fill({ color: 0xffffff, alpha: 0.3 });
  container.addChild(highlight);

  return container;
}
```

**Step 2: Implement `src/rendering/line-renderer.ts`**

```typescript
import { Graphics } from 'pixi.js';
import { Position } from '../engine/types';
import { GAME_COLORS } from '../data/colors';

export function drawPath(
  graphics: Graphics,
  cells: Position[],
  colorId: number,
  cellSize: number,
  gridOffsetX: number,
  gridOffsetY: number
): void {
  if (cells.length < 2) return;

  const color = GAME_COLORS[colorId].hex;

  graphics
    .setStrokeStyle({
      width: cellSize * 0.4,
      color,
      alpha: 0.8,
      cap: 'round',
      join: 'round',
    });

  const startX = gridOffsetX + cells[0].col * cellSize + cellSize / 2;
  const startY = gridOffsetY + cells[0].row * cellSize + cellSize / 2;

  graphics.moveTo(startX, startY);

  for (let i = 1; i < cells.length; i++) {
    const x = gridOffsetX + cells[i].col * cellSize + cellSize / 2;
    const y = gridOffsetY + cells[i].row * cellSize + cellSize / 2;
    graphics.lineTo(x, y);
  }

  graphics.stroke();
}
```

**Step 3: Implement `src/rendering/game-scene.ts`**

This is the main gameplay renderer that ties together grid, dots, lines, and input handling.

```typescript
import { Application, Container, Graphics } from 'pixi.js';
import { GameState, Position, PuzzleDefinition } from '../engine/types';
import {
  createGameState,
  startPath,
  extendPath,
  clearPath,
  isLevelComplete,
} from '../engine/puzzle-state';
import { createDot } from './dot-renderer';
import { drawPath } from './line-renderer';
import { GAME_COLORS } from '../data/colors';

export class GameScene {
  private app: Application;
  private container: Container;
  private gridGraphics: Graphics;
  private pathGraphics: Graphics;
  private dotsContainer: Container;
  private state: GameState;
  private cellSize: number = 0;
  private gridOffsetX: number = 0;
  private gridOffsetY: number = 0;
  private activeColor: number | null = null;
  private onComplete: (() => void) | null = null;

  constructor(app: Application) {
    this.app = app;
    this.container = new Container();
    this.gridGraphics = new Graphics();
    this.pathGraphics = new Graphics();
    this.dotsContainer = new Container();

    this.container.addChild(this.gridGraphics);
    this.container.addChild(this.pathGraphics);
    this.container.addChild(this.dotsContainer);

    this.state = createGameState({
      rows: 5, cols: 5, dots: [], walls: [], requireFill: false,
    });

    this.setupInput();
  }

  getContainer(): Container {
    return this.container;
  }

  loadPuzzle(puzzle: PuzzleDefinition, onComplete: () => void): void {
    this.state = createGameState(puzzle);
    this.onComplete = onComplete;
    this.calculateLayout();
    this.render();
  }

  private calculateLayout(): void {
    const { rows, cols } = this.state.puzzle;
    const screenW = this.app.screen.width;
    const screenH = this.app.screen.height;

    // Leave padding for UI elements
    const padding = 40;
    const availW = screenW - padding * 2;
    const availH = screenH - padding * 2 - 120; // reserve space for top/bottom UI

    this.cellSize = Math.floor(Math.min(availW / cols, availH / rows));

    // Ensure minimum tap target of 44px
    this.cellSize = Math.max(this.cellSize, 44);

    const gridW = this.cellSize * cols;
    const gridH = this.cellSize * rows;

    this.gridOffsetX = Math.floor((screenW - gridW) / 2);
    this.gridOffsetY = Math.floor((screenH - gridH) / 2) + 30;
  }

  private render(): void {
    this.renderGrid();
    this.renderDots();
    this.renderPaths();
  }

  private renderGrid(): void {
    const { rows, cols } = this.state.puzzle;
    const g = this.gridGraphics;
    g.clear();

    // Cell backgrounds
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = this.gridOffsetX + c * this.cellSize;
        const y = this.gridOffsetY + r * this.cellSize;
        const cell = this.state.grid[r][c];

        if (cell.wall) {
          g.rect(x + 1, y + 1, this.cellSize - 2, this.cellSize - 2)
            .fill({ color: '#0a0a1a', alpha: 0.8 });
        } else {
          g.rect(x + 1, y + 1, this.cellSize - 2, this.cellSize - 2)
            .fill({ color: '#16213e', alpha: 0.6 });
        }
      }
    }

    // Grid lines
    g.setStrokeStyle({ width: 1, color: '#2a2a4e', alpha: 0.5 });
    for (let r = 0; r <= rows; r++) {
      const y = this.gridOffsetY + r * this.cellSize;
      g.moveTo(this.gridOffsetX, y);
      g.lineTo(this.gridOffsetX + cols * this.cellSize, y);
    }
    for (let c = 0; c <= cols; c++) {
      const x = this.gridOffsetX + c * this.cellSize;
      g.moveTo(x, this.gridOffsetY);
      g.lineTo(x, this.gridOffsetY + rows * this.cellSize);
    }
    g.stroke();
  }

  private renderDots(): void {
    this.dotsContainer.removeChildren();

    const dotRadius = this.cellSize * 0.3;

    for (const [colorId, pos1, pos2] of this.state.puzzle.dots) {
      const dot1 = createDot(
        colorId,
        this.gridOffsetX + pos1.col * this.cellSize + this.cellSize / 2,
        this.gridOffsetY + pos1.row * this.cellSize + this.cellSize / 2,
        dotRadius
      );
      const dot2 = createDot(
        colorId,
        this.gridOffsetX + pos2.col * this.cellSize + this.cellSize / 2,
        this.gridOffsetY + pos2.row * this.cellSize + this.cellSize / 2,
        dotRadius
      );

      this.dotsContainer.addChild(dot1);
      this.dotsContainer.addChild(dot2);
    }
  }

  private renderPaths(): void {
    this.pathGraphics.clear();

    for (const [colorId, cells] of this.state.paths) {
      drawPath(
        this.pathGraphics,
        cells,
        colorId,
        this.cellSize,
        this.gridOffsetX,
        this.gridOffsetY
      );
    }
  }

  private screenToGrid(screenX: number, screenY: number): Position | null {
    const col = Math.floor((screenX - this.gridOffsetX) / this.cellSize);
    const row = Math.floor((screenY - this.gridOffsetY) / this.cellSize);

    if (
      row < 0 || row >= this.state.puzzle.rows ||
      col < 0 || col >= this.state.puzzle.cols
    ) {
      return null;
    }

    return { row, col };
  }

  private setupInput(): void {
    // Make the whole stage interactive
    this.app.stage.eventMode = 'static';
    this.app.stage.hitArea = this.app.screen;

    this.app.stage.on('pointerdown', (e) => {
      const pos = this.screenToGrid(e.globalX, e.globalY);
      if (!pos) return;

      const cell = this.state.grid[pos.row][pos.col];

      if (cell.dot !== null) {
        // Starting from a dot
        this.activeColor = cell.dot;
        startPath(this.state, pos);
        this.renderPaths();
      } else if (cell.pathColor !== null) {
        // Starting from existing path - truncate from here
        this.activeColor = cell.pathColor;
        // Truncate path at this position and continue from here
        const path = this.state.paths.get(cell.pathColor);
        if (path) {
          const idx = path.findIndex((p) => p.row === pos.row && p.col === pos.col);
          if (idx >= 0) {
            // Remove cells after this position
            const removed = path.splice(idx + 1);
            for (const r of removed) {
              const c = this.state.grid[r.row][r.col];
              if (c.dot !== cell.pathColor) {
                c.pathColor = null;
              }
            }
          }
        }
        this.renderPaths();
      }
    });

    this.app.stage.on('pointermove', (e) => {
      if (this.activeColor === null) return;

      const pos = this.screenToGrid(e.globalX, e.globalY);
      if (!pos) return;

      const extended = extendPath(this.state, this.activeColor, pos);
      if (extended) {
        this.renderPaths();
      }
    });

    this.app.stage.on('pointerup', () => {
      this.activeColor = null;

      // Check if level is complete
      if (isLevelComplete(this.state)) {
        this.onComplete?.();
      }
    });

    this.app.stage.on('pointerupoutside', () => {
      this.activeColor = null;
    });
  }

  getState(): GameState {
    return this.state;
  }

  resize(): void {
    this.calculateLayout();
    this.render();
  }

  destroy(): void {
    this.container.destroy({ children: true });
  }
}
```

**Step 4: Commit**

```bash
git add src/rendering/
git commit -m "feat: add Pixi.js game scene with grid, dot, and line rendering plus touch input"
```

---

## Task 10: UI Screens (DOM Overlays)

**Files:**
- Create: `src/ui/screen-manager.ts`
- Create: `src/ui/screens/home.ts`
- Create: `src/ui/screens/pack-select.ts`
- Create: `src/ui/screens/level-select.ts`
- Create: `src/ui/screens/level-complete.ts`
- Create: `src/ui/screens/shop.ts`
- Modify: `src/styles.css`

**Step 1: Implement `src/ui/screen-manager.ts`**

```typescript
export type ScreenId = 'home' | 'pack-select' | 'level-select' | 'level-complete' | 'shop' | 'gameplay';

export class ScreenManager {
  private overlay: HTMLElement;
  private currentScreen: ScreenId = 'home';
  private screens: Map<ScreenId, HTMLElement> = new Map();

  constructor() {
    this.overlay = document.getElementById('ui-overlay')!;
  }

  show(screenId: ScreenId, content: HTMLElement): void {
    // Hide current screen
    const current = this.screens.get(this.currentScreen);
    if (current) {
      current.classList.add('screen-exit');
      setTimeout(() => current.remove(), 300);
    }

    // Show new screen
    content.classList.add('screen', 'screen-enter');
    content.dataset.screen = screenId;
    this.overlay.appendChild(content);
    this.screens.set(screenId, content);
    this.currentScreen = screenId;

    // Trigger enter animation
    requestAnimationFrame(() => {
      content.classList.remove('screen-enter');
      content.classList.add('screen-active');
    });
  }

  hideAll(): void {
    this.overlay.innerHTML = '';
    this.screens.clear();
  }

  getCurrent(): ScreenId {
    return this.currentScreen;
  }
}
```

**Step 2: Implement `src/ui/screens/home.ts`**

```typescript
import { GameManager } from '../../game/state';
import { getProgressionInfo } from '../../game/progression';

export interface HomeCallbacks {
  onContinue: () => void;
  onPackSelect: () => void;
  onEndless: () => void;
  onShop: () => void;
  onDaily: () => void;
}

export function createHomeScreen(
  gameManager: GameManager,
  callbacks: HomeCallbacks
): HTMLElement {
  const info = getProgressionInfo(gameManager.save);
  const el = document.createElement('div');
  el.className = 'home-screen';

  el.innerHTML = `
    <div class="home-content">
      <h1 class="game-title">Connect<br/>the Dots</h1>
      <div class="home-stats">
        <div class="stat">
          <span class="stat-value">${gameManager.save.streaks.dailyStreak}</span>
          <span class="stat-label">Day Streak</span>
        </div>
        <div class="stat">
          <span class="stat-value">${info.totalPoints}</span>
          <span class="stat-label">Points</span>
        </div>
        <div class="stat">
          <span class="stat-value">${info.completedLevels}/${info.totalLevels}</span>
          <span class="stat-label">Levels</span>
        </div>
      </div>
      <div class="home-buttons">
        <button class="btn btn-primary" data-action="continue">Continue</button>
        <button class="btn btn-secondary" data-action="daily">Daily Puzzle</button>
        <button class="btn btn-secondary" data-action="packs">Level Packs</button>
        <button class="btn btn-secondary" data-action="endless">Endless Mode</button>
        <button class="btn btn-tertiary" data-action="shop">Shop</button>
      </div>
      ${info.nextUnlockPreview ? `
        <div class="next-unlock-preview">
          Next unlock: ${info.nextUnlockPreview.name} (${info.nextUnlockPreview.price} pts)
        </div>
      ` : ''}
    </div>
  `;

  el.querySelector('[data-action="continue"]')?.addEventListener('click', callbacks.onContinue);
  el.querySelector('[data-action="packs"]')?.addEventListener('click', callbacks.onPackSelect);
  el.querySelector('[data-action="endless"]')?.addEventListener('click', callbacks.onEndless);
  el.querySelector('[data-action="shop"]')?.addEventListener('click', callbacks.onShop);
  el.querySelector('[data-action="daily"]')?.addEventListener('click', callbacks.onDaily);

  return el;
}
```

**Step 3: Implement `src/ui/screens/pack-select.ts`**

```typescript
import { PACKS } from '../../data/packs';
import { GameManager } from '../../game/state';

export interface PackSelectCallbacks {
  onSelectPack: (packIndex: number) => void;
  onBack: () => void;
}

export function createPackSelectScreen(
  gameManager: GameManager,
  callbacks: PackSelectCallbacks
): HTMLElement {
  const el = document.createElement('div');
  el.className = 'pack-select-screen';

  let packsHtml = '';
  PACKS.forEach((pack, index) => {
    const unlocked = gameManager.isPackUnlocked(index);
    let completed = 0;
    for (let i = 0; i < pack.levels.length; i++) {
      if (gameManager.isLevelCompleted(pack.id, i)) completed++;
    }
    const pct = Math.round((completed / pack.levels.length) * 100);

    packsHtml += `
      <button class="pack-card ${unlocked ? '' : 'locked'}" data-pack="${index}" ${unlocked ? '' : 'disabled'}>
        <div class="pack-name">${pack.name}</div>
        <div class="pack-desc">${pack.description}</div>
        <div class="pack-progress">
          <div class="progress-bar">
            <div class="progress-fill" style="width: ${pct}%"></div>
          </div>
          <span>${completed}/${pack.levels.length}</span>
        </div>
        ${!unlocked ? '<div class="pack-lock">Locked</div>' : ''}
      </button>
    `;
  });

  el.innerHTML = `
    <div class="screen-header">
      <button class="btn-back" data-action="back">Back</button>
      <h2>Level Packs</h2>
    </div>
    <div class="pack-list">
      ${packsHtml}
    </div>
  `;

  el.querySelector('[data-action="back"]')?.addEventListener('click', callbacks.onBack);
  el.querySelectorAll('.pack-card:not(.locked)').forEach((card) => {
    card.addEventListener('click', () => {
      const packIndex = parseInt((card as HTMLElement).dataset.pack!, 10);
      callbacks.onSelectPack(packIndex);
    });
  });

  return el;
}
```

**Step 4: Implement `src/ui/screens/level-select.ts`**

```typescript
import { PACKS } from '../../data/packs';
import { GameManager } from '../../game/state';

export interface LevelSelectCallbacks {
  onSelectLevel: (packIndex: number, levelIndex: number) => void;
  onBack: () => void;
}

export function createLevelSelectScreen(
  gameManager: GameManager,
  packIndex: number,
  callbacks: LevelSelectCallbacks
): HTMLElement {
  const pack = PACKS[packIndex];
  const el = document.createElement('div');
  el.className = 'level-select-screen';

  let levelsHtml = '';
  pack.levels.forEach((_, index) => {
    const completed = gameManager.isLevelCompleted(pack.id, index);
    const perfect = gameManager.isLevelPerfect(pack.id, index);

    levelsHtml += `
      <button class="level-btn ${completed ? 'completed' : ''} ${perfect ? 'perfect' : ''}"
              data-level="${index}">
        <span class="level-num">${index + 1}</span>
        ${completed ? '<span class="level-check">&#10003;</span>' : ''}
        ${perfect ? '<span class="level-star">&#9733;</span>' : ''}
      </button>
    `;
  });

  el.innerHTML = `
    <div class="screen-header">
      <button class="btn-back" data-action="back">Back</button>
      <h2>${pack.name}</h2>
    </div>
    <div class="level-grid">
      ${levelsHtml}
    </div>
  `;

  el.querySelector('[data-action="back"]')?.addEventListener('click', callbacks.onBack);
  el.querySelectorAll('.level-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const levelIndex = parseInt((btn as HTMLElement).dataset.level!, 10);
      callbacks.onSelectLevel(packIndex, levelIndex);
    });
  });

  return el;
}
```

**Step 5: Implement `src/ui/screens/level-complete.ts`**

```typescript
import { ScoreResult } from '../../game/scoring';

export interface LevelCompleteCallbacks {
  onNext: () => void;
  onRetry: () => void;
  onMenu: () => void;
}

export function createLevelCompleteScreen(
  score: ScoreResult,
  callbacks: LevelCompleteCallbacks
): HTMLElement {
  const el = document.createElement('div');
  el.className = 'level-complete-screen';

  const bonuses: string[] = [];
  if (score.perfectBonus) bonuses.push('Perfect Solve! x1.5');
  if (score.speedBonus) bonuses.push('Speed Bonus! x1.2');
  if (score.firstAttemptBonus) bonuses.push('First Try! x1.3');

  el.innerHTML = `
    <div class="complete-content">
      <h2 class="complete-title">Level Complete!</h2>
      <div class="complete-score">
        <div class="score-base">${score.basePoints} base</div>
        ${bonuses.map((b) => `<div class="score-bonus">${b}</div>`).join('')}
        <div class="score-total">${score.totalPoints} points</div>
      </div>
      <div class="complete-buttons">
        <button class="btn btn-primary" data-action="next">Next Level</button>
        <button class="btn btn-secondary" data-action="retry">Retry</button>
        <button class="btn btn-tertiary" data-action="menu">Menu</button>
      </div>
    </div>
  `;

  el.querySelector('[data-action="next"]')?.addEventListener('click', callbacks.onNext);
  el.querySelector('[data-action="retry"]')?.addEventListener('click', callbacks.onRetry);
  el.querySelector('[data-action="menu"]')?.addEventListener('click', callbacks.onMenu);

  return el;
}
```

**Step 6: Implement `src/ui/screens/shop.ts`**

```typescript
import { GameManager } from '../../game/state';
import { COSMETICS, CosmeticItem } from '../../data/cosmetics';

export interface ShopCallbacks {
  onBack: () => void;
}

export function createShopScreen(
  gameManager: GameManager,
  callbacks: ShopCallbacks
): HTMLElement {
  const el = document.createElement('div');
  el.className = 'shop-screen';

  const categories = ['dot', 'line', 'background', 'effect'] as const;
  let tabsHtml = '';
  let contentHtml = '';

  for (const cat of categories) {
    tabsHtml += `<button class="shop-tab" data-tab="${cat}">${cat}s</button>`;

    const items = COSMETICS.filter((c) => c.category === cat);
    contentHtml += `<div class="shop-items" data-category="${cat}" style="display:none">`;
    for (const item of items) {
      const owned = gameManager.save.unlockedCosmetics.includes(item.id);
      const equipped = Object.values(gameManager.save.equippedCosmetics).includes(
        item.id.replace(`_${cat}`, '')
      );

      contentHtml += `
        <button class="shop-item ${owned ? 'owned' : ''} ${equipped ? 'equipped' : ''}"
                data-id="${item.id}" data-price="${item.price}">
          <div class="item-name">${item.name}</div>
          <div class="item-preview">${item.preview}</div>
          <div class="item-action">
            ${equipped ? 'Equipped' : owned ? 'Equip' : `${item.price} pts`}
          </div>
        </button>
      `;
    }
    contentHtml += '</div>';
  }

  el.innerHTML = `
    <div class="screen-header">
      <button class="btn-back" data-action="back">Back</button>
      <h2>Shop</h2>
      <span class="shop-points">${gameManager.save.points} pts</span>
    </div>
    <div class="shop-tabs">${tabsHtml}</div>
    <div class="shop-content">${contentHtml}</div>
  `;

  // Tab switching
  el.querySelectorAll('.shop-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      el.querySelectorAll('.shop-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const cat = (tab as HTMLElement).dataset.tab!;
      el.querySelectorAll('.shop-items').forEach((items) => {
        (items as HTMLElement).style.display =
          (items as HTMLElement).dataset.category === cat ? 'flex' : 'none';
      });
    });
  });

  // Activate first tab
  (el.querySelector('.shop-tab') as HTMLElement)?.click();

  // Purchase/equip handling
  el.querySelectorAll('.shop-item').forEach((item) => {
    item.addEventListener('click', () => {
      const id = (item as HTMLElement).dataset.id!;
      const price = parseInt((item as HTMLElement).dataset.price!, 10);
      const cosmetic = COSMETICS.find((c) => c.id === id)!;
      const owned = gameManager.save.unlockedCosmetics.includes(id);

      if (owned) {
        // Equip it
        const catKey = cosmetic.category === 'dot' ? 'dotStyle'
          : cosmetic.category === 'line' ? 'lineStyle'
          : cosmetic.category === 'background' ? 'background'
          : 'completionEffect';
        gameManager.equipCosmetic(catKey, id.replace(`_${cosmetic.category}`, ''));
        // Refresh screen
        const newScreen = createShopScreen(gameManager, callbacks);
        el.replaceWith(newScreen);
      } else if (gameManager.save.points >= price) {
        gameManager.spendPoints(price);
        gameManager.unlockCosmetic(id);
        const newScreen = createShopScreen(gameManager, callbacks);
        el.replaceWith(newScreen);
      }
    });
  });

  el.querySelector('[data-action="back"]')?.addEventListener('click', callbacks.onBack);

  return el;
}
```

**Step 7: Add CSS styles to `src/styles.css`**

Append these styles to the existing styles.css:

```css
/* Screens */
.screen {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
}

.screen-enter {
  opacity: 0;
  transform: translateY(20px);
}

.screen-active {
  opacity: 1;
  transform: translateY(0);
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.screen-exit {
  opacity: 0;
  transform: translateY(-20px);
  transition: opacity 0.3s ease, transform 0.3s ease;
}

/* Screen Header */
.screen-header {
  display: flex;
  align-items: center;
  padding: 16px 20px;
  gap: 12px;
}

.screen-header h2 {
  flex: 1;
  font-size: 20px;
  font-weight: 600;
}

/* Buttons */
.btn {
  border: none;
  border-radius: 12px;
  padding: 14px 24px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  width: 100%;
  text-align: center;
  transition: transform 0.1s ease, opacity 0.1s ease;
}

.btn:active {
  transform: scale(0.97);
  opacity: 0.9;
}

.btn-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.1);
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.btn-tertiary {
  background: transparent;
  color: rgba(255, 255, 255, 0.7);
}

.btn-back {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.7);
  font-size: 16px;
  cursor: pointer;
  padding: 8px;
}

/* Home Screen */
.home-screen {
  display: flex;
  align-items: center;
  justify-content: center;
}

.home-content {
  width: 100%;
  max-width: 360px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24px;
}

.game-title {
  font-size: 48px;
  font-weight: 800;
  text-align: center;
  line-height: 1.1;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.home-stats {
  display: flex;
  gap: 24px;
  text-align: center;
}

.stat-value {
  display: block;
  font-size: 24px;
  font-weight: 700;
}

.stat-label {
  display: block;
  font-size: 12px;
  opacity: 0.6;
  text-transform: uppercase;
}

.home-buttons {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.next-unlock-preview {
  font-size: 13px;
  opacity: 0.5;
  text-align: center;
}

/* Pack Select */
.pack-list {
  padding: 0 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow-y: auto;
  flex: 1;
}

.pack-card {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 12px;
  padding: 16px;
  text-align: left;
  cursor: pointer;
  color: white;
  transition: transform 0.1s ease;
}

.pack-card:active {
  transform: scale(0.98);
}

.pack-card.locked {
  opacity: 0.4;
  cursor: default;
}

.pack-name {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 4px;
}

.pack-desc {
  font-size: 13px;
  opacity: 0.6;
  margin-bottom: 8px;
}

.pack-progress {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.progress-bar {
  flex: 1;
  height: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #667eea, #764ba2);
  border-radius: 2px;
  transition: width 0.3s ease;
}

.pack-lock {
  font-size: 12px;
  opacity: 0.5;
  margin-top: 4px;
}

/* Level Select */
.level-grid {
  padding: 20px;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 10px;
  overflow-y: auto;
  flex: 1;
}

.level-btn {
  aspect-ratio: 1;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.06);
  color: white;
  font-size: 18px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
  transition: transform 0.1s ease;
}

.level-btn:active {
  transform: scale(0.93);
}

.level-btn.completed {
  border-color: rgba(102, 126, 234, 0.5);
  background: rgba(102, 126, 234, 0.15);
}

.level-btn.perfect {
  border-color: rgba(255, 204, 0, 0.5);
}

.level-check {
  font-size: 10px;
  color: #667eea;
}

.level-star {
  font-size: 10px;
  color: #ffcc00;
}

/* Level Complete */
.level-complete-screen {
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.7);
}

.complete-content {
  width: 90%;
  max-width: 320px;
  background: #1e1e3a;
  border-radius: 20px;
  padding: 32px 24px;
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.complete-title {
  font-size: 28px;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea 0%, #f093fb 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.score-base {
  font-size: 14px;
  opacity: 0.6;
}

.score-bonus {
  font-size: 14px;
  color: #ffcc00;
}

.score-total {
  font-size: 32px;
  font-weight: 700;
  margin-top: 8px;
}

.complete-buttons {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* Shop */
.shop-screen {
  display: flex;
  flex-direction: column;
}

.shop-points {
  font-size: 14px;
  font-weight: 600;
  color: #ffcc00;
}

.shop-tabs {
  display: flex;
  padding: 0 20px;
  gap: 8px;
}

.shop-tab {
  flex: 1;
  padding: 10px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.5);
  font-size: 13px;
  cursor: pointer;
  text-transform: capitalize;
}

.shop-tab.active {
  background: rgba(102, 126, 234, 0.2);
  border-color: rgba(102, 126, 234, 0.4);
  color: white;
}

.shop-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px 20px;
}

.shop-items {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.shop-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: white;
  cursor: pointer;
  text-align: left;
}

.shop-item.equipped {
  border-color: rgba(102, 126, 234, 0.5);
  background: rgba(102, 126, 234, 0.1);
}

.item-name {
  font-weight: 600;
  font-size: 15px;
}

.item-preview {
  font-size: 12px;
  opacity: 0.5;
  flex: 1;
}

.item-action {
  font-size: 13px;
  font-weight: 600;
  color: #ffcc00;
  white-space: nowrap;
}

.shop-item.owned .item-action {
  color: #667eea;
}

.shop-item.equipped .item-action {
  color: #44CC44;
}
```

**Step 8: Commit**

```bash
git add src/ui/ src/styles.css
git commit -m "feat: add DOM overlay UI screens - home, pack select, level select, complete, shop"
```

---

## Task 11: Wire Everything Together in main.ts

**Files:**
- Modify: `src/main.ts`

**Step 1: Implement the full `src/main.ts`**

```typescript
import { Application } from 'pixi.js';
import { GameManager } from './game/state';
import { GameScene } from './rendering/game-scene';
import { ScreenManager } from './ui/screen-manager';
import { createHomeScreen } from './ui/screens/home';
import { createPackSelectScreen } from './ui/screens/pack-select';
import { createLevelSelectScreen } from './ui/screens/level-select';
import { createLevelCompleteScreen } from './ui/screens/level-complete';
import { createShopScreen } from './ui/screens/shop';
import { PACKS } from './data/packs';
import { getDailyPuzzle, getDailyPuzzleId } from './game/daily';
import './styles.css';

async function init() {
  const app = new Application();
  await app.init({
    background: '#1a1a2e',
    resizeTo: window,
    antialias: true,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
  });

  const container = document.getElementById('game-canvas');
  if (container) {
    container.appendChild(app.canvas);
  }

  const gameManager = new GameManager();
  const screenManager = new ScreenManager();
  const gameScene = new GameScene(app);

  // Update daily streak on launch
  gameManager.updateDailyStreak();

  let currentPackIndex = 0;

  function showHome() {
    app.stage.removeChildren();
    screenManager.show('home', createHomeScreen(gameManager, {
      onContinue: () => {
        const next = gameManager.getNextUnsolvedLevel();
        if (next) {
          currentPackIndex = next.packIndex;
          startLevel(next.packIndex, next.levelIndex);
        }
      },
      onPackSelect: showPackSelect,
      onEndless: () => {
        // TODO: Implement endless mode
      },
      onShop: showShop,
      onDaily: () => {
        const puzzle = getDailyPuzzle();
        const dailyId = getDailyPuzzleId();
        if (gameManager.save.completedLevels[dailyId]) {
          // Already completed today's puzzle
          return;
        }
        startDailyLevel(puzzle, dailyId);
      },
    }));
  }

  function showPackSelect() {
    screenManager.show('pack-select', createPackSelectScreen(gameManager, {
      onSelectPack: (packIndex) => {
        currentPackIndex = packIndex;
        showLevelSelect(packIndex);
      },
      onBack: showHome,
    }));
  }

  function showLevelSelect(packIndex: number) {
    screenManager.show('level-select', createLevelSelectScreen(gameManager, packIndex, {
      onSelectLevel: (pi, li) => startLevel(pi, li),
      onBack: showPackSelect,
    }));
  }

  function showShop() {
    screenManager.show('shop', createShopScreen(gameManager, {
      onBack: showHome,
    }));
  }

  function startLevel(packIndex: number, levelIndex: number) {
    const pack = PACKS[packIndex];
    const puzzle = pack.levels[levelIndex];

    screenManager.hideAll();
    app.stage.addChild(gameScene.getContainer());

    const startTime = Date.now();
    const isFirstAttempt = !gameManager.isLevelCompleted(pack.id, levelIndex);

    gameScene.loadPuzzle(puzzle, () => {
      const elapsed = Date.now() - startTime;
      const state = gameScene.getState();
      const parTime = puzzle.rows * puzzle.cols * 1000; // rough par: 1 sec per cell

      const result = gameManager.completeLevel(pack.id, levelIndex, {
        rows: puzzle.rows,
        cols: puzzle.cols,
        numPairs: puzzle.dots.length,
        isPerfect: !state.hasUndone,
        timeMs: elapsed,
        parTimeMs: parTime,
        isFirstAttempt,
      });

      // Show completion screen
      app.stage.removeChildren();
      screenManager.show('level-complete', createLevelCompleteScreen(result.score, {
        onNext: () => {
          const nextLevel = levelIndex + 1;
          if (nextLevel < pack.levels.length) {
            startLevel(packIndex, nextLevel);
          } else {
            showPackSelect();
          }
        },
        onRetry: () => startLevel(packIndex, levelIndex),
        onMenu: showHome,
      }));
    });
  }

  function startDailyLevel(puzzle: ReturnType<typeof getDailyPuzzle>, dailyId: string) {
    screenManager.hideAll();
    app.stage.addChild(gameScene.getContainer());

    const startTime = Date.now();

    gameScene.loadPuzzle(puzzle, () => {
      const elapsed = Date.now() - startTime;
      const state = gameScene.getState();
      const parTime = puzzle.rows * puzzle.cols * 1000;

      const scoreInput = {
        rows: puzzle.rows,
        cols: puzzle.cols,
        numPairs: puzzle.dots.length,
        isPerfect: !state.hasUndone,
        timeMs: elapsed,
        parTimeMs: parTime,
        isFirstAttempt: true,
      };

      const { calculateScore } = require('./game/scoring');
      const score = calculateScore(scoreInput);
      gameManager.save.completedLevels[dailyId] = {
        perfect: score.perfectBonus,
        bestTimeMs: elapsed,
      };
      gameManager.addPoints(score.totalPoints + gameManager.getDailyStreakBonus());

      app.stage.removeChildren();
      screenManager.show('level-complete', createLevelCompleteScreen(score, {
        onNext: showHome,
        onRetry: showHome,
        onMenu: showHome,
      }));
    });
  }

  // Handle resize
  window.addEventListener('resize', () => {
    gameScene.resize();
  });

  // Start at home screen
  showHome();
}

init();
```

**Note:** The `require` call in `startDailyLevel` should be replaced with a top-level import. Add this import at the top of the file:

```typescript
import { calculateScore } from './game/scoring';
```

And replace the require line with just using `calculateScore` directly.

**Step 2: Run dev server and verify**

```bash
npx vite dev
```

Open browser, verify home screen renders, can navigate to pack select, level select, and play a level.

**Step 3: Commit**

```bash
git add src/main.ts
git commit -m "feat: wire up game loop connecting all screens, gameplay, and state management"
```

---

## Task 12: Animations & Juice (GSAP)

**Files:**
- Create: `src/rendering/animations.ts`
- Modify: `src/rendering/game-scene.ts` - add animations on completion
- Modify: `src/rendering/dot-renderer.ts` - add pulse animation

**Step 1: Implement `src/rendering/animations.ts`**

```typescript
import gsap from 'gsap';
import { Container, Graphics } from 'pixi.js';

export function pulseAnimation(target: Container): gsap.core.Tween {
  return gsap.to(target.scale, {
    x: 1.2,
    y: 1.2,
    duration: 0.3,
    yoyo: true,
    repeat: 1,
    ease: 'power2.out',
  });
}

export function connectionMadeAnimation(
  dot1: Container,
  dot2: Container
): void {
  gsap.to(dot1.scale, {
    x: 1.3, y: 1.3,
    duration: 0.2,
    yoyo: true,
    repeat: 1,
    ease: 'back.out(2)',
  });
  gsap.to(dot2.scale, {
    x: 1.3, y: 1.3,
    duration: 0.2,
    yoyo: true,
    repeat: 1,
    ease: 'back.out(2)',
  });
}

export function levelCompleteAnimation(
  container: Container,
  screenWidth: number,
  screenHeight: number
): Promise<void> {
  return new Promise((resolve) => {
    // Flash effect
    const flash = new Graphics()
      .rect(0, 0, screenWidth, screenHeight)
      .fill({ color: 0xffffff, alpha: 0 });
    container.addChild(flash);

    gsap.to(flash, {
      alpha: 0.3,
      duration: 0.15,
      yoyo: true,
      repeat: 1,
      onComplete: () => {
        flash.destroy();
      },
    });

    // Scale bounce on all children
    gsap.to(container.scale, {
      x: 1.02,
      y: 1.02,
      duration: 0.2,
      yoyo: true,
      repeat: 1,
      ease: 'power2.out',
      onComplete: resolve,
    });
  });
}

export function confettiEffect(
  container: Container,
  screenWidth: number,
  screenHeight: number
): void {
  const colors = [0xFF4444, 0x4488FF, 0x44CC44, 0xFFCC00, 0xAA44FF, 0xFF8800];

  for (let i = 0; i < 40; i++) {
    const piece = new Graphics()
      .rect(0, 0, 8, 8)
      .fill(colors[Math.floor(Math.random() * colors.length)]);

    piece.position.set(
      screenWidth / 2 + (Math.random() - 0.5) * 100,
      screenHeight / 2
    );
    piece.rotation = Math.random() * Math.PI * 2;
    container.addChild(piece);

    gsap.to(piece, {
      x: piece.x + (Math.random() - 0.5) * screenWidth * 0.8,
      y: piece.y + (Math.random() - 0.5) * screenHeight * 0.6 - 100,
      rotation: piece.rotation + (Math.random() - 0.5) * 10,
      alpha: 0,
      duration: 1 + Math.random() * 0.5,
      ease: 'power2.out',
      onComplete: () => piece.destroy(),
    });

    gsap.to(piece, {
      y: screenHeight + 50,
      duration: 1.5 + Math.random(),
      delay: 0.3,
      ease: 'power1.in',
    });
  }
}
```

**Step 2: Commit**

```bash
git add src/rendering/animations.ts
git commit -m "feat: add GSAP animations - pulse, connection, level complete, confetti"
```

---

## Task 13: Endless Mode

**Files:**
- Create: `src/ui/screens/endless.ts`
- Modify: `src/main.ts` - wire up endless mode

**Step 1: Implement `src/ui/screens/endless.ts`**

```typescript
import { GameManager } from '../../game/state';

export interface EndlessCallbacks {
  onSelectSize: (rows: number, cols: number) => void;
  onBack: () => void;
}

export function createEndlessScreen(
  gameManager: GameManager,
  callbacks: EndlessCallbacks
): HTMLElement {
  const el = document.createElement('div');
  el.className = 'endless-screen';

  const sizes = [
    { rows: 5, cols: 5, label: '5x5', desc: 'Easy' },
    { rows: 6, cols: 6, label: '6x6', desc: 'Medium' },
    { rows: 7, cols: 7, label: '7x7', desc: 'Hard' },
    { rows: 8, cols: 8, label: '8x8', desc: 'Expert' },
    { rows: 9, cols: 9, label: '9x9', desc: 'Master' },
  ];

  let sizesHtml = '';
  for (const size of sizes) {
    const best = gameManager.save.endlessBestStreak[size.label] ?? 0;
    sizesHtml += `
      <button class="size-card" data-rows="${size.rows}" data-cols="${size.cols}">
        <div class="size-label">${size.label}</div>
        <div class="size-desc">${size.desc}</div>
        <div class="size-best">Best streak: ${best}</div>
      </button>
    `;
  }

  el.innerHTML = `
    <div class="screen-header">
      <button class="btn-back" data-action="back">Back</button>
      <h2>Endless Mode</h2>
    </div>
    <div class="size-list">${sizesHtml}</div>
  `;

  el.querySelector('[data-action="back"]')?.addEventListener('click', callbacks.onBack);
  el.querySelectorAll('.size-card').forEach((card) => {
    card.addEventListener('click', () => {
      const rows = parseInt((card as HTMLElement).dataset.rows!, 10);
      const cols = parseInt((card as HTMLElement).dataset.cols!, 10);
      callbacks.onSelectSize(rows, cols);
    });
  });

  return el;
}
```

**Step 2: Add endless styles to `src/styles.css`**

Append:

```css
/* Endless Mode */
.size-list {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.size-card {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 12px;
  padding: 20px;
  text-align: left;
  cursor: pointer;
  color: white;
  transition: transform 0.1s ease;
}

.size-card:active {
  transform: scale(0.98);
}

.size-label {
  font-size: 24px;
  font-weight: 700;
}

.size-desc {
  font-size: 14px;
  opacity: 0.6;
  margin-top: 4px;
}

.size-best {
  font-size: 13px;
  opacity: 0.4;
  margin-top: 8px;
}
```

**Step 3: Wire up endless mode in `src/main.ts`**

Add import for `createEndlessScreen` and `generatePuzzle`, then replace the `onEndless: () => {}` with actual implementation that shows the endless screen, generates puzzles on the fly, and tracks streaks.

**Step 4: Commit**

```bash
git add src/ui/screens/endless.ts src/styles.css src/main.ts
git commit -m "feat: add endless mode with grid size selection and streak tracking"
```

---

## Task 14: Polish & Final Integration

**Files:**
- Modify: `src/main.ts` - fix require to import, add endless wiring
- Modify: `src/rendering/game-scene.ts` - integrate animations on level complete
- Verify all screens work end-to-end

**Step 1: Fix the `require` in main.ts**

Replace the `require('./game/scoring')` call with the already-imported `calculateScore`.

**Step 2: Add level complete animation to game scene**

In `game-scene.ts`, import `levelCompleteAnimation` and `confettiEffect` from `./animations`, and call them before invoking `onComplete`:

```typescript
// In the pointerup handler, before calling onComplete:
await levelCompleteAnimation(this.container, this.app.screen.width, this.app.screen.height);
confettiEffect(this.app.stage, this.app.screen.width, this.app.screen.height);
// Small delay then call onComplete
setTimeout(() => this.onComplete?.(), 800);
```

**Step 3: Full manual test**

```bash
npx vite dev
```

Test on mobile (use network URL from Vite output):
- Home screen renders with title, stats, buttons
- Pack select shows Pack 1 unlocked
- Level select shows 5 levels
- Gameplay: can draw lines from dots, paths follow finger
- Level complete: score shows, animations play
- Shop: can browse cosmetics
- Daily puzzle works
- Endless mode works

**Step 4: Build for production**

```bash
npx vite build
npx vite preview
```

Verify production build works.

**Step 5: Commit**

```bash
git add -A
git commit -m "feat: polish integration - animations, endless mode wiring, production build"
```

---

## Task Summary

| Task | Description | Dependencies |
|------|------------|-------------|
| 1 | Project scaffolding (Vite + Pixi.js + GSAP) | None |
| 2 | Grid & cell engine (pure logic + tests) | 1 |
| 3 | Puzzle state & path management (+ tests) | 2 |
| 4 | Puzzle generator (+ tests) | 2 |
| 5 | Scoring system (+ tests) | 1 |
| 6 | Persistence / localStorage (+ tests) | 1 |
| 7 | Level data & pack definitions | 2 |
| 8 | Game state manager | 5, 6, 7 |
| 9 | Pixi.js grid renderer | 2, 3, 7 |
| 10 | UI screens (DOM overlays + CSS) | 8 |
| 11 | Wire everything together in main.ts | 8, 9, 10 |
| 12 | Animations & juice (GSAP) | 9 |
| 13 | Endless mode | 4, 10 |
| 14 | Polish & final integration | 11, 12, 13 |
