const SAVE_KEY = 'untangled_save';
const OLD_SAVE_KEY = 'ctd_save';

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
  lastPlayDate: string;
  winStreak: number;
}

export interface SaveData {
  points: number;
  completedLevels: Record<string, LevelCompletion>;
  unlockedCosmetics: string[];
  equippedCosmetics: EquippedCosmetics;
  streaks: StreakData;
  endlessBestStreak: Record<string, number>;
  currentPack: number;
  tutorialComplete: boolean;
  settings: {
    soundEnabled: boolean;
    hapticsEnabled: boolean;
  };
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
    tutorialComplete: false,
    settings: {
      soundEnabled: true,
      hapticsEnabled: true,
    },
  };
}

export function loadSave(storage: Storage = localStorage): SaveData {
  try {
    let raw = storage.getItem(SAVE_KEY);
    if (!raw) {
      raw = storage.getItem(OLD_SAVE_KEY);
      if (raw) {
        storage.setItem(SAVE_KEY, raw);
        storage.removeItem(OLD_SAVE_KEY);
      }
    }
    if (!raw) return getDefaultSave();
    const parsed = JSON.parse(raw);
    return { ...getDefaultSave(), ...parsed };
  } catch {
    return getDefaultSave();
  }
}

export function writeSave(data: SaveData, storage: Storage = localStorage): void {
  storage.setItem(SAVE_KEY, JSON.stringify(data));
}
