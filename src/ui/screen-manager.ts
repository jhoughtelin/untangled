export type ScreenId = 'home' | 'pack-select' | 'level-select' | 'level-complete' | 'shop' | 'gameplay';

export class ScreenManager {
  private overlay: HTMLElement;
  private currentScreen: ScreenId = 'home';
  private screens: Map<ScreenId, HTMLElement> = new Map();

  constructor() {
    this.overlay = document.getElementById('ui-overlay')!;
  }

  show(screenId: ScreenId, content: HTMLElement): void {
    const current = this.screens.get(this.currentScreen);
    if (current) {
      current.classList.add('screen-exit');
      setTimeout(() => current.remove(), 300);
    }

    content.classList.add('screen', 'screen-enter');
    content.dataset.screen = screenId;
    this.overlay.appendChild(content);
    this.screens.set(screenId, content);
    this.currentScreen = screenId;

    requestAnimationFrame(() => {
      content.classList.remove('screen-enter');
      content.classList.add('screen-active');
    });
  }

  hideAll(): void {
    this.overlay.innerHTML = '';
    this.screens.clear();
  }

  getCurrent(): ScreenId {
    return this.currentScreen;
  }
}
