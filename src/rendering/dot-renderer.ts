import { Graphics, Container } from 'pixi.js';
import { GAME_COLORS } from '../data/colors';

export type DotStyle = 'classic' | 'gem' | 'star' | 'flower' | 'neon';

export function createDot(
  colorId: number,
  x: number,
  y: number,
  radius: number,
  style: DotStyle = 'classic'
): Container {
  const container = new Container();
  container.position.set(x, y);
  const color = GAME_COLORS[colorId].hex;

  switch (style) {
    case 'gem': drawGemDot(container, color, radius); break;
    case 'star': drawStarDot(container, color, radius); break;
    case 'flower': drawFlowerDot(container, color, radius); break;
    case 'neon': drawNeonDot(container, color, radius); break;
    default: drawClassicDot(container, color, radius); break;
  }
  return container;
}

function drawClassicDot(c: Container, color: string, r: number): void {
  c.addChild(new Graphics().circle(0, 0, r * 1.3).fill({ color, alpha: 0.2 }));
  c.addChild(new Graphics().circle(0, 0, r).fill(color));
  c.addChild(new Graphics().circle(-r * 0.2, -r * 0.2, r * 0.35).fill({ color: 0xffffff, alpha: 0.3 }));
}

function drawGemDot(c: Container, color: string, r: number): void {
  c.addChild(new Graphics().circle(0, 0, r * 1.2).fill({ color, alpha: 0.15 }));
  const gem = new Graphics();
  for (let i = 0; i <= 6; i++) {
    const angle = (i * 2 * Math.PI) / 6;
    i === 0 ? gem.moveTo(r * Math.cos(angle), r * Math.sin(angle))
            : gem.lineTo(r * Math.cos(angle), r * Math.sin(angle));
  }
  gem.fill(color);
  c.addChild(gem);
  const h = new Graphics();
  h.moveTo(-r * 0.1, -r * 0.5);
  h.lineTo(r * 0.3, -r * 0.2);
  h.lineTo(0, r * 0.1);
  h.fill({ color: 0xffffff, alpha: 0.35 });
  c.addChild(h);
}

function drawStarDot(c: Container, color: string, r: number): void {
  c.addChild(new Graphics().circle(0, 0, r * 1.3).fill({ color, alpha: 0.2 }));
  const star = new Graphics();
  const innerR = r * 0.45;
  star.moveTo(0, -r);
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : innerR;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    star.lineTo(rad * Math.cos(angle), rad * Math.sin(angle));
  }
  star.closePath().fill(color);
  c.addChild(star);
}

function drawFlowerDot(c: Container, color: string, r: number): void {
  c.addChild(new Graphics().circle(0, 0, r * 1.3).fill({ color, alpha: 0.15 }));
  for (let i = 0; i < 6; i++) {
    const angle = (i * 2 * Math.PI) / 6;
    c.addChild(new Graphics().circle(Math.cos(angle) * r * 0.5, Math.sin(angle) * r * 0.5, r * 0.5).fill({ color, alpha: 0.8 }));
  }
  c.addChild(new Graphics().circle(0, 0, r * 0.35).fill(color));
}

function drawNeonDot(c: Container, color: string, r: number): void {
  c.addChild(new Graphics().circle(0, 0, r * 1.5).fill({ color, alpha: 0.1 }));
  c.addChild(new Graphics().circle(0, 0, r * 1.1).fill({ color, alpha: 0.15 }));
  c.addChild(new Graphics().circle(0, 0, r).stroke({ width: r * 0.25, color, alpha: 0.9 }));
}
