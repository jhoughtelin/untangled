import { Application, Container, Graphics } from 'pixi.js';
import gsap from 'gsap';
import { GameState, Position, PuzzleDefinition } from '../engine/types';
import {
  createGameState,
  startPath,
  extendPath,
  isLevelComplete,
} from '../engine/puzzle-state';
import { solvePuzzle } from '../engine/solver';
import { createDot, DotStyle } from './dot-renderer';
import { drawPath, LineStyle } from './line-renderer';
import { levelCompleteAnimation, playCompletionEffect, EffectStyle } from './animations';

export class GameScene {
  private app: Application;
  private container: Container;
  private gridGraphics: Graphics;
  private pathGraphics: Graphics;
  private dotsContainer: Container;
  private state: GameState;
  private cellSize: number = 0;
  private gridOffsetX: number = 0;
  private gridOffsetY: number = 0;
  private activeColor: number | null = null;
  private onComplete: (() => void) | null = null;
  private pulsePhase = 0;
  private dotStyle: DotStyle = 'classic';
  private lineStyle: LineStyle = 'solid';
  private backgroundStyle: string = 'default';
  private effectStyle: string = 'confetti';

  constructor(app: Application) {
    this.app = app;
    this.container = new Container();
    this.gridGraphics = new Graphics();
    this.pathGraphics = new Graphics();
    this.dotsContainer = new Container();

    this.container.addChild(this.gridGraphics);
    this.container.addChild(this.pathGraphics);
    this.container.addChild(this.dotsContainer);

    this.state = createGameState({
      rows: 5, cols: 5, dots: [], walls: [], requireFill: false,
    });

    this.setupInput();

    this.app.ticker.add(() => {
      this.pulsePhase += 0.04;
      const glowScale = 1 + Math.sin(this.pulsePhase) * 0.08;
      // Apply pulse to all dot containers (the first child is the outer glow)
      for (const dotContainer of this.dotsContainer.children) {
        const glow = dotContainer.children[0];
        if (glow) {
          glow.scale.set(glowScale);
        }
      }
    });
  }

  getContainer(): Container {
    return this.container;
  }

  setCosmetics(dot: DotStyle, line: LineStyle, bg: string, effect: string): void {
    this.dotStyle = dot;
    this.lineStyle = line;
    this.backgroundStyle = bg;
    this.effectStyle = effect;
  }

  private getBackgroundColors(): { bg: string; grid: string; cell: string; wallCell: string } {
    switch (this.backgroundStyle) {
      case 'dark': return { bg: '#0a0a0a', grid: '#1a1a1a', cell: '#111111', wallCell: '#000000' };
      case 'paper': return { bg: '#f5f0e8', grid: '#c4b99a', cell: '#ede6d6', wallCell: '#d4cbb8' };
      case 'chalk': return { bg: '#2d5a27', grid: '#4a7a44', cell: '#336630', wallCell: '#1a3a16' };
      case 'galaxy': return { bg: '#0d0221', grid: '#1a0a3a', cell: '#120530', wallCell: '#08011a' };
      default: return { bg: '#1a1a2e', grid: '#2a2a4e', cell: '#16213e', wallCell: '#0a0a1a' };
    }
  }

  loadPuzzle(puzzle: PuzzleDefinition, onComplete: () => void): void {
    this.state = createGameState(puzzle);
    this.onComplete = onComplete;
    this.activeColor = null;
    this.calculateLayout();
    this.render();
  }

  private calculateLayout(): void {
    const { rows, cols } = this.state.puzzle;
    const screenW = this.app.screen.width;
    const screenH = this.app.screen.height;

    const padding = 40;
    const availW = screenW - padding * 2;
    const availH = screenH - padding * 2 - 120;

    this.cellSize = Math.floor(Math.min(availW / cols, availH / rows));
    this.cellSize = Math.max(this.cellSize, 44);

    const gridW = this.cellSize * cols;
    const gridH = this.cellSize * rows;

    this.gridOffsetX = Math.floor((screenW - gridW) / 2);
    this.gridOffsetY = Math.floor((screenH - gridH) / 2) + 30;
  }

  private render(): void {
    this.renderGrid();
    this.renderDots();
    this.renderPaths();
  }

