import { PuzzleDefinition } from '../engine/types';
import generatedPacks from './generated-levels.json';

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

export const PACKS: PackDefinition[] = generatedPacks as PackDefinition[];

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
