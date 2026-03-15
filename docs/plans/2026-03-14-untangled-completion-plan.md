# Untangled Completion - Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Complete the Untangled puzzle game with 150 levels, working cosmetics, sound, tutorial, hints, settings, haptics, and PWA support.

**Architecture:** Five parallel workstreams: Content (levels/generator), Cosmetics (rendering), Audio (sound system), UX (tutorial/hints/timer/settings), Polish (rename/PWA/CSS). Each workstream touches independent files with minimal overlap. Final integration task wires everything together in main.ts.

**Tech Stack:** TypeScript, Pixi.js v8, GSAP, Vite, Vitest, Web Audio API, Vibration API

---

## Task 1: Enhance Generator for Walls and Fill

**Files:**
- Modify: `src/engine/generator.ts`
- Test: `src/engine/__tests__/generator.test.ts`

**Step 1: Add tests for wall generation and fill requirement**

Add to `src/engine/__tests__/generator.test.ts`:

```typescript
describe('generatePuzzle with options', () => {
  it('generates puzzle with walls', () => {
    const puzzle = generatePuzzle(6, 6, 3, 9999, { wallCount: 3 });
    expect(puzzle.walls.length).toBe(3);
    // Walls should not overlap with dots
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
```

**Step 2: Run tests to verify they fail**

```bash
npx vitest run src/engine/__tests__/generator.test.ts
```

**Step 3: Update `generatePuzzle` signature and implementation**

Add an options parameter to `generatePuzzle`:

```typescript
export interface GenerateOptions {
  wallCount?: number;
  requireFill?: boolean;
}

export function generatePuzzle(
  rows: number,
  cols: number,
  numPairs: number,
  seed?: number,
  options?: GenerateOptions
): PuzzleDefinition {
  const rng = createRng(seed ?? Date.now());
  const wallCount = options?.wallCount ?? 0;
  const requireFill = options?.requireFill ?? false;

  for (let attempt = 0; attempt < 100; attempt++) {
    const result = tryGenerate(rows, cols, numPairs, rng);
    if (!result) continue;

    // Add walls on unused cells
    if (wallCount > 0) {
      const emptyCells: Position[] = [];
      const usedCells = new Set<string>();
      for (const [, p1, p2] of result.dots) {
        usedCells.add(`${p1.row},${p1.col}`);
        usedCells.add(`${p2.row},${p2.col}`);
      }
      // The generated paths occupy cells too - find truly empty ones
      // Since tryGenerate uses a grid, we need to track which cells paths use
      // For simplicity: any cell not containing a dot endpoint is a candidate
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (!usedCells.has(`${r},${c}`)) {
            emptyCells.push({ row: r, col: c });
          }
        }
      }
      const shuffled = shuffle(emptyCells, rng);
      result.walls = shuffled.slice(0, Math.min(wallCount, shuffled.length));
    }

    result.requireFill = requireFill;

    if (isSolvable(result)) return result;
  }

  throw new Error(`Failed to generate ${rows}x${cols} puzzle with ${numPairs} pairs`);
}
```

Note: The existing callers (packs.ts, daily.ts, main.ts) pass `seed` as the 4th argument and don't pass options, so they remain compatible.

**Step 4: Run tests**

```bash
npx vitest run src/engine/__tests__/generator.test.ts
```

**Step 5: Commit**

```bash
git add src/engine/generator.ts src/engine/__tests__/generator.test.ts
git commit -m "feat: add wall and fill-requirement support to puzzle generator"
```

---

## Task 2: Generate 150 Levels Across 6 Packs

**Files:**
- Modify: `src/data/packs.ts`

**Step 1: Replace packs.ts with 6 full packs**

Replace the PACKS array with all 6 packs. Each pack generates 25 levels using `generateVerifiedPuzzle` with the enhanced options. Update `generateVerifiedPuzzle` to accept options:

```typescript
function generateVerifiedPuzzle(
  rows: number,
  cols: number,
  pairs: number,
  baseSeed: number,
  options?: { wallCount?: number; requireFill?: boolean }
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
```

Then define all 6 packs. Each pack has 25 levels with seeds spaced apart (pack N level M uses seed `N * 10000 + M * 100`):

```typescript
export const PACKS: PackDefinition[] = [
  {
    id: 'pack1',
    name: 'First Steps',
    description: 'Learn the basics',
    theme: { background: '#1a1a2e', gridLine: '#2a2a4e', cellBg: '#16213e' },
    requiredToUnlockNext: 15,
    levels: [
      // Tutorial levels (2-3 pairs, simple)
      ...Array.from({ length: 3 }, (_, i) =>
        generateVerifiedPuzzle(5, 5, 2 + Math.floor(i / 2), 10000 + i * 100)
      ),
      // Remaining 22 levels ramp from 3 to 4 pairs
      ...Array.from({ length: 22 }, (_, i) =>
        generateVerifiedPuzzle(5, 5, 3 + Math.floor(i / 11), 10300 + i * 100)
      ),
    ],
  },
  {
    id: 'pack2',
    name: 'Fill It Up',
    description: 'Every cell counts',
    theme: { background: '#1a2e1a', gridLine: '#2a4e2a', cellBg: '#163e16' },
    requiredToUnlockNext: 15,
    levels: Array.from({ length: 25 }, (_, i) =>
      generateVerifiedPuzzle(5, 5, 4 + Math.floor(i / 13), 20000 + i * 100, { requireFill: true })
    ),
  },
  {
    id: 'pack3',
    name: 'Tight Spaces',
    description: 'Bigger grids, tighter fits',
    theme: { background: '#2e1a2e', gridLine: '#4e2a4e', cellBg: '#3e163e' },
    requiredToUnlockNext: 15,
    levels: Array.from({ length: 25 }, (_, i) =>
      generateVerifiedPuzzle(6, 6, 4 + Math.floor(i / 9), 30000 + i * 100, { requireFill: true })
    ),
  },
  {
    id: 'pack4',
    name: 'Walls Up',
    description: 'Navigate the barriers',
    theme: { background: '#2e2e1a', gridLine: '#4e4e2a', cellBg: '#3e3e16' },
    requiredToUnlockNext: 15,
    levels: Array.from({ length: 25 }, (_, i) => {
      const gridSize = i < 15 ? 6 : 7;
      return generateVerifiedPuzzle(gridSize, gridSize, 4 + Math.floor(i / 7), 40000 + i * 100, {
        wallCount: 2 + Math.floor(i / 5),
      });
    }),
  },
  {
    id: 'pack5',
    name: 'Tangled',
    description: 'Walls and fills collide',
    theme: { background: '#1a1a2e', gridLine: '#3a2a5e', cellBg: '#201840' },
    requiredToUnlockNext: 15,
    levels: Array.from({ length: 25 }, (_, i) => {
      const gridSize = i < 12 ? 7 : 8;
      return generateVerifiedPuzzle(gridSize, gridSize, 5 + Math.floor(i / 6), 50000 + i * 100, {
        wallCount: 2 + Math.floor(i / 4),
        requireFill: true,
      });
    }),
  },
  {
    id: 'pack6',
    name: 'Master',
    description: 'The ultimate challenge',
    theme: { background: '#0a0a1a', gridLine: '#2a1a3e', cellBg: '#12082e' },
    requiredToUnlockNext: 15,
    levels: Array.from({ length: 25 }, (_, i) => {
      const gridSize = i < 12 ? 8 : 9;
      return generateVerifiedPuzzle(gridSize, gridSize, 6 + Math.floor(i / 5), 60000 + i * 100, {
        wallCount: 3 + Math.floor(i / 5),
        requireFill: true,
      });
    }),
  },
];
```

