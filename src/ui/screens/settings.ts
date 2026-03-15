import { GameManager } from '../../game/state';
import { soundManager } from '../../audio/sound-manager';
import { haptics } from '../../audio/haptics';

export interface SettingsCallbacks {
  onBack: () => void;
  onHowToPlay: () => void;
  onResetProgress: () => void;
}

export function createSettingsScreen(
  gameManager: GameManager,
  callbacks: SettingsCallbacks
): HTMLElement {
  const el = document.createElement('div');
  el.className = 'settings-screen';

  el.innerHTML = `
    <div class="screen-header">
      <button class="btn-back" data-action="back">Back</button>
      <h2>Settings</h2>
    </div>
    <div class="settings-list">
      <label class="setting-row">
        <span>Sound</span>
        <input type="checkbox" class="setting-toggle" data-setting="sound"
          ${gameManager.save.settings.soundEnabled ? 'checked' : ''} />
      </label>
      <label class="setting-row">
        <span>Haptic Feedback</span>
        <input type="checkbox" class="setting-toggle" data-setting="haptics"
          ${gameManager.save.settings.hapticsEnabled ? 'checked' : ''} />
      </label>
      <button class="setting-btn" data-action="howtoplay">How to Play</button>
      <button class="setting-btn danger" data-action="reset">Reset Progress</button>
    </div>
    <div class="settings-version">v1.0.0</div>
  `;

  el.querySelector('[data-setting="sound"]')?.addEventListener('change', (e) => {
    const checked = (e.target as HTMLInputElement).checked;
    gameManager.save.settings.soundEnabled = checked;
    soundManager.setMuted(!checked);
    gameManager.persist();
  });

  el.querySelector('[data-setting="haptics"]')?.addEventListener('change', (e) => {
    const checked = (e.target as HTMLInputElement).checked;
    gameManager.save.settings.hapticsEnabled = checked;
    haptics.setEnabled(checked);
    gameManager.persist();
  });

  el.querySelector('[data-action="back"]')?.addEventListener('click', callbacks.onBack);
  el.querySelector('[data-action="howtoplay"]')?.addEventListener('click', callbacks.onHowToPlay);
  el.querySelector('[data-action="reset"]')?.addEventListener('click', () => {
    if (confirm('Reset all progress? This cannot be undone.')) {
      if (confirm('Are you sure? All levels, points, and cosmetics will be lost.')) {
        callbacks.onResetProgress();
      }
    }
  });

  return el;
}
