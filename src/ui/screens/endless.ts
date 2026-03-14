import { GameManager } from '../../game/state';

export interface EndlessCallbacks {
  onSelectSize: (rows: number, cols: number) => void;
  onBack: () => void;
}

export function createEndlessScreen(
  gameManager: GameManager,
  callbacks: EndlessCallbacks
): HTMLElement {
  const el = document.createElement('div');
  el.className = 'endless-screen';

  const sizes = [
    { rows: 5, cols: 5, label: '5x5', desc: 'Easy' },
    { rows: 6, cols: 6, label: '6x6', desc: 'Medium' },
    { rows: 7, cols: 7, label: '7x7', desc: 'Hard' },
    { rows: 8, cols: 8, label: '8x8', desc: 'Expert' },
    { rows: 9, cols: 9, label: '9x9', desc: 'Master' },
  ];

  let sizesHtml = '';
  for (const size of sizes) {
    const best = gameManager.save.endlessBestStreak[size.label] ?? 0;
    sizesHtml += `
      <button class="size-card" data-rows="${size.rows}" data-cols="${size.cols}">
        <div class="size-label">${size.label}</div>
        <div class="size-desc">${size.desc}</div>
        <div class="size-best">Best streak: ${best}</div>
      </button>
    `;
  }

  el.innerHTML = `
    <div class="screen-header">
      <button class="btn-back" data-action="back">Back</button>
      <h2>Endless Mode</h2>
    </div>
    <div class="size-list">${sizesHtml}</div>
  `;

  el.querySelector('[data-action="back"]')?.addEventListener('click', callbacks.onBack);
  el.querySelectorAll('.size-card').forEach((card) => {
    card.addEventListener('click', () => {
      const rows = parseInt((card as HTMLElement).dataset.rows!, 10);
      const cols = parseInt((card as HTMLElement).dataset.cols!, 10);
      callbacks.onSelectSize(rows, cols);
    });
  });

  return el;
}
