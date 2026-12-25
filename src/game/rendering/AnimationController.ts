import gsap from "gsap";

/** Cell-unit position that GSAP animates (the renderer reads it every update). */
export interface AnimatedPosition {
  row: number;
  col: number;
}

/**
 * Coordinates GSAP tweens for the board. It owns no game state: it only
 * moves purely visual values and reports when they are done.
 *
 * With reduced motion enabled every tween collapses to an instant jump
 * (no easing, no pulses, no nudges) while still firing completion hooks,
 * so gameplay logic behaves identically.
 */
export class AnimationController {
  /** When true, animations complete instantly. */
  reducedMotion: boolean;
  private readonly targets = new Set<object>();
  private readonly requestRender: () => void;

  /**
   * @param requestRender - Schedules one canvas redraw (called on tween updates).
   * @param reducedMotion - Initial reduced-motion state.
   */
  constructor(requestRender: () => void, reducedMotion = false) {
    this.requestRender = requestRender;
    this.reducedMotion = reducedMotion;
  }

  /**
   * Tells whether a visual value is being tweened right now.
   *
   * @param target - The animated object (a position, scale or squash factors).
   * @returns `true` while a tween moves it.
   */
  isAnimating(target: object): boolean {
    return gsap.isTweening(target);
  }

  /**
   * Slides a position to a destination cell with an ease-out curve.
   *
   * @param position - Mutable visual position to animate.
   * @param to - Destination in cell units.
   * @param onUpdate - Called after every change so the mesh can follow.
   * @param options - Optional duration override (seconds) and ease name.
   * @returns Resolves when the slide finishes or is replaced by another tween.
   */
  slide(
    position: AnimatedPosition,
    to: AnimatedPosition,
    onUpdate: () => void,
    options: { duration?: number; ease?: string } = {},
  ): Promise<void> {
    this.kill(position);
    const distance = Math.hypot(to.row - position.row, to.col - position.col);
    if (this.reducedMotion || distance === 0) {
      position.row = to.row;
      position.col = to.col;
      onUpdate();
      this.requestRender();
      return Promise.resolve();
    }
    this.targets.add(position);
    return new Promise<void>((resolve) => {
      gsap.to(position, {
        row: to.row,
        col: to.col,
        // Longer slides take a little longer, but never feel sluggish.
        duration: options.duration ?? Math.min(0.12 + 0.06 * distance, 0.45),
        ease: options.ease ?? "power3.out",
        overwrite: true,
        onUpdate: () => {
          onUpdate();
          this.requestRender();
        },
        // GSAP calls onInterrupt when killed by overwrite/kill: resolve too.
        onComplete: resolve,
        onInterrupt: resolve,
      });
    });
  }

  /**
   * Plays a short back-and-forth displacement on a position, used as the
   * gentle "blocked" feedback. Skipped with reduced motion.
   *
   * @param position - Mutable visual position (restored at the end).
   * @param axis - Which coordinate to wiggle.
   * @param amount - Peak displacement in cells (signed).
   * @param onUpdate - Called after every change.
   * @returns Resolves when the nudge finishes.
   */
  nudge(
    position: AnimatedPosition,
    axis: "row" | "col",
    amount: number,
    onUpdate: () => void,
  ): Promise<void> {
    if (this.reducedMotion) return Promise.resolve();
    this.kill(position);
    this.targets.add(position);
    const origin = position[axis];
    return new Promise<void>((resolve) => {
      gsap
        .timeline({ onComplete: resolve, onInterrupt: resolve })
        .to(position, {
          [axis]: origin + amount,
          duration: 0.07,
          ease: "power1.out",
          onUpdate: () => {
            onUpdate();
            this.requestRender();
          },
        })
        .to(position, {
          [axis]: origin,
          duration: 0.14,
          ease: "power2.out",
          onUpdate: () => {
            onUpdate();
            this.requestRender();
          },
        });
    });
  }

  /**
   * Plays a short "toy landing" squash: the vehicle compresses along its axis,
   * bulges slightly across it, and settles. Skipped under reduced motion.
   *
   * @param factors - Mutable squash factors (1 = no squash).
   * @param onUpdate - Called after every change.
   * @returns Resolves when the squash is finished or interrupted.
   */
  squash(factors: { x: number; y: number }, onUpdate: () => void): Promise<void> {
    if (this.reducedMotion) return Promise.resolve();
    this.targets.add(factors);
    gsap.killTweensOf(factors);
    return new Promise<void>((resolve) => {
      const tick = () => {
        onUpdate();
        this.requestRender();
      };
      gsap
        .timeline({ onComplete: resolve, onInterrupt: resolve })
        .to(factors, { x: 0.93, y: 1.06, duration: 0.07, ease: "power1.out", onUpdate: tick })
        .to(factors, { x: 1, y: 1, duration: 0.16, ease: "power2.out", onUpdate: tick });
    });
  }

  /**
   * Eases a numeric property (scale, opacity, …) of any object.
   *
   * @param target - Object that owns the property.
   * @param vars - GSAP vars; `onUpdate` is chained with a redraw request.
   * @returns Resolves when the tween ends or is interrupted.
   */
  to(target: object, vars: gsap.TweenVars): Promise<void> {
    this.targets.add(target);
    if (this.reducedMotion) {
      // Apply end values immediately; keep the same completion contract.
      const { duration: _d, ease: _e, delay: _delay, onUpdate, ...end } = vars;
      void _d;
      void _e;
      void _delay;
      Object.assign(target, end);
      onUpdate?.();
      this.requestRender();
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      const userUpdate = vars.onUpdate as (() => void) | undefined;
      gsap.to(target, {
        ...vars,
        overwrite: true,
        onUpdate: () => {
          userUpdate?.();
          this.requestRender();
        },
        onComplete: resolve,
        onInterrupt: resolve,
      });
    });
  }

  /**
   * Plays a gentle looping "attention" pulse on a numeric property.
   * It is slow and small (no flashing) and is skipped under reduced motion.
   *
   * @param target - Object that owns the property.
   * @param property - Property name to pulse (e.g. `"scale"`).
   * @param from - Resting value.
   * @param peak - Value at the pulse peak.
   * @param onUpdate - Called after every change.
   * @param repeats - How many extra cycles to play after the first.
   */
  pulse(
    target: object,
    property: string,
    from: number,
    peak: number,
    onUpdate: () => void,
    repeats = 2,
  ): void {
    if (this.reducedMotion) return;
    this.kill(target);
    this.targets.add(target);
    gsap.fromTo(
      target,
      { [property]: from },
      {
        [property]: peak,
        duration: 0.55,
        yoyo: true,
        repeat: repeats * 2 + 1,
        ease: "sine.inOut",
        onUpdate: () => {
          onUpdate();
          this.requestRender();
        },
      },
    );
  }

  /**
   * Stops every tween on a target without running completion callbacks
   * beyond the interrupt hook.
   *
   * @param target - Object whose tweens should stop.
   */
  kill(target: object): void {
    gsap.killTweensOf(target);
  }

  /** Stops all tweens this controller started (call on unmount). */
  dispose(): void {
    for (const target of this.targets) gsap.killTweensOf(target);
    this.targets.clear();
  }
}