**Step 2: Verify build succeeds (generation happens at import time)**

```bash
npx vite build
```

This will exercise all 150 level generations. If any seed fails, adjust the seed offset.

**Step 3: Run all tests**

```bash
npx vitest run
```

**Step 4: Commit**

```bash
git add src/data/packs.ts
git commit -m "feat: add 150 verified levels across 6 packs with progressive difficulty"
```

---

## Task 3: Sound Manager

**Files:**
- Create: `src/audio/sound-manager.ts`
- Create: `public/sounds/` directory with placeholder sounds

**Step 1: Create the sound manager**

```typescript
type SoundName =
  | 'tap' | 'draw' | 'connect' | 'erase' | 'complete'
  | 'perfect' | 'button' | 'unlock' | 'streak' | 'error'
  | 'hint' | 'navigate';

class SoundManager {
  private ctx: AudioContext | null = null;
  private buffers = new Map<SoundName, AudioBuffer>();
  private muted = false;
  private loaded = false;

  async init(): Promise<void> {
    try {
      this.ctx = new AudioContext();
      await this.loadAll();
      this.loaded = true;
    } catch {
      // Audio not available - all calls become no-ops
    }
  }

  private async loadAll(): Promise<void> {
    if (!this.ctx) return;
    const sounds: SoundName[] = [
      'tap', 'draw', 'connect', 'erase', 'complete',
      'perfect', 'button', 'unlock', 'streak', 'error',
      'hint', 'navigate',
    ];
    await Promise.all(sounds.map((name) => this.loadSound(name)));
  }

  private async loadSound(name: SoundName): Promise<void> {
    if (!this.ctx) return;
    try {
      const response = await fetch(`/sounds/${name}.mp3`);
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);
      this.buffers.set(name, audioBuffer);
    } catch {
      // Sound file missing - skip silently
    }
  }

  play(name: SoundName, pitchShift?: number): void {
    if (this.muted || !this.ctx || !this.loaded) return;
    const buffer = this.buffers.get(name);
    if (!buffer) return;

    // Resume context if suspended (browser autoplay policy)
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = pitchShift ?? 1;
    source.connect(this.ctx.destination);
    source.start();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }
}

export const soundManager = new SoundManager();
```

**Step 2: Generate placeholder sound files**

Create `public/sounds/` directory. For now, create a script or use sfxr.me to generate 12 small MP3 files. As a minimum viable approach, we can generate sounds programmatically using oscillators as a fallback when MP3s are missing. But the architecture above handles missing files gracefully.

For the implementation, generate sounds using the Web Audio API as synthesized fallbacks in `sound-manager.ts`. Add a `generateSound` method that creates tones programmatically when MP3 files aren't available:

```typescript
private generateTone(frequency: number, duration: number, type: OscillatorType = 'sine'): void {
  if (!this.ctx || this.muted) return;
  const osc = this.ctx.createOscillator();
  const gain = this.ctx.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(this.ctx.destination);
  osc.start();
  osc.stop(this.ctx.currentTime + duration);
}
```

Update `play()` to fall back to synthesized sounds when no MP3 buffer exists:

```typescript
play(name: SoundName, pitchShift?: number): void {
  if (this.muted || !this.ctx) return;
  if (this.ctx.state === 'suspended') this.ctx.resume();

  const buffer = this.buffers.get(name);
  if (buffer) {
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = pitchShift ?? 1;
    source.connect(this.ctx.destination);
    source.start();
    return;
  }

  // Synthesized fallbacks
  switch (name) {
    case 'tap': this.generateTone(800, 0.05, 'sine'); break;
    case 'draw': this.generateTone(600 * (pitchShift ?? 1), 0.03, 'sine'); break;
    case 'connect': this.generateTone(1200, 0.15, 'sine'); break;
    case 'erase': this.generateTone(300, 0.1, 'sawtooth'); break;
    case 'complete':
      this.generateTone(523, 0.15, 'sine');
      setTimeout(() => this.generateTone(659, 0.15, 'sine'), 100);
      setTimeout(() => this.generateTone(784, 0.3, 'sine'), 200);
      break;
    case 'perfect':
      this.generateTone(784, 0.1, 'sine');
      setTimeout(() => this.generateTone(1047, 0.2, 'sine'), 100);
      break;
    case 'button': this.generateTone(700, 0.04, 'square'); break;
    case 'unlock': this.generateTone(880, 0.2, 'sine'); break;
    case 'streak': this.generateTone(660, 0.08, 'sine'); break;
    case 'error': this.generateTone(200, 0.15, 'sawtooth'); break;
    case 'hint': this.generateTone(500, 0.1, 'triangle'); break;
    case 'navigate': this.generateTone(400, 0.06, 'sine'); break;
  }
}
```

**Step 3: Commit**

```bash
mkdir -p public/sounds
git add src/audio/ public/sounds/
git commit -m "feat: add sound manager with Web Audio API and synthesized fallbacks"
```

---

## Task 4: Haptic Feedback

**Files:**
- Create: `src/audio/haptics.ts`

**Step 1: Implement haptics module**

