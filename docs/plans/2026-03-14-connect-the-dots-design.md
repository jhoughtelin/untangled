# Connect the Dots - Game Design Document

## Overview

A mobile-first web-based puzzle game where players connect pairs of colored dots on a grid by drawing paths between them. Paths cannot cross. The game features curated level packs with progressive difficulty, an endless procedural mode, cosmetic unlocks, and daily engagement hooks.

**Platform**: Web (mobile-first, works on desktop/tablet)
**Tech Stack**: TypeScript, Pixi.js v8, GSAP, Vite
**Architecture**: Component-based with engine/rendering/game/UI layers
**Persistence**: localStorage (no server required)

---

## Core Game Engine

### Grid & Puzzle Model
- Grid is a 2D array of cells. Each cell can be: empty, a dot (with color ID), or part of a path (with color ID and direction connections).
- A puzzle is defined by: grid dimensions, dot pair positions, and optional wall positions.
- Paths are stored as ordered arrays of cell coordinates per color.

### Path Drawing & Validation
- Player drags from a dot or existing path segment. The path extends cell-by-cell following the finger.
- If a new path crosses an existing path of a different color, the crossed path is truncated at the intersection point.
- A path is "complete" when it connects both dots of the same color.
- Level is solved when: all pairs connected AND no crossings AND (in later packs) all cells filled.

### Undo System
- Tapping a dot clears its entire path.
- Dragging from mid-path truncates from that point.
- No explicit undo button needed - the interaction model handles it naturally.

---

## Level Generation & Difficulty

### Curated Level Packs (Main Progression)
6-8 packs, ~30 levels each (~200 total):

| Pack | Name | Grid Sizes | Pairs | Mechanics |
|------|------|-----------|-------|-----------|
| 1 | First Steps | 5x5 | 3-4 | Basic |
| 2 | Getting Warmer | 5x5 | 4-5 | Fill all cells |
| 3 | Tight Spaces | 6x6 | 4-6 | Fill required |
| 4 | Walls Up | 6x6 & 7x7 | 4-6 | Wall barriers |
| 5 | Tangled | 7x7 & 8x8 | 5-8 | More pairs, tight solutions |
| 6 | Gridlock | 8x8 & 9x9 | 6-10 | Walls + fill + many pairs |
| 7 | Master | 9x9 & 10x10 | 8-12 | Maximum complexity |
| 8 | Grandmaster | 10x10+ | 10-12 | Hardest puzzles |

Each pack has a unique color palette/visual theme.

### Procedural "Endless" Mode
- Unlocked after completing Pack 2.
- Generation algorithm: fill grid with random non-intersecting paths by random-walking from start points, then place dots at path endpoints.
- Solver verifies unique solution before presenting to player.
- Player picks grid size; difficulty auto-scales by number of pairs.
- Tracks personal best streak in endless mode.

### Difficulty Levers
- Grid size (5x5 to 12x12)
- Number of color pairs (3 to 12)
- Path complexity (long winding paths vs short direct ones)
- Wall placement (blocking obvious routes)
- Fill requirement (forces precise routing)

---

## Progression, Rewards & Addiction Hooks

### Points System
- Base points per level completion (scales with grid size and pair count).
- Bonus multipliers: perfect solve (no undos/redraws) = 1.5x, speed bonus (under par time) = 1.2x, first attempt = 1.3x.
- Points are the currency for unlocking cosmetics.

### Cosmetic Unlocks
- **Dot styles**: classic circles, gems, stars, flowers, neon rings (~8 styles)
- **Line styles**: solid, dashed, glowing, rainbow gradient, dotted (~8 styles)
- **Backgrounds**: clean white, dark mode, paper texture, chalkboard, galaxy (~8 themes)
- **Completion effects**: confetti, fireworks, ripple, sparkle burst (~6 effects)
- Prices ramp up so early unlocks come fast (instant gratification) and later ones require dedication.

### Streak & Daily Hooks
- Daily puzzle: one new puzzle per day, bonus points for completing it.
- Win streak counter: visible on home screen, consecutive levels without failing.
- Daily streak: consecutive days played, with escalating bonus points (day 1 = 10pts, day 7 = 100pts, day 30 = 500pts).
- Streak freeze: costs points to preserve your streak if you miss a day (loss aversion).

### Progression Visibility
- Pack select screen shows completion percentage and stars per pack.
- Overall progress bar always visible.
- "Next unlock" preview shown after every level (anticipation).
- Level select shows completed levels with perfect badges.

### Session Hooks
- After completing a level, auto-transition to next level with a brief celebration (reduces friction to continue).
- "Just one more" prompt showing how close you are to next unlock.
- Haptic-style screen effects on completion (satisfying feedback loop).

---

## Rendering, Animation & Juice

### Pixi.js Rendering
- Full-screen canvas, responsive to viewport size.
- Grid scales to fit screen with consistent padding.
- Dots rendered as circles with subtle inner glow/shadow.
- Lines rendered as smooth rounded paths with configurable style.

