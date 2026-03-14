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

    if (lastPlay === today) return;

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