```typescript
class HapticsManager {
  private enabled = true;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  private vibrate(pattern: number | number[]): void {
    if (!this.enabled) return;
    try {
      navigator?.vibrate?.(pattern);
    } catch {
      // Vibration API not available
    }
  }

  pathExtend(): void {
    this.vibrate(15);
  }

  connectionMade(): void {
    this.vibrate(30);
  }

  levelComplete(): void {
    this.vibrate([50, 30, 50, 30, 100]);
  }

  buttonTap(): void {
    this.vibrate(10);
  }

  error(): void {
    this.vibrate([30, 20, 30]);
  }
}

export const haptics = new HapticsManager();
```

**Step 2: Commit**

```bash
git add src/audio/haptics.ts
git commit -m "feat: add haptic feedback manager using Vibration API"
```

---

## Task 5: Update SaveData for New Features

**Files:**
- Modify: `src/game/persistence.ts`
- Modify: `src/game/__tests__/persistence.test.ts`

**Step 1: Add new fields to SaveData and defaults**

Add to the `SaveData` interface:

```typescript
export interface SaveData {
  // ... existing fields ...
  tutorialComplete: boolean;
  settings: {
    soundEnabled: boolean;
    hapticsEnabled: boolean;
  };
}
```

Update `getDefaultSave()`:

```typescript
export function getDefaultSave(): SaveData {
  return {
    // ... existing defaults ...
    tutorialComplete: false,
    settings: {
      soundEnabled: true,
      hapticsEnabled: true,
    },
  };
}
```

**Step 2: Add localStorage migration from `ctd_save` to `untangled_save`**

Update the SAVE_KEY and add migration:

```typescript
const SAVE_KEY = 'untangled_save';
const OLD_SAVE_KEY = 'ctd_save';

export function loadSave(storage: Storage = localStorage): SaveData {
  try {
    let raw = storage.getItem(SAVE_KEY);
    // Migrate from old key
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
```

**Step 3: Update tests for new fields and migration**

Add to `persistence.test.ts`:

```typescript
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
```

**Step 4: Run tests**

```bash
npx vitest run src/game/__tests__/persistence.test.ts
```

**Step 5: Commit**

```bash
git add src/game/persistence.ts src/game/__tests__/persistence.test.ts
git commit -m "feat: add tutorial/settings to SaveData, migrate localStorage key to untangled"
```

---

## Task 6: Cosmetics Rendering - Dot Styles

**Files:**
- Modify: `src/rendering/dot-renderer.ts`

**Step 1: Add style parameter and implement all dot styles**

```typescript
import { Graphics, Container } from 'pixi.js';
import { GAME_COLORS } from '../data/colors';

export type DotStyle = 'classic' | 'gem' | 'star' | 'flower' | 'neon';

export function createDot(
  colorId: number,
  x: number,
  y: number,
  radius: number,
  style: DotStyle = 'classic'
): Container {
  const container = new Container();
  container.position.set(x, y);
  const color = GAME_COLORS[colorId].hex;

  switch (style) {
    case 'gem':
      drawGemDot(container, color, radius);
      break;
    case 'star':
      drawStarDot(container, color, radius);
      break;
    case 'flower':
      drawFlowerDot(container, color, radius);
      break;
    case 'neon':
      drawNeonDot(container, color, radius);
      break;
    case 'classic':
    default:
      drawClassicDot(container, color, radius);
      break;
  }

  return container;
}

function drawClassicDot(container: Container, color: string, radius: number): void {
  const glow = new Graphics().circle(0, 0, radius * 1.3).fill({ color, alpha: 0.2 });
  container.addChild(glow);
  const dot = new Graphics().circle(0, 0, radius).fill(color);
  container.addChild(dot);
  const highlight = new Graphics()
    .circle(-radius * 0.2, -radius * 0.2, radius * 0.35)
    .fill({ color: 0xffffff, alpha: 0.3 });
  container.addChild(highlight);
}

function drawGemDot(container: Container, color: string, radius: number): void {
  const glow = new Graphics().circle(0, 0, radius * 1.2).fill({ color, alpha: 0.15 });
  container.addChild(glow);
  // Hexagon shape
  const gem = new Graphics();
  const sides = 6;
  gem.moveTo(radius * Math.cos(0), radius * Math.sin(0));
  for (let i = 1; i <= sides; i++) {
    const angle = (i * 2 * Math.PI) / sides;
    gem.lineTo(radius * Math.cos(angle), radius * Math.sin(angle));
  }
  gem.fill(color);
  container.addChild(gem);
  // Faceted highlight
  const highlight = new Graphics();
  highlight.moveTo(-radius * 0.1, -radius * 0.5);
  highlight.lineTo(radius * 0.3, -radius * 0.2);
  highlight.lineTo(0, radius * 0.1);
  highlight.fill({ color: 0xffffff, alpha: 0.35 });
  container.addChild(highlight);
}

function drawStarDot(container: Container, color: string, radius: number): void {
  const glow = new Graphics().circle(0, 0, radius * 1.3).fill({ color, alpha: 0.2 });
  container.addChild(glow);
  const star = new Graphics();
  const points = 5;
  const outerR = radius;
  const innerR = radius * 0.45;
  star.moveTo(0, -outerR);
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    star.lineTo(r * Math.cos(angle), r * Math.sin(angle));
  }
  star.closePath();
  star.fill(color);
  container.addChild(star);
}

function drawFlowerDot(container: Container, color: string, radius: number): void {
  const glow = new Graphics().circle(0, 0, radius * 1.3).fill({ color, alpha: 0.15 });
  container.addChild(glow);
  // Petals
  const petals = 6;
  const petalR = radius * 0.5;
  for (let i = 0; i < petals; i++) {
    const angle = (i * 2 * Math.PI) / petals;
    const px = Math.cos(angle) * radius * 0.5;
    const py = Math.sin(angle) * radius * 0.5;
    const petal = new Graphics().circle(px, py, petalR).fill({ color, alpha: 0.8 });
    container.addChild(petal);
  }
  // Center
  const center = new Graphics().circle(0, 0, radius * 0.35).fill(color);
  container.addChild(center);
}

function drawNeonDot(container: Container, color: string, radius: number): void {
  // Outer glow (wide, faint)
  const outerGlow = new Graphics().circle(0, 0, radius * 1.5).fill({ color, alpha: 0.1 });
  container.addChild(outerGlow);
  // Inner glow
  const innerGlow = new Graphics().circle(0, 0, radius * 1.1).fill({ color, alpha: 0.15 });
  container.addChild(innerGlow);
  // Ring (no fill)
  const ring = new Graphics()
    .circle(0, 0, radius)
    .stroke({ width: radius * 0.25, color, alpha: 0.9 });
  container.addChild(ring);
}
```

