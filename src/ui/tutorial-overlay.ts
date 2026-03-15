import gsap from 'gsap';

export interface TutorialStep {
  message: string;
  showHand?: { fromRow: number; fromCol: number; toRow: number; toCol: number };
}

export function createTutorialOverlay(
  step: TutorialStep,
  cellSize: number,
  gridOffsetX: number,
  gridOffsetY: number,
  onDismiss: () => void
): HTMLElement {
  const el = document.createElement('div');
  el.className = 'tutorial-overlay';

  el.innerHTML = `<div class="tutorial-message">${step.message}</div>`;

  if (step.showHand) {
    const hand = document.createElement('div');
    hand.className = 'tutorial-hand';
    hand.innerHTML = '&#9757;';
    const startX = gridOffsetX + step.showHand.fromCol * cellSize + cellSize / 2;
    const startY = gridOffsetY + step.showHand.fromRow * cellSize + cellSize / 2;
    const endX = gridOffsetX + step.showHand.toCol * cellSize + cellSize / 2;
    const endY = gridOffsetY + step.showHand.toRow * cellSize + cellSize / 2;

    hand.style.left = `${startX}px`;
    hand.style.top = `${startY}px`;
    el.appendChild(hand);

    gsap.to(hand, {
      left: endX,
      top: endY,
      duration: 1.5,
      ease: 'power2.inOut',
      repeat: 2,
      repeatDelay: 0.5,
      onComplete: () => {
        gsap.to(hand, { opacity: 0, duration: 0.3 });
      },
    });
  }

  el.addEventListener('click', () => {
    gsap.to(el, {
      opacity: 0,
      duration: 0.3,
      onComplete: () => {
        el.remove();
        onDismiss();
      },
    });
  });

  return el;
}
