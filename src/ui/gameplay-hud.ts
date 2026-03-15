export interface GameplayHudCallbacks {
  onBack: () => void;
  onHint: () => void;
}

export function createGameplayHud(
  points: number,
  hintCost: number,
  callbacks: GameplayHudCallbacks
): { element: HTMLElement; getElapsedMs: () => number; destroy: () => void } {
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
  const startTime = Date.now();
  let pausedDuration = 0;
  let pauseStart = 0;

  const interval = setInterval(() => {
    const elapsed = Date.now() - startTime - pausedDuration;
    const secs = Math.floor(elapsed / 1000);
    const mins = Math.floor(secs / 60);
    timerEl.textContent = `${mins}:${String(secs % 60).padStart(2, '0')}`;
  }, 200);

  const onVisChange = () => {
    if (document.hidden) {
      pauseStart = Date.now();
    } else if (pauseStart) {
      pausedDuration += Date.now() - pauseStart;
      pauseStart = 0;
    }
  };
  document.addEventListener('visibilitychange', onVisChange);

  // Back button with confirmation
  el.querySelector('[data-action="back"]')?.addEventListener('click', () => {
    const confirm = document.createElement('div');
    confirm.className = 'leave-confirm';
    confirm.innerHTML = `
      <div class="leave-dialog">
        <p>Leave puzzle? Progress will be lost.</p>
        <div class="leave-buttons">
          <button class="btn btn-secondary" data-action="stay">Stay</button>
          <button class="btn btn-primary" data-action="leave">Leave</button>
        </div>
      </div>
    `;
    confirm.querySelector('[data-action="stay"]')?.addEventListener('click', () => confirm.remove());
    confirm.querySelector('[data-action="leave"]')?.addEventListener('click', () => {
      confirm.remove();
      callbacks.onBack();
    });
    document.getElementById('ui-overlay')?.appendChild(confirm);
  });

  el.querySelector('[data-action="hint"]')?.addEventListener('click', () => {
    if (points >= hintCost) callbacks.onHint();
  });

  return {
    element: el,
    getElapsedMs: () => Date.now() - startTime - pausedDuration,
    destroy: () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisChange);
      el.remove();
    },
  };
}
