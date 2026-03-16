import { generatePuzzle } from '../src/engine/generator';
import { isSolvable } from '../src/engine/solver';
import { PuzzleDefinition } from '../src/engine/types';
import * as fs from 'fs';
import * as path from 'path';

interface GenerateOptions {
  wallCount?: number;
  requireFill?: boolean;
}

function generateVerifiedPuzzle(
  rows: number,
  cols: number,
  pairs: number,
  baseSeed: number,
  options?: GenerateOptions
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

interface PackLevelConfig {
  id: string;
  name: string;
  description: string;
  theme: { background: string; gridLine: string; cellBg: string };
  requiredToUnlockNext: number;
  levelConfigs: Array<{
    rows: number;
    cols: number;
    pairs: number;
    seed: number;
    options?: GenerateOptions;
  }>;
}

const packConfigs: PackLevelConfig[] = [
  {
    id: 'pack1', name: 'First Steps', description: 'Learn the basics',
    theme: { background: '#1a1a2e', gridLine: '#2a2a4e', cellBg: '#16213e' },
    requiredToUnlockNext: 15,
    levelConfigs: [
      ...Array.from({ length: 3 }, (_, i) => ({
        rows: 5, cols: 5, pairs: 2 + Math.floor(i / 2), seed: 10000 + i * 100,
      })),
      ...Array.from({ length: 22 }, (_, i) => ({
        rows: 5, cols: 5, pairs: 3 + Math.floor(i / 11), seed: 10300 + i * 100,
      })),
    ],
  },
  {
    id: 'pack2', name: 'Fill It Up', description: 'Every cell counts',
    theme: { background: '#1a2e1a', gridLine: '#2a4e2a', cellBg: '#163e16' },
    requiredToUnlockNext: 15,
    levelConfigs: Array.from({ length: 25 }, (_, i) => ({
      rows: 5, cols: 5, pairs: 4 + Math.floor(i / 13), seed: 20000 + i * 100,
      options: { requireFill: true } as GenerateOptions,
    })),
  },
  {
    id: 'pack3', name: 'Tight Spaces', description: 'Bigger grids, tighter fits',
    theme: { background: '#2e1a2e', gridLine: '#4e2a4e', cellBg: '#3e163e' },
    requiredToUnlockNext: 15,
    levelConfigs: Array.from({ length: 25 }, (_, i) => ({
      rows: 6, cols: 6, pairs: 4 + Math.floor(i / 9), seed: 30000 + i * 100,
      options: { requireFill: true } as GenerateOptions,
    })),
  },
  {
    id: 'pack4', name: 'Walls Up', description: 'Navigate the barriers',
    theme: { background: '#2e2e1a', gridLine: '#4e4e2a', cellBg: '#3e3e16' },
    requiredToUnlockNext: 15,
    levelConfigs: Array.from({ length: 25 }, (_, i) => {
      const gridSize = i < 15 ? 6 : 7;
      return {
        rows: gridSize, cols: gridSize, pairs: 4 + Math.floor(i / 7), seed: 40000 + i * 100,
        options: { wallCount: 2 + Math.floor(i / 5) } as GenerateOptions,
      };
    }),
  },
  {
    id: 'pack5', name: 'Tangled', description: 'Walls and fills collide',
    theme: { background: '#1a1a2e', gridLine: '#3a2a5e', cellBg: '#201840' },
    requiredToUnlockNext: 15,
    levelConfigs: Array.from({ length: 25 }, (_, i) => {
      const gridSize = i < 15 ? 6 : 7;
      return {
        rows: gridSize, cols: gridSize, pairs: 4 + Math.floor(i / 7), seed: 50000 + i * 100,
        options: { wallCount: 2 + Math.floor(i / 6) } as GenerateOptions,
      };
    }),
  },
  {
    id: 'pack6', name: 'Master', description: 'The ultimate challenge',
    theme: { background: '#0a0a1a', gridLine: '#2a1a3e', cellBg: '#12082e' },
    requiredToUnlockNext: 15,
    levelConfigs: Array.from({ length: 25 }, (_, i) => {
      const gridSize = i < 15 ? 7 : 8;
      return {
        rows: gridSize, cols: gridSize, pairs: 5 + Math.floor(i / 7), seed: 60000 + i * 100,
        options: { wallCount: 2 + Math.floor(i / 6) } as GenerateOptions,
      };
    }),
  },
];

console.log('Generating 150 levels...');

const result = packConfigs.map((pack) => {
  console.log(`  Pack: ${pack.name}`);
  const levels = pack.levelConfigs.map((config, i) => {
    process.stdout.write(`    Level ${i + 1}/${pack.levelConfigs.length}...`);
    const puzzle = generateVerifiedPuzzle(config.rows, config.cols, config.pairs, config.seed, config.options);
    console.log(' OK');
    return puzzle;
  });

  return {
    id: pack.id,
    name: pack.name,
    description: pack.description,
    theme: pack.theme,
    requiredToUnlockNext: pack.requiredToUnlockNext,
    levels,
  };
});

const outputPath = path.join(__dirname, '..', 'src', 'data', 'generated-levels.json');
fs.writeFileSync(outputPath, JSON.stringify(result, null, 2));
console.log(`\nWrote ${outputPath}`);
