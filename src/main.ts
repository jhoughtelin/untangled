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
import { PACKS } from './data/packs';
import { getDailyPuzzle, getDailyPuzzleId } from './game/daily';
import { generatePuzzle } from './engine/generator';
import { calculateScore } from './game/scoring';
import './styles.css';

async function init() {
  const app = new Application();
  await app.init({
    background: '#1a1a2e',
    resizeTo: window,
    antialias: true,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
  });

  const container = document.getElementById('game-canvas');
  if (!container) throw new Error('Missing #game-canvas element');
  container.appendChild(app.canvas);

  const gameManager = new GameManager();
  const screenManager = new ScreenManager();
  const gameScene = new GameScene(app);

  gameManager.updateDailyStreak();

  let currentPackIndex = 0;
  let endlessStreak = 0;
  let endlessGridSize = '5x5';

  function showHome() {
    app.stage.removeChildren();
    screenManager.show('home', createHomeScreen(gameManager, {
      onContinue: () => {
        const next = gameManager.getNextUnsolvedLevel();
        if (next) {
          currentPackIndex = next.packIndex;
          startLevel(next.packIndex, next.levelIndex);
        }
      },
      onPackSelect: showPackSelect,
      onEndless: showEndless,
      onShop: showShop,
      onDaily: () => {
        const dailyId = getDailyPuzzleId();
        if (gameManager.save.completedLevels[dailyId]) return;
        const puzzle = getDailyPuzzle();
        startDailyLevel(puzzle, dailyId);
      },
    }));
  }

  function showPackSelect() {
    screenManager.show('pack-select', createPackSelectScreen(gameManager, {
      onSelectPack: (packIndex) => {
        currentPackIndex = packIndex;
        showLevelSelect(packIndex);
      },
      onBack: showHome,
    }));
  }

  function showLevelSelect(packIndex: number) {
    screenManager.show('level-select', createLevelSelectScreen(gameManager, packIndex, {
      onSelectLevel: (pi, li) => startLevel(pi, li),
      onBack: showPackSelect,
    }));
  }

  function showShop() {
    screenManager.show('shop', createShopScreen(gameManager, {
      onBack: showHome,
    }));
  }

  function showEndless() {
    screenManager.show('home', createEndlessScreen(gameManager, {
      onSelectSize: (rows, cols) => {
        endlessStreak = 0;
        endlessGridSize = `${rows}x${cols}`;
        startEndlessLevel(rows, cols);
      },
      onBack: showHome,
    }));
  }

  function startLevel(packIndex: number, levelIndex: number) {
    const pack = PACKS[packIndex];
    const puzzle = pack.levels[levelIndex];

    screenManager.hideAll();
    app.stage.addChild(gameScene.getContainer());

    const startTime = Date.now();
    const isFirstAttempt = !gameManager.isLevelCompleted(pack.id, levelIndex);

    gameScene.loadPuzzle(puzzle, () => {
      const elapsed = Date.now() - startTime;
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

  function startDailyLevel(puzzle: ReturnType<typeof getDailyPuzzle>, dailyId: string) {
    screenManager.hideAll();
    app.stage.addChild(gameScene.getContainer());

    const startTime = Date.now();

    gameScene.loadPuzzle(puzzle, () => {
      const elapsed = Date.now() - startTime;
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

  function startEndlessLevel(rows: number, cols: number) {
    const pairs = Math.max(3, Math.floor(rows * 0.6));
    const puzzle = generatePuzzle(rows, cols, pairs);

    screenManager.hideAll();
    app.stage.addChild(gameScene.getContainer());

    const startTime = Date.now();

    gameScene.loadPuzzle(puzzle, () => {
      const elapsed = Date.now() - startTime;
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

      // Update best streak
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

  window.addEventListener('resize', () => {
    gameScene.resize();
  });

  showHome();
}

init().catch(console.error);
