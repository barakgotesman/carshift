import * as THREE from "three";
import { GridMapper } from "./GridMapper";

/** Margin (in cells) kept visible around the board for the exit road. */
export const BOARD_PADDING = 0.55;
/** Upper bound on device pixel ratio, to protect mid-range mobile GPUs. */
const MAX_PIXEL_RATIO = 2;

/**
 * Owns the Three.js scene, orthographic camera, WebGL renderer and canvas.
 *
 * The camera looks straight down at the board and is never rotated or
 * given perspective. Frames are drawn on demand (see {@link requestRender})
 * rather than in a permanent loop, so an idle board costs no GPU time.
 */
export class BoardScene {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);
  readonly renderer: THREE.WebGLRenderer;
  readonly mapper: GridMapper;
  readonly canvas: HTMLCanvasElement;

  private readonly container: HTMLElement;
  private readonly resizeObserver: ResizeObserver;
  private frameHandle = 0;
  private disposed = false;
  private readonly onContextLost = (event: Event): void => {
    // Allow the browser to restore the context instead of staying blank.
    event.preventDefault();
  };
  private readonly onContextRestored = (): void => {
    this.requestRender();
  };

  /**
   * @param container - Element the canvas fills (sized by CSS).
   * @param rows - Board rows.
   * @param cols - Board columns.
   * @throws Error if WebGL is unavailable (callers show a fallback message).
   */
  constructor(container: HTMLElement, rows: number, cols: number) {
    this.container = container;
    this.mapper = new GridMapper(rows, cols, BOARD_PADDING);
    // Throws when WebGL cannot be created; nothing has been attached yet.
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.canvas = this.renderer.domElement;
    this.canvas.style.display = "block";
    this.canvas.style.width = "100%";
    this.canvas.style.height = "100%";
    // The canvas is the drag surface: stop the browser scrolling/zooming on it
    // while leaving normal page scrolling everywhere else.
    this.canvas.style.touchAction = "none";
    this.canvas.addEventListener("webglcontextlost", this.onContextLost);
    this.canvas.addEventListener("webglcontextrestored", this.onContextRestored);
    container.appendChild(this.canvas);

    // Straight-down view: camera sits above the board plane, looking along -z.
    this.camera.position.set(0, 0, 10);
    this.camera.lookAt(0, 0, 0);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
  }

  /** Schedules at most one redraw on the next animation frame. */
  requestRender = (): void => {
    if (this.frameHandle || this.disposed) return;
    this.frameHandle = requestAnimationFrame(() => {
      this.frameHandle = 0;
      if (!this.disposed) this.renderer.render(this.scene, this.camera);
    });
  };

  /** Re-fits renderer, camera, and grid mapper to the container's size. */
  resize(): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    // `false`: CSS (100%) controls display size; only the buffer is resized.
    this.renderer.setSize(width, height, false);
    this.mapper.resize(width, height);
    const bounds = this.mapper.getCameraBounds();
    this.camera.left = bounds.left;
    this.camera.right = bounds.right;
    this.camera.top = bounds.top;
    this.camera.bottom = bounds.bottom;
    this.camera.updateProjectionMatrix();
    this.requestRender();
  }

  /** Releases the renderer, observers, listeners and canvas. Safe to call twice. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.frameHandle);
    this.resizeObserver.disconnect();
    this.canvas.removeEventListener("webglcontextlost", this.onContextLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onContextRestored);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}
