import { useCallback, useEffect, useRef, useState } from "react";

/** Controls and readouts of {@link useStopwatch}. */
export interface Stopwatch {
  /** Elapsed milliseconds, refreshed a few times per second while running (for display). */
  displayMs: number;
  /** True once the first move started the clock (until the next reset). */
  begun: boolean;
  /** True while time is being counted. */
  running: boolean;
  /** Starts counting, or continues after {@link Stopwatch.pause}. No-op when already running. */
  start(): void;
  /** Stops counting and keeps the elapsed time. */
  pause(): void;
  /** Stops and clears the clock; the next {@link Stopwatch.start} begins at zero. */
  reset(): void;
  /** Exact elapsed milliseconds right now (use this when recording a result). */
  read(): number;
}

/** How often the displayed value refreshes. The timer shows whole seconds, so 4 Hz is plenty. */
const DISPLAY_INTERVAL_MS = 250;

/**
 * A pausable stopwatch for the play timer.
 *
 * It measures with `performance.now()` (monotonic, unaffected by clock changes)
 * and keeps the true value in refs. React state holds only a coarse copy for
 * drawing, so the game never re-renders on every animation frame.
 *
 * @param initialMs - Time already counted when the watch is created (a level resumed after leaving
 *   the screen). Above zero the watch counts as begun, so the page's usual rule restarts it.
 * @returns The stopwatch controls; the functions are stable between renders.
 */
export function useStopwatch(initialMs = 0): Stopwatch {
  // Milliseconds counted before the current running stretch began.
  const accumulated = useRef(initialMs);
  // When the current stretch began, or null while stopped.
  const startedAt = useRef<number | null>(null);
  const [displayMs, setDisplayMs] = useState(initialMs);
  const [begun, setBegun] = useState(initialMs > 0);
  const [running, setRunning] = useState(false);

  const read = useCallback(
    () => accumulated.current + (startedAt.current === null ? 0 : performance.now() - startedAt.current),
    [],
  );

  const start = useCallback(() => {
    if (startedAt.current !== null) return;
    startedAt.current = performance.now();
    setBegun(true);
    setRunning(true);
  }, []);

  const pause = useCallback(() => {
    if (startedAt.current === null) return;
    // Fold the finished stretch into the total so the next start continues from it.
    accumulated.current = read();
    startedAt.current = null;
    setDisplayMs(accumulated.current);
    setRunning(false);
  }, [read]);

  const reset = useCallback(() => {
    accumulated.current = 0;
    startedAt.current = null;
    setDisplayMs(0);
    setBegun(false);
    setRunning(false);
  }, []);

  // Refresh the readout while running. The interval stops when paused, so an idle
  // page does no timer work at all.
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setDisplayMs(read()), DISPLAY_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [running, read]);

  return { displayMs, begun, running, start, pause, reset, read };
}
