import { PACKS } from '../../data/packs';
import { GameManager } from '../../game/state';

export interface PackSelectCallbacks {
  onSelectPack: (packIndex: number) => void;
  onBack: () => void;
}

export function createPackSelectScreen(
  gameManager: GameManager,
  callbacks: PackSelectCallbacks
): HTMLElement {
  const el = document.createElement('div');
  el.className = 'pack-select-screen';

  let packsHtml = '';
  PACKS.forEach((pack, index) => {
    const unlocked = gameManager.isPackUnlocked(index);
    let completed = 0;
    for (let i = 0; i < pack.levels.length; i++) {
      if (gameManager.isLevelCompleted(pack.id, i)) completed++;
    }
    const pct = Math.round((completed / pack.levels.length) * 100);

    packsHtml += `
      <button class="pack-card ${unlocked ? '' : 'locked'}" data-pack="${index}" ${unlocked ? '' : 'disabled'}>
        <div class="pack-name">${pack.name}</div>
        <div class="pack-desc">${pack.description}</div>
        <div class="pack-progress">
          <div class="progress-bar">
            <div class="progress-fill" style="width: ${pct}%"></div>
          </div>
          <span>${completed}/${pack.levels.length}</span>
        </div>
        ${!unlocked ? '<div class="pack-lock">Locked</div>' : ''}
      </button>
    `;
  });

  el.innerHTML = `
    <div class="screen-header">
      <button class="btn-back" data-action="back">Back</button>
      <h2>Level Packs</h2>
    </div>
    <div class="pack-list">${packsHtml}</div>
  `;

  el.querySelector('[data-action="back"]')?.addEventListener('click', callbacks.onBack);
  el.querySelectorAll('.pack-card:not(.locked)').forEach((card) => {
    card.addEventListener('click', () => {
      const packIndex = parseInt((card as HTMLElement).dataset.pack!, 10);
      callbacks.onSelectPack(packIndex);
    });
  });

  return el;
}
