import { Graphics } from 'pixi.js';
import { Position } from '../engine/types';
import { GAME_COLORS } from '../data/colors';

export function drawPath(
  graphics: Graphics,
  cells: Position[],
  colorId: number,
  cellSize: number,
  gridOffsetX: number,
  gridOffsetY: number
): void {
  if (cells.length < 2) return;

  const color = GAME_COLORS[colorId].hex;

  graphics
    .setStrokeStyle({
      width: cellSize * 0.4,
      color,
      alpha: 0.8,
      cap: 'round',
      join: 'round',
    });

  const startX = gridOffsetX + cells[0].col * cellSize + cellSize / 2;
  const startY = gridOffsetY + cells[0].row * cellSize + cellSize / 2;

  graphics.moveTo(startX, startY);

  for (let i = 1; i < cells.length; i++) {
    const x = gridOffsetX + cells[i].col * cellSize + cellSize / 2;
    const y = gridOffsetY + cells[i].row * cellSize + cellSize / 2;
    graphics.lineTo(x, y);
  }

  graphics.stroke();
}
