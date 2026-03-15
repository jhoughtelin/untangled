import { PuzzleDefinition } from '../engine/types';
import { generatePuzzle } from '../engine/generator';
import { isSolvable } from '../engine/solver';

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
  requiredToUnlockNext: number;
}

/** Generate a verified-solvable puzzle with a specific seed */
function generateVerifiedPuzzle(
  rows: number,
  cols: number,
  pairs: number,
  baseSeed: number,
  options?: { wallCount?: number; requireFill?: boolean }
): PuzzleDefinition {
  for (let offset = 0; offset < 1000; offset++) {
    try {
      const puzzle = generatePuzzle(rows, cols, pairs, baseSeed + offset, options);
      if (isSolvable(puzzle)) return puzzle;
    } catch {
      continue;
    }
  }
  throw new Error(`Could not generate solvable puzzle with seed ${baseSeed}`);
}

export const PACKS: PackDefinition[] = [
  {
    id: 'pack1', name: 'First Steps', description: 'Learn the basics',
    theme: { background: '#1a1a2e', gridLine: '#2a2a4e', cellBg: '#16213e' },
    requiredToUnlockNext: 15,
    levels: [
      ...Array.from({ length: 3 }, (_, i) =>
        generateVerifiedPuzzle(5, 5, 2 + Math.floor(i / 2), 10000 + i * 100)
      ),
      ...Array.from({ length: 22 }, (_, i) =>
        generateVerifiedPuzzle(5, 5, 3 + Math.floor(i / 11), 10300 + i * 100)
      ),
    ],
  },
  {
    id: 'pack2', name: 'Fill It Up', description: 'Every cell counts',
    theme: { background: '#1a2e1a', gridLine: '#2a4e2a', cellBg: '#163e16' },
    requiredToUnlockNext: 15,
    levels: Array.from({ length: 25 }, (_, i) =>
      generateVerifiedPuzzle(5, 5, 4 + Math.floor(i / 13), 20000 + i * 100, { requireFill: true })
    ),
  },
  {
    id: 'pack3', name: 'Tight Spaces', description: 'Bigger grids, tighter fits',
    theme: { background: '#2e1a2e', gridLine: '#4e2a4e', cellBg: '#3e163e' },
    requiredToUnlockNext: 15,
    levels: Array.from({ length: 25 }, (_, i) =>
      generateVerifiedPuzzle(6, 6, 4 + Math.floor(i / 9), 30000 + i * 100, { requireFill: true })
    ),
  },
  {
    id: 'pack4', name: 'Walls Up', description: 'Navigate the barriers',
    theme: { background: '#2e2e1a', gridLine: '#4e4e2a', cellBg: '#3e3e16' },
    requiredToUnlockNext: 15,
    levels: Array.from({ length: 25 }, (_, i) => {
      const gridSize = i < 15 ? 6 : 7;
      return generateVerifiedPuzzle(gridSize, gridSize, 4 + Math.floor(i / 7), 40000 + i * 100, {
        wallCount: 2 + Math.floor(i / 5),
      });
    }),
  },
  {
    id: 'pack5', name: 'Tangled', description: 'Walls and fills collide',
    theme: { background: '#1a1a2e', gridLine: '#3a2a5e', cellBg: '#201840' },
    requiredToUnlockNext: 15,
    levels: Array.from({ length: 25 }, (_, i) => {
      const gridSize = i < 12 ? 7 : 8;
      return generateVerifiedPuzzle(gridSize, gridSize, 5 + Math.floor(i / 6), 50000 + i * 100, {
        wallCount: 2 + Math.floor(i / 4),
        requireFill: true,
      });
    }),
  },
  {
    id: 'pack6', name: 'Master', description: 'The ultimate challenge',
    theme: { background: '#0a0a1a', gridLine: '#2a1a3e', cellBg: '#12082e' },
    requiredToUnlockNext: 15,
    levels: Array.from({ length: 25 }, (_, i) => {
      const gridSize = i < 12 ? 8 : 9;
      return generateVerifiedPuzzle(gridSize, gridSize, 6 + Math.floor(i / 5), 60000 + i * 100, {
        wallCount: 3 + Math.floor(i / 5),
        requireFill: true,
      });
    }),
  },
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