**Step 2: Commit**

```bash
git add src/rendering/dot-renderer.ts
git commit -m "feat: implement all 5 dot cosmetic styles (classic, gem, star, flower, neon)"
```

---

## Task 7: Cosmetics Rendering - Line Styles

**Files:**
- Modify: `src/rendering/line-renderer.ts`

**Step 1: Add style parameter and implement all line styles**

```typescript
import { Graphics } from 'pixi.js';
import { Position } from '../engine/types';
import { GAME_COLORS } from '../data/colors';

export type LineStyle = 'solid' | 'glow' | 'dashed' | 'rainbow' | 'dotted';

export function drawPath(
  graphics: Graphics,
  cells: Position[],
  colorId: number,
  cellSize: number,
  gridOffsetX: number,
  gridOffsetY: number,
  style: LineStyle = 'solid'
): void {
  if (cells.length < 2) return;

  const color = GAME_COLORS[colorId].hex;
  const points = cells.map((c) => ({
    x: gridOffsetX + c.col * cellSize + cellSize / 2,
    y: gridOffsetY + c.row * cellSize + cellSize / 2,
  }));

  switch (style) {
    case 'glow':
      drawGlowPath(graphics, points, color, cellSize);
      break;
    case 'dashed':
      drawDashedPath(graphics, points, color, cellSize);
      break;
    case 'rainbow':
      drawRainbowPath(graphics, points, cellSize);
      break;
    case 'dotted':
      drawDottedPath(graphics, points, color, cellSize);
      break;
    case 'solid':
    default:
      drawSolidPath(graphics, points, color, cellSize);
      break;
  }
}

function drawSolidPath(
  g: Graphics,
  points: Array<{ x: number; y: number }>,
  color: string,
  cellSize: number
): void {
  g.setStrokeStyle({ width: cellSize * 0.4, color, alpha: 0.8, cap: 'round', join: 'round' });
  g.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    g.lineTo(points[i].x, points[i].y);
  }
  g.stroke();
}

function drawGlowPath(
  g: Graphics,
  points: Array<{ x: number; y: number }>,
  color: string,
  cellSize: number
): void {
  // Wider glow behind
  g.setStrokeStyle({ width: cellSize * 0.6, color, alpha: 0.2, cap: 'round', join: 'round' });
  g.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) g.lineTo(points[i].x, points[i].y);
  g.stroke();
  // Main line
  drawSolidPath(g, points, color, cellSize);
}

function drawDashedPath(
  g: Graphics,
  points: Array<{ x: number; y: number }>,
  color: string,
  cellSize: number
): void {
  const dashLen = cellSize * 0.3;
  const gapLen = cellSize * 0.15;
  g.setStrokeStyle({ width: cellSize * 0.35, color, alpha: 0.8, cap: 'round' });

  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1].x - points[i].x;
    const dy = points[i + 1].y - points[i].y;
    const len = Math.sqrt(dx * dx + dy * dy);
    const nx = dx / len;
    const ny = dy / len;
    let pos = 0;
    let drawing = true;
    while (pos < len) {
      const segLen = drawing ? dashLen : gapLen;
      const end = Math.min(pos + segLen, len);
      if (drawing) {
        g.moveTo(points[i].x + nx * pos, points[i].y + ny * pos);
        g.lineTo(points[i].x + nx * end, points[i].y + ny * end);
        g.stroke();
      }
      pos = end;
      drawing = !drawing;
    }
  }
}

function drawRainbowPath(
  g: Graphics,
  points: Array<{ x: number; y: number }>,
  cellSize: number
): void {
  const rainbowColors = ['#FF0000', '#FF8800', '#FFFF00', '#00CC00', '#0088FF', '#8800FF'];
  for (let i = 0; i < points.length - 1; i++) {
    const color = rainbowColors[i % rainbowColors.length];
    g.setStrokeStyle({ width: cellSize * 0.4, color, alpha: 0.85, cap: 'round', join: 'round' });
    g.moveTo(points[i].x, points[i].y);
    g.lineTo(points[i + 1].x, points[i + 1].y);
    g.stroke();
  }
}

function drawDottedPath(
  g: Graphics,
  points: Array<{ x: number; y: number }>,
  color: string,
  cellSize: number
): void {
  const dotR = cellSize * 0.12;
  // Draw a dot at each cell center
  for (const p of points) {
    g.circle(p.x, p.y, dotR).fill({ color, alpha: 0.85 });
  }
  // Connect with thin line
  g.setStrokeStyle({ width: cellSize * 0.12, color, alpha: 0.4, cap: 'round', join: 'round' });
  g.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) g.lineTo(points[i].x, points[i].y);
  g.stroke();
}
```

**Step 2: Commit**

```bash
git add src/rendering/line-renderer.ts
git commit -m "feat: implement all 5 line cosmetic styles (solid, glow, dashed, rainbow, dotted)"
```

---

## Task 8: Cosmetics Rendering - Backgrounds & Effects

**Files:**
- Modify: `src/rendering/game-scene.ts`
- Modify: `src/rendering/animations.ts`

**Step 1: Add background style support to game-scene.ts**

Add a `backgroundStyle` property and use it in `renderGrid()`. Add a method `setCosmetics()` that receives the equipped styles:

In `GameScene`, add:

```typescript
import { DotStyle } from './dot-renderer';
import { LineStyle } from './line-renderer';

// Add to class properties:
private dotStyle: DotStyle = 'classic';
private lineStyle: LineStyle = 'solid';
private backgroundStyle: string = 'default';
private effectStyle: string = 'confetti';

// Add method:
setCosmetics(dot: DotStyle, line: LineStyle, bg: string, effect: string): void {
  this.dotStyle = dot;
  this.lineStyle = line;
  this.backgroundStyle = bg;
  this.effectStyle = effect;
}
```

Update `renderGrid()` to use `this.backgroundStyle` for colors:

```typescript
private getBackgroundColors(): { bg: string; grid: string; cell: string; wallCell: string } {
  switch (this.backgroundStyle) {
    case 'dark': return { bg: '#0a0a0a', grid: '#1a1a1a', cell: '#111111', wallCell: '#000000' };
    case 'paper': return { bg: '#f5f0e8', grid: '#c4b99a', cell: '#ede6d6', wallCell: '#d4cbb8' };
    case 'chalk': return { bg: '#2d5a27', grid: '#4a7a44', cell: '#336630', wallCell: '#1a3a16' };
    case 'galaxy': return { bg: '#0d0221', grid: '#1a0a3a', cell: '#120530', wallCell: '#08011a' };
    default: return { bg: '#1a1a2e', grid: '#2a2a4e', cell: '#16213e', wallCell: '#0a0a1a' };
  }
}
```

Use these colors in `renderGrid()` instead of hardcoded values.

Update `renderDots()` to pass `this.dotStyle`:

```typescript
const dot1 = createDot(colorId, ..., dotRadius, this.dotStyle);
```

Update `renderPaths()` to pass `this.lineStyle`:

```typescript
drawPath(this.pathGraphics, cells, colorId, this.cellSize, this.gridOffsetX, this.gridOffsetY, this.lineStyle);
```

**Step 2: Add completion effect styles to animations.ts**

Add `fireworksEffect`, `rippleEffect`, `sparkleEffect` functions alongside existing `confettiEffect`. Add a dispatcher:

```typescript
export type EffectStyle = 'confetti' | 'fireworks' | 'ripple' | 'sparkle';

export function playCompletionEffect(
  container: Container,
  screenWidth: number,
  screenHeight: number,
  style: EffectStyle = 'confetti'
): void {
  switch (style) {
    case 'fireworks': fireworksEffect(container, screenWidth, screenHeight); break;
    case 'ripple': rippleEffect(container, screenWidth, screenHeight); break;
    case 'sparkle': sparkleEffect(container, screenWidth, screenHeight); break;
    default: confettiEffect(container, screenWidth, screenHeight); break;
  }
}
```

Implement fireworks (radial bursts), ripple (expanding circles), sparkle (twinkling dots) using GSAP + Graphics, similar patterns to confetti.

Update the pointerup handler in game-scene.ts to use `playCompletionEffect` with `this.effectStyle`.

**Step 3: Commit**

```bash
git add src/rendering/game-scene.ts src/rendering/animations.ts
git commit -m "feat: implement background styles and completion effects for cosmetics"
```

---

## Task 9: Wire Cosmetics into GameScene

**Files:**
- Modify: `src/main.ts`
- Modify: `src/rendering/game-scene.ts`

**Step 1: Pass cosmetics from GameManager to GameScene**

In `main.ts`, after creating `gameScene`, and before each `loadPuzzle` call, call:

```typescript
function applyCosmetics() {
  const eq = gameManager.save.equippedCosmetics;
  gameScene.setCosmetics(
    eq.dotStyle as DotStyle,
    eq.lineStyle as LineStyle,
    eq.background,
    eq.completionEffect
  );
}
```

Call `applyCosmetics()` in each `startLevel`, `startDailyLevel`, and `startEndlessLevel` before `gameScene.loadPuzzle()`.

Also update the Pixi app background color based on equipped background in `applyCosmetics`:

```typescript
const bgColors: Record<string, string> = {
  default: '#1a1a2e', dark: '#0a0a0a', paper: '#f5f0e8', chalk: '#2d5a27', galaxy: '#0d0221',
};
app.renderer.background.color = bgColors[eq.background] ?? '#1a1a2e';
```

**Step 2: Commit**

```bash
git add src/main.ts src/rendering/game-scene.ts
git commit -m "feat: wire equipped cosmetics into rendering pipeline"
```

---

## Task 10: Tutorial System

**Files:**
- Create: `src/ui/tutorial-overlay.ts`
- Modify: `src/main.ts`

**Step 1: Create tutorial overlay**

```typescript
import gsap from 'gsap';

export interface TutorialStep {
  message: string;
  showHand?: { fromRow: number; fromCol: number; toRow: number; toCol: number };
}

export function createTutorialOverlay(
  step: TutorialStep,
  cellSize: number,
  gridOffsetX: number,
  gridOffsetY: number,
  onDismiss: () => void
): HTMLElement {
  const el = document.createElement('div');
  el.className = 'tutorial-overlay';

  // Message bubble
  el.innerHTML = `
    <div class="tutorial-message">${step.message}</div>
  `;

  // Animated hand if specified
  if (step.showHand) {
    const hand = document.createElement('div');
    hand.className = 'tutorial-hand';
    hand.innerHTML = '&#9757;'; // pointing hand emoji
    const startX = gridOffsetX + step.showHand.fromCol * cellSize + cellSize / 2;
    const startY = gridOffsetY + step.showHand.fromRow * cellSize + cellSize / 2;
    const endX = gridOffsetX + step.showHand.toCol * cellSize + cellSize / 2;
    const endY = gridOffsetY + step.showHand.toRow * cellSize + cellSize / 2;

    hand.style.left = `${startX}px`;
    hand.style.top = `${startY}px`;
    el.appendChild(hand);

    // Animate hand from start to end
    gsap.to(hand, {
      left: endX,
      top: endY,
      duration: 1.5,
      ease: 'power2.inOut',
      repeat: 2,
      repeatDelay: 0.5,
      onComplete: () => {
        gsap.to(hand, { opacity: 0, duration: 0.3 });
      },
    });
  }

  // Tap to dismiss
  el.addEventListener('click', () => {
    gsap.to(el, {
      opacity: 0,
      duration: 0.3,
      onComplete: () => {
        el.remove();
        onDismiss();
      },
    });
  });

  return el;
}
```

Add tutorial CSS to `src/styles.css`:

```css
.tutorial-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 20;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding-bottom: 80px;
}

.tutorial-message {
  background: rgba(0, 0, 0, 0.85);
  color: white;
  padding: 16px 24px;
  border-radius: 12px;
  font-size: 18px;
  font-weight: 500;
  text-align: center;
  max-width: 300px;
}

.tutorial-hand {
  position: absolute;
  font-size: 36px;
  pointer-events: none;
  transform: translate(-50%, -50%);
  filter: drop-shadow(0 2px 4px rgba(0,0,0,0.5));
}
```

**Step 2: Wire tutorial into main.ts**

On first launch (when `!gameManager.save.tutorialComplete`), skip home screen and go directly to Pack 1 Level 1 with tutorial overlays:

```typescript
if (!gameManager.save.tutorialComplete) {
  startTutorialLevel(0);
} else {
  showHome();
}
```