  private renderGrid(): void {
    const { rows, cols } = this.state.puzzle;
    const g = this.gridGraphics;
    g.clear();
    const colors = this.getBackgroundColors();

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = this.gridOffsetX + c * this.cellSize;
        const y = this.gridOffsetY + r * this.cellSize;
        const cell = this.state.grid[r][c];

        if (cell.wall) {
          g.rect(x + 1, y + 1, this.cellSize - 2, this.cellSize - 2)
            .fill({ color: colors.wallCell, alpha: 0.8 });
        } else {
          g.rect(x + 1, y + 1, this.cellSize - 2, this.cellSize - 2)
            .fill({ color: colors.cell, alpha: 0.6 });
        }
      }
    }

    g.setStrokeStyle({ width: 1, color: colors.grid, alpha: 0.5 });
    for (let r = 0; r <= rows; r++) {
      const y = this.gridOffsetY + r * this.cellSize;
      g.moveTo(this.gridOffsetX, y);
      g.lineTo(this.gridOffsetX + cols * this.cellSize, y);
    }
    for (let c = 0; c <= cols; c++) {
      const x = this.gridOffsetX + c * this.cellSize;
      g.moveTo(x, this.gridOffsetY);
      g.lineTo(x, this.gridOffsetY + rows * this.cellSize);
    }
    g.stroke();

    const borderPad = 4;
    g.setStrokeStyle({ width: 2, color: '#667eea', alpha: 0.2 });
    g.roundRect(
      this.gridOffsetX - borderPad,
      this.gridOffsetY - borderPad,
      cols * this.cellSize + borderPad * 2,
      rows * this.cellSize + borderPad * 2,
      8
    );
    g.stroke();
  }

  private renderDots(): void {
    this.dotsContainer.removeChildren();

    const dotRadius = this.cellSize * 0.3;

    for (const [colorId, pos1, pos2] of this.state.puzzle.dots) {
      const dot1 = createDot(
        colorId,
        this.gridOffsetX + pos1.col * this.cellSize + this.cellSize / 2,
        this.gridOffsetY + pos1.row * this.cellSize + this.cellSize / 2,
        dotRadius,
        this.dotStyle
      );
      const dot2 = createDot(
        colorId,
        this.gridOffsetX + pos2.col * this.cellSize + this.cellSize / 2,
        this.gridOffsetY + pos2.row * this.cellSize + this.cellSize / 2,
        dotRadius,
        this.dotStyle
      );

      this.dotsContainer.addChild(dot1);
      this.dotsContainer.addChild(dot2);
    }

    const dotContainers = this.dotsContainer.children;
    for (let i = 0; i < dotContainers.length; i++) {
      const dot = dotContainers[i];
      dot.scale.set(0);
      gsap.to(dot.scale, {
        x: 1, y: 1,
        duration: 0.3,
        delay: i * 0.05,
        ease: 'back.out(2)',
      });
    }
  }

  private renderPaths(): void {
    this.pathGraphics.clear();

    for (const [colorId, cells] of this.state.paths) {
      drawPath(
        this.pathGraphics,
        cells,
        colorId,
        this.cellSize,
        this.gridOffsetX,
        this.gridOffsetY,
        this.lineStyle
      );
    }
  }

  private screenToGrid(screenX: number, screenY: number): Position | null {
    const col = Math.floor((screenX - this.gridOffsetX) / this.cellSize);
    const row = Math.floor((screenY - this.gridOffsetY) / this.cellSize);

    if (
      row < 0 || row >= this.state.puzzle.rows ||
      col < 0 || col >= this.state.puzzle.cols
    ) {
      return null;
    }

    return { row, col };
  }

  private setupInput(): void {
    this.app.stage.eventMode = 'static';
    this.app.stage.hitArea = this.app.screen;

    this.app.stage.on('pointerdown', (e) => {
      const pos = this.screenToGrid(e.globalX, e.globalY);
      if (!pos) return;

      const cell = this.state.grid[pos.row][pos.col];

      if (cell.dot !== null) {
        this.activeColor = cell.dot;
        startPath(this.state, pos);
        this.renderPaths();
      } else if (cell.pathColor !== null) {
        this.activeColor = cell.pathColor;
        const path = this.state.paths.get(cell.pathColor);
        if (path) {
          const idx = path.findIndex((p) => p.row === pos.row && p.col === pos.col);
          if (idx >= 0) {
            const removed = path.splice(idx + 1);
            for (const r of removed) {
              const c = this.state.grid[r.row][r.col];
              if (c.dot !== cell.pathColor) {
                c.pathColor = null;
              }
            }
          }
        }
        this.renderPaths();
      }
    });

    this.app.stage.on('pointermove', (e) => {
      if (this.activeColor === null) return;

      const pos = this.screenToGrid(e.globalX, e.globalY);
      if (!pos) return;

      const extended = extendPath(this.state, this.activeColor, pos);
      if (extended) {
        this.renderPaths();
      }
    });

    this.app.stage.on('pointerup', () => {
      this.activeColor = null;
      if (isLevelComplete(this.state)) {
        levelCompleteAnimation(this.container, this.app.screen.width, this.app.screen.height)
          .then(() => {
            playCompletionEffect(this.app.stage, this.app.screen.width, this.app.screen.height, this.effectStyle as EffectStyle);
            setTimeout(() => this.onComplete?.(), 800);
          });
      }
    });

    this.app.stage.on('pointerupoutside', () => {
      this.activeColor = null;
    });
  }

  applyHint(): boolean {
    const result = solvePuzzle(this.state.puzzle);
    if (!result.solvable) return false;

    for (const [colorId, solutionPath] of result.paths) {
      const dotDef = this.state.puzzle.dots.find(([c]) => c === colorId);
      if (!dotDef) continue;
      const [, pos1, pos2] = dotDef;

      const currentPath = this.state.paths.get(colorId);
      const isConnected = currentPath && currentPath.length >= 2 &&
        ((currentPath[0].row === pos1.row && currentPath[0].col === pos1.col &&
          currentPath[currentPath.length-1].row === pos2.row && currentPath[currentPath.length-1].col === pos2.col) ||
         (currentPath[0].row === pos2.row && currentPath[0].col === pos2.col &&
          currentPath[currentPath.length-1].row === pos1.row && currentPath[currentPath.length-1].col === pos1.col));

      if (!isConnected) {
        // Clear existing path for this color
        if (currentPath) {
          for (const pos of currentPath) {
            if (this.state.grid[pos.row][pos.col].dot !== colorId) {
              this.state.grid[pos.row][pos.col].pathColor = null;
            }
          }
        }
        // Set the solution path
        this.state.paths.set(colorId, [...solutionPath]);
        for (const pos of solutionPath) {
          this.state.grid[pos.row][pos.col].pathColor = colorId;
        }
        this.state.hasUndone = true;
        this.renderPaths();
        return true;
      }
    }
    return false;
  }

  getState(): GameState {
    return this.state;
  }

  resize(): void {
    this.calculateLayout();
    this.render();
  }

  destroy(): void {
    this.container.destroy({ children: true });
  }
}
