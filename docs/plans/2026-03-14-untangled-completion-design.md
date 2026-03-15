# Untangled - Completion & Polish Design

## Overview

Complete the game from its current MVP state into a polished, addictive puzzle game. The core gameplay, engine, persistence, and UI framework are solid. This design covers: expanding content to 150 levels across 6 packs, making cosmetics actually render, adding sound effects, building an interactive tutorial, and polishing the UX with timer, hints, settings, haptics, and PWA support.

**Rename:** "Connect the Dots" becomes "Untangled"

---

## 1. Level Content (6 Packs x 25 Levels)

### Pack Progression

| Pack | Name | Grid | Pairs | Mechanic | Difficulty |
|------|------|------|-------|----------|------------|
| 1 | First Steps | 5x5 | 2-4 | Basic (tutorial levels 1-3) | Trivial to Easy |
| 2 | Fill It Up | 5x5 | 4-5 | Fill all cells required | Easy to Medium |
| 3 | Tight Spaces | 6x6 | 4-6 | Fill required | Medium |
| 4 | Walls Up | 6x6-7x7 | 4-6 | Wall barriers introduced | Medium to Hard |
| 5 | Tangled | 7x7-8x8 | 5-8 | Walls + fill | Hard |
| 6 | Master | 8x8-9x9 | 6-10 | Everything combined | Hard to Expert |

### Generation Strategy
- Each pack uses fixed seeds per level via `generateVerifiedPuzzle()`
- Generator enhanced to accept wall count and fill requirement params
- Walls placed on unused cells after paths are laid out
- Difficulty ramps within each pack by increasing pairs/grid size
- Tutorial levels (Pack 1, levels 1-3) use simple seeds with 2-3 pairs max
- Each pack requires completing 15/25 levels (60%) from previous pack to unlock

---

## 2. Cosmetics Rendering

### Dot Styles (modify `dot-renderer.ts`)
- `classic` - circle with glow (exists)
- `gem` - hexagonal shape with faceted highlight
- `star` - 5-pointed star shape
- `flower` - circle with petal shapes
- `neon` - ring with bright outer glow, no fill

### Line Styles (modify `line-renderer.ts`)
- `solid` - thick rounded line (exists)
- `glow` - solid line with wider semi-transparent bloom behind it
- `dashed` - dashed stroke pattern
- `rainbow` - hue cycles along path length
- `dotted` - series of circles along path