### Touch/Input Handling
- Pointer down on dot or path starts drawing.
- Pointer move extends path cell-by-cell with snapping to grid.
- Pointer up completes the gesture.
- Multi-touch not needed - one path drawn at a time.
- Desktop: mouse works identically, cursor changes on hover over dots.

### Animations & Feedback
- **Drawing**: line follows finger with slight elastic ease, subtle trail particles.
- **Connection made**: both dots pulse, line briefly glows, small particle burst.
- **Path erased**: line dissolves with fade-out animation.
- **Level complete**: all paths shimmer in sequence, then full-screen celebration effect (confetti/fireworks based on equipped style), points fly to score counter.
- **Pack complete**: special extended celebration, unlock animation for next pack.
- **Perfect solve badge**: gold stamp animation.

### Mobile-First Considerations
- Touch targets: dots are minimum 44px tap targets (Apple HIG guideline).
- Grid cells sized so fingers don't obscure adjacent paths.
- No hover-dependent interactions.
- Viewport meta tag locks zoom/scroll.
- Safe area insets respected for notched devices.
- Landscape and portrait both work, grid reflows accordingly.

---

## UI, Navigation & Persistence

### Screen Flow
```
Home -> Pack Select -> Level Select -> Gameplay -> Level Complete -> (next level or back)
Home -> Endless Mode -> Size Select -> Gameplay -> Level Complete -> (next puzzle)
Home -> Shop (cosmetic unlocks)
Home -> Settings (sound, reset progress)
```

### Home Screen
- Game logo/title.
- "Continue" button (jumps to next unsolved level).
- Pack select, Endless mode, Shop buttons.
- Daily streak counter and current points displayed.
- Daily puzzle banner if not yet completed today.

### UI Implementation
- All menus are HTML/CSS DOM overlays on top of the Pixi canvas.
- Only the gameplay grid is rendered in Pixi.
- Transitions between screens use CSS animations (slide, fade).

### localStorage Persistence
Save keys:
- `ctd_progress`: completed levels, star/perfect status per level, current pack
- `ctd_points`: total points earned
- `ctd_unlocks`: purchased cosmetic IDs
- `ctd_equipped`: currently equipped dot/line/bg/effect style
- `ctd_streaks`: daily streak count, last play date, win streak count
- `ctd_endless`: endless mode best streak per grid size
- `ctd_daily`: daily puzzle seed and completion status

Saved after every level completion and cosmetic purchase.

### Daily Puzzle
- Seeded from current date (deterministic generation so all players get the same puzzle).
- Grid size rotates through the week (Mon=5x5, Tue=6x6... Sun=9x9).

---

## Tech Stack & Project Structure

### Dependencies
- **Pixi.js v8** - rendering engine
- **GSAP** - tweening/animation library
- **Vite** - dev server and bundler
- **TypeScript** - strict mode

### Project Structure
```
src/
  engine/
    grid.ts          # Grid model, cell types
    puzzle.ts        # Puzzle definition, validation
    solver.ts        # Puzzle solver (verifies unique solutions)
    generator.ts     # Procedural level generation
  rendering/
    game-scene.ts    # Main Pixi gameplay scene
    dot-renderer.ts  # Dot drawing with styles
    line-renderer.ts # Path drawing with styles
    particles.ts     # Particle effects
    animations.ts    # Completion celebrations, transitions
  game/
    state.ts         # Game state management
    progression.ts   # Pack/level unlock logic
    scoring.ts       # Points calculation
    persistence.ts   # localStorage read/write
    daily.ts         # Daily puzzle generation from date seed
  ui/
    screens/
      home.ts        # Home screen
      pack-select.ts # Pack selection
      level-select.ts# Level grid within pack
      shop.ts        # Cosmetic shop
      settings.ts    # Settings
    components/
      button.ts      # Reusable button component
      modal.ts       # Modal overlay
      streak-badge.ts# Streak display
  data/
    packs.ts         # Curated level definitions
    themes.ts        # Color palettes per pack
    cosmetics.ts     # Unlockable cosmetic definitions
  main.ts            # Entry point, initializes Pixi + DOM
  styles.css         # Global styles for DOM overlays
index.html
```

### Build & Deploy
- `vite dev` for development
- `vite build` produces static files for any hosting
- No backend required

---

## Research Sources
- [Flow Free - Wikipedia](https://en.wikipedia.org/wiki/Flow_Free)
- [Flow Free Strategies](https://flowfree.fandom.com/wiki/Flow_Free_Strategies)
- [What Makes Mobile Games Addictive](https://thisisglance.com/learning-centre/what-makes-some-mobile-games-addictive-and-others-boring)
- [Gamification Psychology: How Apps Keep You Hooked](https://formalpsychology.com/gamification-psychology-apps-hooked/)
- [Psychology Behind Addictive Mobile Games](https://medium.com/@faceprep/the-psychology-behind-addictive-mobile-games-7b57cccdf83b)
