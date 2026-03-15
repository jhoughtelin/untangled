import { describe, it, expect, beforeEach } from 'vitest';
import { SaveData, loadSave, writeSave, getDefaultSave } from '../persistence';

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
    mockStorage.setItem('untangled_save', 'not-json');
    const save = loadSave(mockStorage as Storage);
    expect(save.points).toBe(0);
  });

  it('includes new settings fields with defaults', () => {
    const save = loadSave(mockStorage as Storage);
    expect(save.tutorialComplete).toBe(false);
    expect(save.settings.soundEnabled).toBe(true);
    expect(save.settings.hapticsEnabled).toBe(true);
  });

  it('migrates from old save key', () => {
    const oldSave = { ...getDefaultSave(), points: 999 };
    mockStorage.setItem('ctd_save', JSON.stringify(oldSave));
    const save = loadSave(mockStorage as Storage);
    expect(save.points).toBe(999);
    expect(mockStorage.getItem('ctd_save')).toBeNull();
    expect(mockStorage.getItem('untangled_save')).not.toBeNull();
  });
});
