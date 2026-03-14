import { ScoreResult } from '../../game/scoring';

export interface LevelCompleteCallbacks {
  onNext: () => void;
  onRetry: () => void;
  onMenu: () => void;
}

export function createLevelCompleteScreen(
  score: ScoreResult,
  callbacks: LevelCompleteCallbacks
): HTMLElement {
  const el = document.createElement('div');
  el.className = 'level-complete-screen';

  const bonuses: string[] = [];
  if (score.perfectBonus) bonuses.push('Perfect Solve! x1.5');
  if (score.speedBonus) bonuses.push('Speed Bonus! x1.2');
  if (score.firstAttemptBonus) bonuses.push('First Try! x1.3');

  el.innerHTML = `
    <div class="complete-content">
      <h2 class="complete-title">Level Complete!</h2>
      <div class="complete-score">
        <div class="score-base">${score.basePoints} base</div>
        ${bonuses.map((b) => `<div class="score-bonus">${b}</div>`).join('')}
        <div class="score-total">${score.totalPoints} points</div>
      </div>
      <div class="complete-buttons">
        <button class="btn btn-primary" data-action="next">Next Level</button>
        <button class="btn btn-secondary" data-action="retry">Retry</button>
        <button class="btn btn-tertiary" data-action="menu">Menu</button>
      </div>
    </div>
  `;

  el.querySelector('[data-action="next"]')?.addEventListener('click', callbacks.onNext);
  el.querySelector('[data-action="retry"]')?.addEventListener('click', callbacks.onRetry);
  el.querySelector('[data-action="menu"]')?.addEventListener('click', callbacks.onMenu);

  return el;
}
