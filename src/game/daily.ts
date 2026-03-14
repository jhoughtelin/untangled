import { generatePuzzle } from '../engine/generator';
import { PuzzleDefinition } from '../engine/types';

export function getDailyPuzzle(date: Date = new Date()): PuzzleDefinition {
  const dateStr = date.toISOString().split('T')[0];
  let seed = 0;
  for (let i = 0; i < dateStr.length; i++) {
    seed = ((seed << 5) - seed + dateStr.charCodeAt(i)) | 0;
  }

  const dayOfWeek = date.getDay();
  const gridSizes = [9, 5, 5, 6, 6, 7, 8];
  const size = gridSizes[dayOfWeek];
  const pairs = Math.max(3, Math.floor(size * 0.6));

  return generatePuzzle(size, size, pairs, Math.abs(seed));
}

export function getDailyPuzzleId(date: Date = new Date()): string {
  return `daily_${date.toISOString().split('T')[0]}`;
}
