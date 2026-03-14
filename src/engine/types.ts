export interface Position {
  row: number;
  col: number;
}

export interface CellState {
  /** Color ID of dot placed here, or null */
  dot: number | null;
  /** Color ID of path passing through, or null */
  pathColor: number | null;
  /** Is this cell a wall? */
  wall: boolean;
}

export interface PuzzleDefinition {
  rows: number;
  cols: number;
  /** Array of dot pairs: [colorId, pos1, pos2] */
  dots: Array<[number, Position, Position]>;
  /** Wall positions */
  walls: Position[];
  /** Does this puzzle require filling all cells? */
  requireFill: boolean;
}

export interface PathSegment {
  colorId: number;
  cells: Position[];
}

export interface GameState {
  puzzle: PuzzleDefinition;
  grid: CellState[][];
  paths: Map<number, Position[]>;
  /** Track if player has undone/redrawn any path */
  hasUndone: boolean;
  /** Number of moves (path draw actions) */
  moveCount: number;
  /** Start time in ms */
  startTime: number;
}
