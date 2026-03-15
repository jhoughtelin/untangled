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
  baseSeed: number
): PuzzleDefinition {
  // Try seeds starting from baseSeed until we find a solvable puzzle
  for (let offset = 0; offset < 1000; offset++) {
    const puzzle = generatePuzzle(rows, cols, pairs, baseSeed + offset);
    if (isSolvable(puzzle)) {
      return puzzle;
    }
  }
  throw new Error(`Could not generate solvable puzzle with seed ${baseSeed}`);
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
      generateVerifiedPuzzle(5, 5, 3, 1001),
      generateVerifiedPuzzle(5, 5, 3, 2002),
      generateVerifiedPuzzle(5, 5, 3, 3003),
      generateVerifiedPuzzle(5, 5, 4, 4004),
      generateVerifiedPuzzle(5, 5, 4, 5005),
    ],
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
