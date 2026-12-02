/** A point in continuous board-cell units (row grows down, col grows right). */
export interface CellPoint {
  row: number;
  col: number;
}

/** A point in Three.js world units (x grows right, y grows UP). */
export interface WorldPoint {
  x: number;
  y: number;
}

/** Orthographic camera bounds in world units. */
export interface CameraBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * Converts between screen pixels, board cells, and Three.js world units.
 *
 * World convention: one cell is one world unit, `x = col`, `y = -row`
 * (Three.js y points up, board rows grow downward). The board's top-left
 * corner is the world origin. The board is letterboxed (never stretched)
 * inside the canvas, so cells always stay square.
 *
 * It holds no engine state: it is pure geometry.
 */
export class GridMapper {
  readonly rows: number;
  readonly cols: number;
  readonly padding: number;
  private scale = 1;
  private offsetX = 0;
  private offsetY = 0;
  private widthPx = 1;
  private heightPx = 1;

  /**
   * @param rows - Board rows.
   * @param cols - Board columns.
   * @param padding - Extra margin (in cells) kept visible around the board,
   *   used for the exit road and drive-off animation.
   */
  constructor(rows: number, cols: number, padding: number) {
    this.rows = rows;
    this.cols = cols;
    this.padding = padding;
    this.resize(1, 1);
  }

  /**
   * Fits the padded board inside a canvas of the given pixel size.
   *
   * @param widthPx - Canvas CSS width in pixels.
   * @param heightPx - Canvas CSS height in pixels.
   */
  resize(widthPx: number, heightPx: number): void {
    this.widthPx = Math.max(1, widthPx);
    this.heightPx = Math.max(1, heightPx);
    const viewCols = this.cols + 2 * this.padding;
    const viewRows = this.rows + 2 * this.padding;
    // The smaller ratio guarantees the whole padded board fits on both axes.
    this.scale = Math.min(this.widthPx / viewCols, this.heightPx / viewRows);
    // Pixel position of the board's top-left corner (centres the board).
    this.offsetX = (this.widthPx - this.cols * this.scale) / 2;
    this.offsetY = (this.heightPx - this.rows * this.scale) / 2;
  }

  /** @returns Pixels per cell at the current size. */
  get pixelsPerCell(): number {
    return this.scale;
  }

  /**
   * Computes orthographic camera bounds that show the board exactly where
   * {@link GridMapper.clientToCell} expects it.
   *
   * @returns Bounds in world units (top > bottom because y points up).
   */
  getCameraBounds(): CameraBounds {
    return {
      left: -this.offsetX / this.scale,
      right: (this.widthPx - this.offsetX) / this.scale,
      top: this.offsetY / this.scale,
      bottom: -(this.heightPx - this.offsetY) / this.scale,
    };
  }

  /**
   * Maps a pointer position to continuous cell coordinates.
   *
   * @param localX - Pixels from the canvas's left edge.
   * @param localY - Pixels from the canvas's top edge.
   * @returns Cell coordinates; may lie outside the board.
   */
  pixelToCell(localX: number, localY: number): CellPoint {
    return {
      col: (localX - this.offsetX) / this.scale,
      row: (localY - this.offsetY) / this.scale,
    };
  }

  /**
   * Maps a viewport (client) position to continuous cell coordinates.
   *
   * @param clientX - Pointer clientX.
   * @param clientY - Pointer clientY.
   * @param rect - The canvas's bounding client rectangle.
   * @returns Cell coordinates; may lie outside the board.
   */
  clientToCell(clientX: number, clientY: number, rect: Pick<DOMRect, "left" | "top">): CellPoint {
    return this.pixelToCell(clientX - rect.left, clientY - rect.top);
  }

  /**
   * Converts a cell-unit point to world units (flips the y axis).
   *
   * @param point - Point in cell units.
   * @returns The same location in world units.
   */
  cellToWorld(point: CellPoint): WorldPoint {
    return { x: point.col, y: -point.row };
  }
}
