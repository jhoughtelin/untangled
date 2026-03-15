import { GameManager } from '../../game/state';
import { getProgressionInfo } from '../../game/progression';

export interface HomeCallbacks {
  onContinue: () => void;
  onPackSelect: () => void;
  onEndless: () => void;
  onShop: () => void;
  onDaily: () => void;
  onSettings: () => void;
}

export function createHomeScreen(
  gameManager: GameManager,
  callbacks: HomeCallbacks
): HTMLElement {
  const info = getProgressionInfo(gameManager.save);
  const el = document.createElement('div');
  el.className = 'home-screen';

  el.innerHTML = `
    <div class="home-content">
      <h1 class="game-title">Connect<br/>the Dots</h1>
      <div class="home-stats">
        <div class="stat">
          <span class="stat-value">${gameManager.save.streaks.dailyStreak}</span>
          <span class="stat-label">Day Streak</span>
        </div>
        <div class="stat">
          <span class="stat-value">${info.totalPoints}</span>
          <span class="stat-label">Points</span>
        </div>
        <div class="stat">
          <span class="stat-value">${info.completedLevels}/${info.totalLevels}</span>
          <span class="stat-label">Levels</span>
        </div>
      </div>
      <div class="home-buttons">
        <button class="btn btn-primary" data-action="continue">Continue</button>
        <button class="btn btn-secondary" data-action="daily">Daily Puzzle</button>
        <button class="btn btn-secondary" data-action="packs">Level Packs</button>
        <button class="btn btn-secondary" data-action="endless">Endless Mode</button>
        <button class="btn btn-tertiary" data-action="shop">Shop</button>
        <button class="btn btn-tertiary" data-action="settings">Settings</button>
      </div>
      ${info.nextUnlockPreview ? `
        <div class="next-unlock-preview">
          Next unlock: ${info.nextUnlockPreview.name} (${info.nextUnlockPreview.price} pts)
        </div>
      ` : ''}
    </div>
  `;

  el.querySelector('[data-action="continue"]')?.addEventListener('click', callbacks.onContinue);
  el.querySelector('[data-action="packs"]')?.addEventListener('click', callbacks.onPackSelect);
  el.querySelector('[data-action="endless"]')?.addEventListener('click', callbacks.onEndless);
  el.querySelector('[data-action="shop"]')?.addEventListener('click', callbacks.onShop);
  el.querySelector('[data-action="daily"]')?.addEventListener('click', callbacks.onDaily);
  el.querySelector('[data-action="settings"]')?.addEventListener('click', callbacks.onSettings);

  return el;
}
