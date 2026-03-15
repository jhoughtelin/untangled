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

export type EffectStyle = 'confetti' | 'fireworks' | 'ripple' | 'sparkle';

export function playCompletionEffect(
  container: Container,
  screenWidth: number,
  screenHeight: number,
  style: EffectStyle = 'confetti'
): void {
  switch (style) {
    case 'fireworks': fireworksEffect(container, screenWidth, screenHeight); break;
    case 'ripple': rippleEffect(container, screenWidth, screenHeight); break;
    case 'sparkle': sparkleEffect(container, screenWidth, screenHeight); break;
    default: confettiEffect(container, screenWidth, screenHeight); break;
  }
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

function fireworksEffect(container: Container, sw: number, sh: number): void {
  const colors = [0xFF4444, 0x4488FF, 0x44CC44, 0xFFCC00, 0xAA44FF, 0xFF8800];
  // 3 burst points
  for (let b = 0; b < 3; b++) {
    const cx = sw * (0.25 + b * 0.25);
    const cy = sh * 0.4;
    setTimeout(() => {
      for (let i = 0; i < 15; i++) {
        const angle = (i / 15) * Math.PI * 2;
        const piece = new Graphics()
          .circle(0, 0, 4)
          .fill(colors[Math.floor(Math.random() * colors.length)]);
        piece.position.set(cx, cy);
        container.addChild(piece);
        const dist = 80 + Math.random() * 60;
        gsap.to(piece, {
          x: cx + Math.cos(angle) * dist,
          y: cy + Math.sin(angle) * dist,
          alpha: 0,
          duration: 0.8 + Math.random() * 0.3,
          ease: 'power2.out',
          onComplete: () => piece.destroy(),
        });
      }
    }, b * 200);
  }
}

function rippleEffect(container: Container, sw: number, sh: number): void {
  const cx = sw / 2;
  const cy = sh / 2;
  for (let i = 0; i < 4; i++) {
    setTimeout(() => {
      const ring = new Graphics()
        .circle(0, 0, 10)
        .stroke({ width: 3, color: '#667eea', alpha: 0.6 });
      ring.position.set(cx, cy);
      container.addChild(ring);
      gsap.to(ring.scale, {
        x: 15, y: 15,
        duration: 1,
        ease: 'power2.out',
      });
      gsap.to(ring, {
        alpha: 0,
        duration: 1,
        onComplete: () => ring.destroy(),
      });
    }, i * 150);
  }
}

function sparkleEffect(container: Container, sw: number, sh: number): void {
  for (let i = 0; i < 30; i++) {
    setTimeout(() => {
      const sparkle = new Graphics()
        .circle(0, 0, 2 + Math.random() * 3)
        .fill({ color: 0xffffff, alpha: 0.9 });
      sparkle.position.set(Math.random() * sw, Math.random() * sh);
      container.addChild(sparkle);
      gsap.to(sparkle.scale, {
        x: 2, y: 2,
        duration: 0.3,
        yoyo: true,
        repeat: 1,
      });
      gsap.to(sparkle, {
        alpha: 0,
        duration: 0.8,
        delay: 0.3,
        onComplete: () => sparkle.destroy(),
      });
    }, Math.random() * 500);
  }
}
