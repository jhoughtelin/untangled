import { Graphics } from 'pixi.js';
import { Position } from '../engine/types';
import { GAME_COLORS } from '../data/colors';

export type LineStyle = 'solid' | 'glow' | 'dashed' | 'rainbow' | 'dotted';

export function drawPath(
  graphics: Graphics,
  cells: Position[],
  colorId: number,
  cellSize: number,
  gridOffsetX: number,
  gridOffsetY: number,
  style: LineStyle = 'solid'
): void {
  if (cells.length < 2) return;

  const color = GAME_COLORS[colorId].hex;
  const points = cells.map((c) => ({
    x: gridOffsetX + c.col * cellSize + cellSize / 2,
    y: gridOffsetY + c.row * cellSize + cellSize / 2,
  }));

  switch (style) {
    case 'glow': drawGlowPath(graphics, points, color, cellSize); break;
    case 'dashed': drawDashedPath(graphics, points, color, cellSize); break;
    case 'rainbow': drawRainbowPath(graphics, points, cellSize); break;
    case 'dotted': drawDottedPath(graphics, points, color, cellSize); break;
    default: drawSolidPath(graphics, points, color, cellSize); break;
  }
}

function drawSolidPath(g: Graphics, pts: Array<{x:number;y:number}>, color: string, cs: number): void {
  g.setStrokeStyle({ width: cs * 0.4, color, alpha: 0.8, cap: 'round', join: 'round' });
  g.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
  g.stroke();
}

function drawGlowPath(g: Graphics, pts: Array<{x:number;y:number}>, color: string, cs: number): void {
  // Wider glow behind
  g.setStrokeStyle({ width: cs * 0.6, color, alpha: 0.2, cap: 'round', join: 'round' });
  g.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
  g.stroke();
  // Main line on top
  drawSolidPath(g, pts, color, cs);
}

function drawDashedPath(g: Graphics, pts: Array<{x:number;y:number}>, color: string, cs: number): void {
  const dashLen = cs * 0.3;
  const gapLen = cs * 0.15;
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i+1].x - pts[i].x;
    const dy = pts[i+1].y - pts[i].y;
    const len = Math.sqrt(dx*dx + dy*dy);
    const nx = dx/len, ny = dy/len;
    let pos = 0;
    let drawing = true;
    while (pos < len) {
      const segLen = drawing ? dashLen : gapLen;
      const end = Math.min(pos + segLen, len);
      if (drawing) {
        g.setStrokeStyle({ width: cs * 0.35, color, alpha: 0.8, cap: 'round' });
        g.moveTo(pts[i].x + nx*pos, pts[i].y + ny*pos);
        g.lineTo(pts[i].x + nx*end, pts[i].y + ny*end);
        g.stroke();
      }
      pos = end;
      drawing = !drawing;
    }
  }
}

function drawRainbowPath(g: Graphics, pts: Array<{x:number;y:number}>, cs: number): void {
  const colors = ['#FF0000','#FF8800','#FFFF00','#00CC00','#0088FF','#8800FF'];
  for (let i = 0; i < pts.length - 1; i++) {
    g.setStrokeStyle({ width: cs * 0.4, color: colors[i % colors.length], alpha: 0.85, cap: 'round', join: 'round' });
    g.moveTo(pts[i].x, pts[i].y);
    g.lineTo(pts[i+1].x, pts[i+1].y);
    g.stroke();
  }
}

function drawDottedPath(g: Graphics, pts: Array<{x:number;y:number}>, color: string, cs: number): void {
  for (const p of pts) g.circle(p.x, p.y, cs * 0.12).fill({ color, alpha: 0.85 });
  g.setStrokeStyle({ width: cs * 0.12, color, alpha: 0.4, cap: 'round', join: 'round' });
  g.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
  g.stroke();
}
