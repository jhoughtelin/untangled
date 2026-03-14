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
