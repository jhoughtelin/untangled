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
  requiredToUnlockNext: number;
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
