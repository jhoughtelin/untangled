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

describe('generatePuzzle with options', () => {
  it('generates puzzle with walls', () => {
    const puzzle = generatePuzzle(6, 6, 3, 9999, { wallCount: 3 });
    expect(puzzle.walls.length).toBe(3);
    for (const wall of puzzle.walls) {
      for (const [, p1, p2] of puzzle.dots) {
        expect(wall.row !== p1.row || wall.col !== p1.col).toBe(true);
        expect(wall.row !== p2.row || wall.col !== p2.col).toBe(true);
      }
    }
  });

  it('generates puzzle with fill requirement', () => {
    const puzzle = generatePuzzle(5, 5, 3, 8888, { requireFill: true });
    expect(puzzle.requireFill).toBe(true);
  });
});