Implement `startTutorialLevel(levelIndex)` that loads the level and shows the appropriate tutorial overlay for levels 0-2, then marks tutorial complete and shows home after level 2.

**Step 3: Commit**

```bash
git add src/ui/tutorial-overlay.ts src/styles.css src/main.ts
git commit -m "feat: add interactive tutorial for first 3 levels"
```

---

## Task 11: Timer Display & Back Button

**Files:**
- Modify: `src/rendering/game-scene.ts`
- Create: `src/ui/gameplay-hud.ts`

**Step 1: Create gameplay HUD (DOM overlay)**

```typescript
export interface GameplayHudCallbacks {
  onBack: () => void;
  onHint: () => void;
}

export function createGameplayHud(
  points: number,
  hintCost: number,
  callbacks: GameplayHudCallbacks
): { element: HTMLElement; updateTimer: (ms: number) => void; destroy: () => void } {
  const el = document.createElement('div');
  el.className = 'gameplay-hud';

  el.innerHTML = `
    <button class="hud-back" data-action="back">&#8592;</button>
    <span class="hud-timer">0:00</span>
    <button class="hud-hint ${points < hintCost ? 'disabled' : ''}" data-action="hint">
      Hint (${hintCost})
    </button>
  `;

  const timerEl = el.querySelector('.hud-timer') as HTMLElement;

  el.querySelector('[data-action="back"]')?.addEventListener('click', callbacks.onBack);
  el.querySelector('[data-action="hint"]')?.addEventListener('click', () => {
    if (points >= hintCost) callbacks.onHint();
  });

  let interval: ReturnType<typeof setInterval>;
  let startTime = Date.now();
  let pausedTime = 0;

  interval = setInterval(() => {
    const elapsed = Date.now() - startTime - pausedTime;
    const secs = Math.floor(elapsed / 1000);
    const mins = Math.floor(secs / 60);
    timerEl.textContent = `${mins}:${String(secs % 60).padStart(2, '0')}`;
  }, 200);

  // Pause on visibility change
  const onVisChange = () => {
    if (document.hidden) {
      pausedTime -= Date.now();
    } else {
      pausedTime += Date.now();
    }
  };
  document.addEventListener('visibilitychange', onVisChange);

  return {
    element: el,
    updateTimer: () => {},
    destroy: () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisChange);
      el.remove();
    },
  };
}
```

Add HUD CSS to `src/styles.css`:

```css
.gameplay-hud {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  padding-top: max(12px, env(safe-area-inset-top));
  z-index: 15;
}

.hud-back {
  background: rgba(255, 255, 255, 0.1);
  border: none;
  color: white;
  font-size: 20px;
  width: 40px;
  height: 40px;
  border-radius: 20px;
  cursor: pointer;
}

.hud-timer {
  font-size: 18px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.7);
  font-variant-numeric: tabular-nums;
}

.hud-hint {
  background: rgba(255, 204, 0, 0.15);
  border: 1px solid rgba(255, 204, 0, 0.3);
  color: #ffcc00;
  font-size: 14px;
  font-weight: 600;
  padding: 8px 14px;
  border-radius: 20px;
  cursor: pointer;
}

.hud-hint.disabled {
  opacity: 0.3;
  cursor: default;
}

.leave-confirm {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 25;
}

.leave-dialog {
  background: #1e1e3a;
  border-radius: 16px;
  padding: 24px;
  text-align: center;
  max-width: 280px;
}

.leave-dialog p {
  margin-bottom: 16px;
  font-size: 16px;
}

.leave-buttons {
  display: flex;
  gap: 10px;
}

.leave-buttons button {
  flex: 1;
  padding: 12px;
  border-radius: 10px;
  border: none;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
}
```

**Step 2: Wire HUD into main.ts**

In each `startLevel` / `startDailyLevel` / `startEndlessLevel` function, create the HUD, add it to the UI overlay, and destroy it on level complete. The back button shows a confirmation dialog, and the hint button triggers the solver-based hint.

**Step 3: Commit**

```bash
git add src/ui/gameplay-hud.ts src/styles.css src/main.ts
git commit -m "feat: add gameplay HUD with timer, back button, and hint button"
```

---

## Task 12: Hint System

**Files:**
- Modify: `src/main.ts`
- Modify: `src/rendering/game-scene.ts`

**Step 1: Add hint method to GameScene**

Add a method to `GameScene` that uses the solver to reveal one unsolved path:

```typescript
import { solvePuzzle } from '../engine/solver';

// Add to GameScene:
applyHint(): boolean {
  const result = solvePuzzle(this.state.puzzle);
  if (!result.solvable) return false;

  // Find first color that isn't fully connected
  for (const [colorId, solutionPath] of result.paths) {
    const currentPath = this.state.paths.get(colorId);
    const [, pos1, pos2] = this.state.puzzle.dots.find(([c]) => c === colorId)!;
    const isConnected = currentPath && currentPath.length >= 2 &&
      ((currentPath[0].row === pos1.row && currentPath[0].col === pos1.col &&
        currentPath[currentPath.length-1].row === pos2.row && currentPath[currentPath.length-1].col === pos2.col) ||
       (currentPath[0].row === pos2.row && currentPath[0].col === pos2.col &&
        currentPath[currentPath.length-1].row === pos1.row && currentPath[currentPath.length-1].col === pos1.col));

    if (!isConnected) {
      // Clear existing path for this color and set the solution path
      if (currentPath) {
        for (const pos of currentPath) {
          if (this.state.grid[pos.row][pos.col].dot !== colorId) {
            this.state.grid[pos.row][pos.col].pathColor = null;
          }
        }
      }
      this.state.paths.set(colorId, [...solutionPath]);
      for (const pos of solutionPath) {
        this.state.grid[pos.row][pos.col].pathColor = colorId;
      }
      this.state.hasUndone = true; // Disqualify perfect
      this.renderPaths();
      return true;
    }
  }
  return false;
}
```

**Step 2: Wire hint in main.ts**

In the HUD `onHint` callback, call `gameScene.applyHint()` and deduct 50 points if successful.

**Step 3: Commit**

```bash
git add src/rendering/game-scene.ts src/main.ts
git commit -m "feat: implement solver-based hint system (50 pts per hint)"
```

---

## Task 13: Settings Screen

**Files:**
- Create: `src/ui/screens/settings.ts`
- Modify: `src/ui/screens/home.ts`
- Modify: `src/main.ts`
- Modify: `src/styles.css`

