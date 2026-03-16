import { Application } from 'pixi.js';
import { GameManager } from './game/state';
import { GameScene } from './rendering/game-scene';
import { ScreenManager } from './ui/screen-manager';
import { createHomeScreen } from './ui/screens/home';
import { createPackSelectScreen } from './ui/screens/pack-select';
import { createLevelSelectScreen } from './ui/screens/level-select';
import { createLevelCompleteScreen } from './ui/screens/level-complete';
import { createShopScreen } from './ui/screens/shop';
import { createEndlessScreen } from './ui/screens/endless';
import { createSettingsScreen } from './ui/screens/settings';
import { createGameplayHud } from './ui/gameplay-hud';
import { createTutorialOverlay, TutorialStep } from './ui/tutorial-overlay';
import { PACKS } from './data/packs';
import { getDailyPuzzle, getDailyPuzzleId } from './game/daily';
import { generatePuzzle } from './engine/generator';
import { calculateScore } from './game/scoring';
import { getDefaultSave } from './game/persistence';
import { soundManager } from './audio/sound-manager';
import { haptics } from './audio/haptics';
import { DotStyle } from './rendering/dot-renderer';
import { LineStyle } from './rendering/line-renderer';
import './styles.css';

const HINT_COST = 50;

async function init() {
  const app = new Application();
  await app.init({
    background: '#1a1a2e',
    resizeTo: window,
    antialias: true,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
    preference: 'webgl',
  });

  const container = document.getElementById('game-canvas');
  if (!container) throw new Error('Missing #game-canvas element');
  container.appendChild(app.canvas);

  const gameManager = new GameManager();
  const screenManager = new ScreenManager();
  const gameScene = new GameScene(app);

  // Initialize audio & haptics
  await soundManager.init();
  soundManager.setMuted(!gameManager.save.settings.soundEnabled);
  haptics.setEnabled(gameManager.save.settings.hapticsEnabled);

  gameManager.updateDailyStreak();

  let currentHud: ReturnType<typeof createGameplayHud> | null = null;
  let endlessStreak = 0;
  let endlessGridSize = '5x5';

  const bgColors: Record<string, string> = {
    default: '#1a1a2e', dark: '#0a0a0a', paper: '#f5f0e8', chalk: '#2d5a27', galaxy: '#0d0221',
  };

  function applyCosmetics(): void {
    const eq = gameManager.save.equippedCosmetics;
    gameScene.setCosmetics(
      eq.dotStyle as DotStyle,
      eq.lineStyle as LineStyle,
      eq.background,
      eq.completionEffect
    );
    app.renderer.background.color = bgColors[eq.background] ?? '#1a1a2e';
  }

  function destroyHud(): void {
    if (currentHud) {
      currentHud.destroy();
      currentHud = null;
    }
  }

  function showHome(): void {
    destroyHud();
    app.stage.removeChildren();
    screenManager.show('home', createHomeScreen(gameManager, {
      onContinue: () => {
        const next = gameManager.getNextUnsolvedLevel();
        if (next) {
          startLevel(next.packIndex, next.levelIndex);
        }
      },
      onPackSelect: showPackSelect,
      onEndless: showEndless,
      onShop: showShop,
      onSettings: showSettings,
      onDaily: () => {
        const dailyId = getDailyPuzzleId();
        if (gameManager.save.completedLevels[dailyId]) return;
        const puzzle = getDailyPuzzle();
        startDailyLevel(puzzle, dailyId);
      },
    }));
  }

  function showPackSelect(): void {
    screenManager.show('pack-select', createPackSelectScreen(gameManager, {
      onSelectPack: (packIndex) => showLevelSelect(packIndex),
      onBack: showHome,
    }));
  }

  function showLevelSelect(packIndex: number): void {
    screenManager.show('level-select', createLevelSelectScreen(gameManager, packIndex, {
      onSelectLevel: (pi, li) => startLevel(pi, li),
      onBack: showPackSelect,
    }));
  }

  function showShop(): void {
    screenManager.show('shop', createShopScreen(gameManager, {
      onBack: showHome,
    }));
  }

  function showSettings(): void {
    screenManager.show('home', createSettingsScreen(gameManager, {
      onBack: showHome,
      onHowToPlay: () => {
        // Show tutorial recap as static overlay - simple version
        showHome();
      },
      onResetProgress: () => {
        gameManager.save = getDefaultSave();
        gameManager.persist();
        showHome();
      },
    }));
  }

  function showEndless(): void {
    screenManager.show('home', createEndlessScreen(gameManager, {
      onSelectSize: (rows, cols) => {
        endlessStreak = 0;
        endlessGridSize = `${rows}x${cols}`;
        startEndlessLevel(rows, cols);
      },
      onBack: showHome,
    }));
  }

  function setupHud(onBack: () => void): void {
    destroyHud();
    currentHud = createGameplayHud(gameManager.save.points, HINT_COST, {
      onBack: () => {
        destroyHud();
        onBack();
      },
      onHint: () => {
        if (gameManager.save.points >= HINT_COST) {
          const applied = gameScene.applyHint();
          if (applied) {
            gameManager.spendPoints(HINT_COST);
            soundManager.play('hint');
          }
        }
      },
    });
    document.getElementById('ui-overlay')?.appendChild(currentHud.element);
  }

  function startLevel(packIndex: number, levelIndex: number): void {
    const pack = PACKS[packIndex];
    const puzzle = pack.levels[levelIndex];

    screenManager.hideAll();
    applyCosmetics();
    app.stage.addChild(gameScene.getContainer());
    setupHud(() => showLevelSelect(packIndex));

    const isFirstAttempt = !gameManager.isLevelCompleted(pack.id, levelIndex);

    gameScene.loadPuzzle(puzzle, () => {
      soundManager.play('complete');
      haptics.levelComplete();
      const elapsed = currentHud?.getElapsedMs() ?? 0;
      destroyHud();
      const state = gameScene.getState();
      const parTime = puzzle.rows * puzzle.cols * 1000;

      const result = gameManager.completeLevel(pack.id, levelIndex, {
        rows: puzzle.rows,
        cols: puzzle.cols,
        numPairs: puzzle.dots.length,
        isPerfect: !state.hasUndone,
        timeMs: elapsed,
        parTimeMs: parTime,
        isFirstAttempt,
      });

      if (result.score.perfectBonus) soundManager.play('perfect');

      app.stage.removeChildren();
      screenManager.show('level-complete', createLevelCompleteScreen(result.score, {
        onNext: () => {
          const nextLevel = levelIndex + 1;
          if (nextLevel < pack.levels.length) {
            startLevel(packIndex, nextLevel);
          } else {
            showPackSelect();
          }
        },
        onRetry: () => startLevel(packIndex, levelIndex),
        onMenu: showHome,
      }));
    });
  }

  function startDailyLevel(puzzle: ReturnType<typeof getDailyPuzzle>, dailyId: string): void {
    screenManager.hideAll();
    applyCosmetics();
    app.stage.addChild(gameScene.getContainer());
    setupHud(showHome);

    gameScene.loadPuzzle(puzzle, () => {
      soundManager.play('complete');
      haptics.levelComplete();
      const elapsed = currentHud?.getElapsedMs() ?? 0;
      destroyHud();
      const state = gameScene.getState();
      const parTime = puzzle.rows * puzzle.cols * 1000;

      const score = calculateScore({
        rows: puzzle.rows,
        cols: puzzle.cols,
        numPairs: puzzle.dots.length,
        isPerfect: !state.hasUndone,
        timeMs: elapsed,
        parTimeMs: parTime,
        isFirstAttempt: true,
      });

      gameManager.save.completedLevels[dailyId] = {
        perfect: score.perfectBonus,
        bestTimeMs: elapsed,
      };
      gameManager.addPoints(score.totalPoints + gameManager.getDailyStreakBonus());

      app.stage.removeChildren();
      screenManager.show('level-complete', createLevelCompleteScreen(score, {
        onNext: showHome,
        onRetry: showHome,
        onMenu: showHome,
      }));
    });
  }

  function startEndlessLevel(rows: number, cols: number): void {
    const pairs = Math.max(3, Math.floor(rows * 0.6));
    const puzzle = generatePuzzle(rows, cols, pairs);

    screenManager.hideAll();
    applyCosmetics();
    app.stage.addChild(gameScene.getContainer());
    setupHud(showHome);

    gameScene.loadPuzzle(puzzle, () => {
      soundManager.play('complete');
      haptics.levelComplete();
      const elapsed = currentHud?.getElapsedMs() ?? 0;
      destroyHud();
      const state = gameScene.getState();
      const parTime = puzzle.rows * puzzle.cols * 1000;

      const score = calculateScore({
        rows: puzzle.rows,
        cols: puzzle.cols,
        numPairs: puzzle.dots.length,
        isPerfect: !state.hasUndone,
        timeMs: elapsed,
        parTimeMs: parTime,
        isFirstAttempt: true,
      });

      endlessStreak++;
      gameManager.addPoints(score.totalPoints);

      const currentBest = gameManager.save.endlessBestStreak[endlessGridSize] ?? 0;
      if (endlessStreak > currentBest) {
        gameManager.save.endlessBestStreak[endlessGridSize] = endlessStreak;
        gameManager.persist();
      }

      app.stage.removeChildren();
      screenManager.show('level-complete', createLevelCompleteScreen(score, {
        onNext: () => startEndlessLevel(rows, cols),
        onRetry: () => startEndlessLevel(rows, cols),
        onMenu: showHome,
      }));
    });
  }

  // Tutorial flow
  function startTutorial(): void {
    const tutorialSteps: Array<{ levelIndex: number; step: TutorialStep }> = [
      {
        levelIndex: 0,
        step: {
          message: 'Drag to connect matching colors',
          showHand: { fromRow: 0, fromCol: 0, toRow: 0, toCol: 2 },
        },
      },
      {
        levelIndex: 1,
        step: { message: "Paths can't cross each other!" },
      },
      {
        levelIndex: 2,
        step: { message: 'Solve it yourself!' },
      },
    ];

    let tutorialIndex = 0;

    function playTutorialLevel(): void {
      const pack = PACKS[0];
      const { levelIndex, step } = tutorialSteps[tutorialIndex];
      const puzzle = pack.levels[levelIndex];

      screenManager.hideAll();
      applyCosmetics();
      app.stage.addChild(gameScene.getContainer());

      gameScene.loadPuzzle(puzzle, () => {
        soundManager.play('complete');
        haptics.levelComplete();

        tutorialIndex++;
        if (tutorialIndex >= tutorialSteps.length) {
          gameManager.save.tutorialComplete = true;
          gameManager.persist();
          app.stage.removeChildren();
          showHome();
        } else {
          app.stage.removeChildren();
          playTutorialLevel();
        }
      });

      // Show tutorial overlay after a brief delay for dots to animate in
      setTimeout(() => {
        // Get layout info from the game scene for positioning
        const overlay = createTutorialOverlay(
          step,
          gameScene['cellSize'],
          gameScene['gridOffsetX'],
          gameScene['gridOffsetY'],
          () => {} // dismiss just removes the overlay
        );
        document.getElementById('ui-overlay')?.appendChild(overlay);
      }, 500);
    }

    playTutorialLevel();
  }

  window.addEventListener('resize', () => {
    gameScene.resize();
  });

  // Register service worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  // Start
  if (!gameManager.save.tutorialComplete) {
    startTutorial();
  } else {
    showHome();
  }
}

init().catch(console.error);
