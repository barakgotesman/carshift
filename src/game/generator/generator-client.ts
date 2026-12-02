import { generateBatch, type BatchResult, type GenerationProgress } from "./generator";
import type { GeneratorConfig } from "./presets";
import type { WorkerRequest, WorkerResponse } from "./generator.worker";

/** Handle to a running generation job. */
export interface GenerationJob {
  /** Resolves with the final result; rejects only for an invalid config or worker failure. */
  result: Promise<BatchResult>;
  /** Stops the job; `result` then resolves with status `cancelled`. */
  cancel(): void;
}

/**
 * Starts generating levels off the main thread.
 *
 * Uses a Web Worker when available. Where workers do not exist (some test
 * environments, very old browsers) it falls back to the same async,
 * cooperatively-yielding loop on the main thread, so callers need no
 * separate code path.
 *
 * @param config - Generator config.
 * @param count - Number of levels wanted.
 * @param onProgress - Called after each attempt.
 * @returns A job handle with the result promise and a cancel function.
 */
export function startGeneration(
  config: GeneratorConfig,
  count: number,
  onProgress: (progress: GenerationProgress) => void,
): GenerationJob {
  if (typeof Worker === "undefined") {
    const controller = new AbortController();
    return {
      result: generateBatch(config, count, { signal: controller.signal, onProgress }),
      cancel: () => controller.abort(),
    };
  }

  const worker = new Worker(new URL("./generator.worker.ts", import.meta.url), { type: "module" });
  const send = (request: WorkerRequest): void => worker.postMessage(request);

  const result = new Promise<BatchResult>((resolve, reject) => {
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const message = event.data;
      if (message.type === "progress") {
        onProgress(message.progress);
        return;
      }
      // Either outcome ends the job, so the worker thread is released.
      worker.terminate();
      if (message.type === "done") resolve(message.result);
      else reject(new Error(message.message));
    };
    worker.onerror = (event) => {
      worker.terminate();
      reject(new Error(event.message || "The generator worker failed."));
    };
    send({ type: "start", config, count });
  });

  return { result, cancel: () => send({ type: "cancel" }) };
}