### Backgrounds (modify `game-scene.ts`)
- `default` - dark blue with subtle grid (exists)
- `dark` - pure black (#0a0a0a) with dim grid lines
- `paper` - warm off-white (#f5f0e8) with brown grid, dark text
- `chalk` - green (#2d5a27) with white chalky grid lines
- `galaxy` - dark purple (#0d0221) with subtle star dots in empty cells

### Completion Effects (modify `animations.ts`)
- `confetti` - scattered colored rectangles (exists)
- `fireworks` - radial burst from center with fade trails
- `ripple` - expanding concentric circles from grid center
- `sparkle` - bright dots that twinkle and fade across screen

### Wiring
GameScene receives equipped cosmetics from GameManager and passes style IDs to renderers. Each renderer switches on the style ID.

---

## 3. Sound System

### Architecture
- `src/audio/sound-manager.ts` - singleton, loads/plays sounds via Web Audio API
- Sound files: small `.mp3` in `public/sounds/` (static assets)
- Mute state persisted in SaveData
- No-op graceful degradation if Audio API unavailable

### Sound Effects (~12)

| Sound | Trigger | Character |
|-------|---------|-----------|
| tap | Pointer down on dot | Soft click |
| draw | Path extends to new cell | Quick tick, pitched up as path grows |
| connect | Path connects both dots | Satisfying chime |
| erase | Path cleared/truncated | Soft whoosh |
| complete | Level solved | Ascending fanfare (2-3 notes) |
| perfect | Perfect solve | Extra sparkle on top of complete |
| button | UI button tap | Light UI click |
| unlock | Pack/cosmetic unlocked | Achievement ding |
| streak | Daily streak incremented | Quick ascending tones |
| error | Invalid action | Soft dull thud |
| hint | Hint used | Subtle reveal sound |
| navigate | Screen transition | Soft swoosh |

Generated with sfxr/jsfxr, exported as MP3. ~50KB total bundle impact.

---

## 4. Tutorial & Onboarding

### State Tracking
- `tutorialComplete: boolean` added to SaveData
- First launch goes directly to Pack 1 Level 1 instead of home screen

### Tutorial Overlay
New `src/ui/tutorial-overlay.ts` renders animated hand/tooltips over game canvas.

### Level 1: "Drag to connect"
- 2 color pairs, obvious paths
- Animated hand drags from first dot to its pair along solution
- Hand plays once, fades with text: "Drag to connect matching colors"
- Player completes level themselves

### Level 2: "Paths can't cross"
- 3 pairs arranged so naive path would cross
- Tooltip before start: "Paths can't cross each other!"
- If crossing occurs: brief tooltip "Try going around"

### Level 3: "You're ready!"
- 3 pairs, no guidance, just "Solve it yourself!" at start
- On completion: "You've got it!" then show home screen
- tutorialComplete set to true

### Post-Tutorial
- Home screen shows normally on future launches
- "How to play" on home screen shows static tutorial recap

---

## 5. Gameplay UX Improvements

### Timer Display
- Elapsed time (MM:SS) at top of game screen via Pixi.js Text
- Pauses on visibility change
- Par time comparison on level complete screen

### Back Button
- Back arrow in top-left during gameplay (DOM overlay)
- Confirmation dialog: "Leave puzzle? Progress will be lost." with Stay/Leave
- Returns to level select (packs) or size select (endless)

### Hint System
- Hint button in top-right during gameplay (DOM overlay)
- Shows points cost: "Hint (50 pts)"
- Solver runs on current state, reveals correct path for one unsolved pair
- Path draws with golden glow animation, becomes permanent
- Costs 50 points, disqualifies perfect solve bonus
- Disabled when player has < 50 points

### Settings Screen
- Gear icon on home screen
- Toggles: Sound on/off, Haptic feedback on/off
- Buttons: "How to play", "Reset progress" (with double confirmation)
- Version number at bottom

### Haptic Feedback
- `navigator.vibrate()` API (Android Chrome, no-op elsewhere)
- 15ms buzz on path extend
- 30ms buzz on connection made
- Pattern [50, 30, 50, 30, 100] on level complete
- Respects settings toggle

---

## 6. Rename & Final Polish

### Rename to "Untangled"
- Update title in home screen, index.html, package.json
- Migrate localStorage keys: `ctd_` to `untangled_` (read old, write new, delete old)

### PWA Setup
- manifest.json: app name, icons (192x192, 512x512), theme color, display: standalone
- Basic service worker for offline caching (cache-first for static assets)
- Enables "Add to Home Screen" on mobile

### CSS Polish
- Staggered dot entrance animation on level load (scale 0 to 1)
- Pulsing glow on unconnected dots
- Smooth level-complete-to-next-level transition
- Subtle gradient border around grid

### Meta
- Open Graph tags for sharing
- Favicon

---

## Research Sources
- [Flow Free - Google Play](https://play.google.com/store/apps/details?id=com.bigduckgames.flow&hl=en)
- [Flow Free - Wikipedia](https://en.wikipedia.org/wiki/Flow_Free)
- [Best Puzzle Mobile Games 2025 - FoxData](https://foxdata.com/en/blogs/10-best-puzzle-mobile-games-to-play-in-2025/)
- [Top Addictive Puzzle Games 2026 - BlueStacks](https://www.bluestacks.com/blog/bluestacks-roundups/best-puzzle-word-games-en.html)
- [Vibration API for PWAs](https://www.thatsoftwaredude.com/content/13949/how-to-use-the-vibration-api-for-haptic-feedback-in-mobile-web-applications)
- [Haptic Feedback in Web Design](https://medium.com/@officialsafamarva/haptic-feedback-in-web-design-ux-you-can-feel-10e1a5095cee)