**Step 1: Create settings screen**

```typescript
import { GameManager } from '../../game/state';
import { soundManager } from '../../audio/sound-manager';
import { haptics } from '../../audio/haptics';

export interface SettingsCallbacks {
  onBack: () => void;
  onHowToPlay: () => void;
  onResetProgress: () => void;
}

export function createSettingsScreen(
  gameManager: GameManager,
  callbacks: SettingsCallbacks
): HTMLElement {
  const el = document.createElement('div');
  el.className = 'settings-screen';

  el.innerHTML = `
    <div class="screen-header">
      <button class="btn-back" data-action="back">Back</button>
      <h2>Settings</h2>
    </div>
    <div class="settings-list">
      <label class="setting-row">
        <span>Sound</span>
        <input type="checkbox" class="setting-toggle" data-setting="sound"
          ${gameManager.save.settings.soundEnabled ? 'checked' : ''} />
      </label>
      <label class="setting-row">
        <span>Haptic Feedback</span>
        <input type="checkbox" class="setting-toggle" data-setting="haptics"
          ${gameManager.save.settings.hapticsEnabled ? 'checked' : ''} />
      </label>
      <button class="setting-btn" data-action="howtoplay">How to Play</button>
      <button class="setting-btn danger" data-action="reset">Reset Progress</button>
    </div>
    <div class="settings-version">v1.0.0</div>
  `;

  el.querySelector('[data-setting="sound"]')?.addEventListener('change', (e) => {
    const checked = (e.target as HTMLInputElement).checked;
    gameManager.save.settings.soundEnabled = checked;
    soundManager.setMuted(!checked);
    gameManager.persist();
  });

  el.querySelector('[data-setting="haptics"]')?.addEventListener('change', (e) => {
    const checked = (e.target as HTMLInputElement).checked;
    gameManager.save.settings.hapticsEnabled = checked;
    haptics.setEnabled(checked);
    gameManager.persist();
  });

  el.querySelector('[data-action="back"]')?.addEventListener('click', callbacks.onBack);
  el.querySelector('[data-action="howtoplay"]')?.addEventListener('click', callbacks.onHowToPlay);
  el.querySelector('[data-action="reset"]')?.addEventListener('click', () => {
    // Double confirmation
    if (confirm('Reset all progress? This cannot be undone.')) {
      if (confirm('Are you sure? All levels, points, and cosmetics will be lost.')) {
        callbacks.onResetProgress();
      }
    }
  });

  return el;
}
```

**Step 2: Add settings button to home screen**

In `src/ui/screens/home.ts`, add a settings callback and gear button:

```typescript
// Add to HomeCallbacks:
onSettings: () => void;

// Add button to home-buttons div:
<button class="btn btn-tertiary" data-action="settings">Settings</button>
```

**Step 3: Add settings CSS**

```css
.settings-list {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.setting-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.06);
  border-radius: 10px;
  font-size: 16px;
}

.setting-toggle {
  width: 48px;
  height: 28px;
  appearance: none;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 14px;
  position: relative;
  cursor: pointer;
  transition: background 0.2s;
}

.setting-toggle:checked {
  background: #667eea;
}

.setting-toggle::before {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 24px;
  height: 24px;
  background: white;
  border-radius: 12px;
  transition: transform 0.2s;
}

.setting-toggle:checked::before {
  transform: translateX(20px);
}

.setting-btn {
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: white;
  font-size: 16px;
  cursor: pointer;
  text-align: left;
}

.setting-btn.danger {
  color: #ff4444;
  border-color: rgba(255, 68, 68, 0.2);
}

.settings-version {
  text-align: center;
  font-size: 12px;
  opacity: 0.3;
  padding: 20px;
}
```

**Step 4: Wire settings into main.ts**

```typescript
function showSettings() {
  screenManager.show('home', createSettingsScreen(gameManager, {
    onBack: showHome,
    onHowToPlay: () => { /* show tutorial recap */ },
    onResetProgress: () => {
      gameManager.save = getDefaultSave();
      gameManager.persist();
      showHome();
    },
  }));
}
```

**Step 5: Commit**

```bash
git add src/ui/screens/settings.ts src/ui/screens/home.ts src/styles.css src/main.ts
git commit -m "feat: add settings screen with sound, haptics, how-to-play, and reset"
```

---

## Task 14: Wire Sound & Haptics Into Gameplay

**Files:**
- Modify: `src/main.ts`
- Modify: `src/rendering/game-scene.ts`

**Step 1: Initialize sound and haptics in main.ts**

```typescript
import { soundManager } from './audio/sound-manager';
import { haptics } from './audio/haptics';

// In init(), after creating gameManager:
await soundManager.init();
soundManager.setMuted(!gameManager.save.settings.soundEnabled);
haptics.setEnabled(gameManager.save.settings.hapticsEnabled);
```

**Step 2: Add sound/haptic hooks to GameScene**

Add callback hooks to GameScene so main.ts can wire in sound:

```typescript
// Add to GameScene:
onPathExtend: (() => void) | null = null;
onConnectionMade: (() => void) | null = null;
```

In `pointermove` handler, after `extendPath` succeeds, call `this.onPathExtend?.()`.
In `pointerup` handler, when `isLevelComplete`, call `this.onConnectionMade?.()`.
In `pointerdown` handler on a dot, call a `this.onDotTap?.()` hook.

In main.ts, wire these:

```typescript
gameScene.onPathExtend = () => {
  const pathLen = /* current path length */;
  soundManager.play('draw', 1 + pathLen * 0.05);
  haptics.pathExtend();
};
gameScene.onConnectionMade = () => {
  soundManager.play('connect');
  haptics.connectionMade();
};
```

**Step 3: Add sounds to UI interactions**

In each screen factory, add `soundManager.play('button')` to button click handlers. Add `soundManager.play('navigate')` to screen transitions.

**Step 4: Commit**

```bash
git add src/main.ts src/rendering/game-scene.ts
git commit -m "feat: wire sound effects and haptic feedback into gameplay and UI"
```

---

## Task 15: Rename to Untangled & PWA Setup

**Files:**
- Modify: `index.html`
- Modify: `package.json`
- Modify: `src/ui/screens/home.ts`
- Create: `public/manifest.json`
- Create: `public/sw.js`
- Create: `public/favicon.svg`

**Step 1: Update branding**

In `index.html`, change `<title>` to "Untangled". Add manifest link and favicon:

```html
<link rel="manifest" href="/manifest.json" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
```

In `src/ui/screens/home.ts`, change the title from "Connect<br/>the Dots" to "Untangled".

In `package.json`, change `"name"` to `"untangled"`.

**Step 2: Create `public/manifest.json`**

```json
{
  "name": "Untangled",
  "short_name": "Untangled",
  "description": "Connect the dots without crossing paths",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#1a1a2e",
  "theme_color": "#667eea",
  "icons": [
    { "src": "/favicon.svg", "sizes": "any", "type": "image/svg+xml" }
  ]
}
```

**Step 3: Create `public/favicon.svg`**

A simple SVG with two colored dots and a curved line connecting them:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="12" fill="#1a1a2e"/>
  <circle cx="18" cy="18" r="8" fill="#667eea"/>
  <circle cx="46" cy="46" r="8" fill="#667eea"/>
  <path d="M18 18 Q 46 18 46 46" stroke="#667eea" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.6"/>
  <circle cx="18" cy="46" r="8" fill="#f093fb"/>
  <circle cx="46" cy="18" r="8" fill="#f093fb"/>
  <path d="M18 46 Q 18 18 46 18" stroke="#f093fb" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.6"/>
</svg>
```

**Step 4: Create basic service worker `public/sw.js`**

```javascript
const CACHE_NAME = 'untangled-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(['/'])
    )
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) =>
      cached || fetch(event.request)
    )
  );
});
```

Register it in `src/main.ts`:

```typescript
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
```

**Step 5: Add Open Graph meta tags to index.html**

```html
<meta property="og:title" content="Untangled" />
<meta property="og:description" content="Connect the dots without crossing paths. A free puzzle game." />
<meta property="og:type" content="website" />
```

**Step 6: Commit**

```bash
git add -A
git commit -m "feat: rename to Untangled, add PWA manifest, service worker, and favicon"
```

---

## Task 16: CSS Polish & Dot Animations

**Files:**
- Modify: `src/rendering/game-scene.ts`
- Modify: `src/styles.css`

**Step 1: Add staggered dot entrance animation**

In `GameScene.renderDots()`, after creating each dot container, set its scale to 0 and use GSAP to animate it to scale 1 with a stagger delay:

```typescript
import gsap from 'gsap';

// In renderDots(), after adding dots:
const dotContainers = this.dotsContainer.children;
for (let i = 0; i < dotContainers.length; i++) {
  const dot = dotContainers[i];
  dot.scale.set(0);
  gsap.to(dot.scale, {
    x: 1, y: 1,
    duration: 0.3,
    delay: i * 0.05,
    ease: 'back.out(2)',
  });
}
```

**Step 2: Add pulsing glow on unconnected dots**

Add a ticker-based pulse on dots whose color pair isn't yet connected:

```typescript
// In GameScene, add a pulse ticker:
private pulsePhase = 0;

// In the app ticker (set up in constructor):
this.app.ticker.add(() => {
  this.pulsePhase += 0.03;
  const scale = 1 + Math.sin(this.pulsePhase) * 0.05;
  // Apply to unconnected dot containers
  // (requires tracking which dots are connected)
});
```

**Step 3: Add subtle gradient border around the grid**

In `renderGrid()`, draw a rounded rect border around the grid area:

```typescript
const borderPad = 4;
g.setStrokeStyle({ width: 2, color: '#667eea', alpha: 0.2 });
g.roundRect(
  this.gridOffsetX - borderPad,
  this.gridOffsetY - borderPad,
  cols * this.cellSize + borderPad * 2,
  rows * this.cellSize + borderPad * 2,
  8
);
g.stroke();
```

**Step 4: Commit**

```bash
git add src/rendering/game-scene.ts src/styles.css
git commit -m "feat: add dot entrance animations, pulse effect, and grid border"
```

---

## Task 17: Final Integration & Verification

**Files:**
- Modify: `src/main.ts` (final wiring)
- All files (verify)

**Step 1: Run full test suite**

```bash
npx vitest run
```

All tests must pass.

**Step 2: Type check**

```bash
npx tsc --noEmit
```

Zero errors.

**Step 3: Production build**

```bash
npx vite build
```

Must succeed.

**Step 4: Manual test checklist**

Run `npx vite dev` and verify on mobile (via network URL):

- [ ] Tutorial plays on first launch (3 levels with hand animation)
- [ ] Home screen shows "Untangled" title
- [ ] All 6 packs visible in pack select
- [ ] Levels are solvable across packs
- [ ] Timer runs during gameplay
- [ ] Back button shows confirmation dialog
- [ ] Hint reveals a path and costs 50 points
- [ ] Sounds play on interactions
- [ ] Haptics work on Android
- [ ] Cosmetics change rendering when equipped
- [ ] Shop purchases work correctly
- [ ] Settings toggles work (sound, haptics)
- [ ] Daily puzzle works
- [ ] Endless mode generates solvable puzzles
- [ ] Level complete shows confetti/effects
- [ ] PWA installable (Add to Home Screen)
- [ ] Works offline after first load

**Step 5: Commit any final fixes**

```bash
git add -A
git commit -m "feat: final integration and polish for Untangled v1.0"
```

---

## Task Summary

| Task | Description | Depends On |
|------|------------|-----------|
| 1 | Enhance generator for walls/fill | - |
| 2 | Generate 150 levels (6 packs) | 1 |
| 3 | Sound manager | - |
| 4 | Haptic feedback | - |
| 5 | Update SaveData (tutorial, settings, migration) | - |
| 6 | Dot style cosmetics rendering | - |
| 7 | Line style cosmetics rendering | - |
| 8 | Background & effect cosmetics | 6, 7 |
| 9 | Wire cosmetics into GameScene | 8 |
| 10 | Tutorial system | 5 |
| 11 | Timer & back button HUD | - |
| 12 | Hint system | 11 |
| 13 | Settings screen | 3, 4, 5 |
| 14 | Wire sound & haptics into gameplay | 3, 4, 13 |
| 15 | Rename to Untangled & PWA | 5 |
| 16 | CSS polish & dot animations | - |
| 17 | Final integration & verification | All |

**Parallel groups:**
- Group A (independent): Tasks 1, 3, 4, 5, 6, 7, 11, 16
- Group B (after Group A): Tasks 2, 8, 10, 12, 13
- Group C (after Group B): Tasks 9, 14, 15
- Group D (final): Task 17
