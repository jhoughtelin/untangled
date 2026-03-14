import gsap from 'gsap';
import { Container, Graphics } from 'pixi.js';

export function pulseAnimation(target: Container): gsap.core.Tween {
  return gsap.to(target.scale, {
    x: 1.2,
    y: 1.2,
    duration: 0.3,
    yoyo: true,
    repeat: 1,
    ease: 'power2.out',
  });
}

export function connectionMadeAnimation(
  dot1: Container,
  dot2: Container
): void {
  gsap.to(dot1.scale, {
    x: 1.3, y: 1.3,
    duration: 0.2,
    yoyo: true,
    repeat: 1,
    ease: 'back.out(2)',
  });
  gsap.to(dot2.scale, {
    x: 1.3, y: 1.3,
    duration: 0.2,
    yoyo: true,
    repeat: 1,
    ease: 'back.out(2)',
  });
}

export function levelCompleteAnimation(
  container: Container,
  screenWidth: number,
  screenHeight: number
): Promise<void> {
  return new Promise((resolve) => {
    const flash = new Graphics()
      .rect(0, 0, screenWidth, screenHeight)
      .fill({ color: 0xffffff, alpha: 0 });
    container.addChild(flash);

    gsap.to(flash, {
      alpha: 0.3,
      duration: 0.15,
      yoyo: true,
      repeat: 1,
      onComplete: () => {
        flash.destroy();
      },
    });

    gsap.to(container.scale, {
      x: 1.02,
      y: 1.02,
      duration: 0.2,
      yoyo: true,
      repeat: 1,
      ease: 'power2.out',
      onComplete: resolve,
    });
  });
}

export function confettiEffect(
  container: Container,
  screenWidth: number,
  screenHeight: number
): void {
  const colors = [0xFF4444, 0x4488FF, 0x44CC44, 0xFFCC00, 0xAA44FF, 0xFF8800];

  for (let i = 0; i < 40; i++) {
    const piece = new Graphics()
      .rect(0, 0, 8, 8)
      .fill(colors[Math.floor(Math.random() * colors.length)]);

    piece.position.set(
      screenWidth / 2 + (Math.random() - 0.5) * 100,
      screenHeight / 2
    );
    piece.rotation = Math.random() * Math.PI * 2;
    container.addChild(piece);

    gsap.to(piece, {
      x: piece.x + (Math.random() - 0.5) * screenWidth * 0.8,
      y: piece.y + (Math.random() - 0.5) * screenHeight * 0.6 - 100,
      rotation: piece.rotation + (Math.random() - 0.5) * 10,
      alpha: 0,
      duration: 1 + Math.random() * 0.5,
      ease: 'power2.out',
      onComplete: () => piece.destroy(),
    });

    gsap.to(piece, {
      y: screenHeight + 50,
      duration: 1.5 + Math.random(),
      delay: 0.3,
      ease: 'power1.in',
    });
  }
}
