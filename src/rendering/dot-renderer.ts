import { Graphics, Container } from 'pixi.js';
import { GAME_COLORS } from '../data/colors';

export function createDot(
  colorId: number,
  x: number,
  y: number,
  radius: number
): Container {
  const container = new Container();
  container.position.set(x, y);

  // Outer glow
  const glow = new Graphics()
    .circle(0, 0, radius * 1.3)
    .fill({ color: GAME_COLORS[colorId].hex, alpha: 0.2 });
  container.addChild(glow);

  // Main dot
  const dot = new Graphics()
    .circle(0, 0, radius)
    .fill(GAME_COLORS[colorId].hex);
  container.addChild(dot);

  // Inner highlight
  const highlight = new Graphics()
    .circle(-radius * 0.2, -radius * 0.2, radius * 0.35)
    .fill({ color: 0xffffff, alpha: 0.3 });
  container.addChild(highlight);

  return container;
}
