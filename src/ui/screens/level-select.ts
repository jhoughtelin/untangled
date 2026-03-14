import { PACKS } from '../../data/packs';
import { GameManager } from '../../game/state';

export interface LevelSelectCallbacks {
  onSelectLevel: (packIndex: number, levelIndex: number) => void;
  onBack: () => void;
}

export function createLevelSelectScreen(
  gameManager: GameManager,
  packIndex: number,
  callbacks: LevelSelectCallbacks
): HTMLElement {
  const pack = PACKS[packIndex];
  const el = document.createElement('div');
  el.className = 'level-select-screen';

  let levelsHtml = '';
  pack.levels.forEach((_, index) => {
    const completed = gameManager.isLevelCompleted(pack.id, index);
    const perfect = gameManager.isLevelPerfect(pack.id, index);

    levelsHtml += `
      <button class="level-btn ${completed ? 'completed' : ''} ${perfect ? 'perfect' : ''}"
              data-level="${index}">
        <span class="level-num">${index + 1}</span>
        ${completed ? '<span class="level-check">&#10003;</span>' : ''}
        ${perfect ? '<span class="level-star">&#9733;</span>' : ''}
      </button>
    `;
  });

  el.innerHTML = `
    <div class="screen-header">
      <button class="btn-back" data-action="back">Back</button>
      <h2>${pack.name}</h2>
    </div>
    <div class="level-grid">${levelsHtml}</div>
  `;

  el.querySelector('[data-action="back"]')?.addEventListener('click', callbacks.onBack);
  el.querySelectorAll('.level-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const levelIndex = parseInt((btn as HTMLElement).dataset.level!, 10);
      callbacks.onSelectLevel(packIndex, levelIndex);
    });
  });

  return el;
}
