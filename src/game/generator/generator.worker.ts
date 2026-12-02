/// <reference lib="webworker" />
import { generateBatch, type BatchResult, type GenerationProgress } from "./generator";
import type { GeneratorConfig } from "./presets";

/** Messages the page sends to the worker. */
export type WorkerRequest =
  | { type: "start"; config: GeneratorConfig; count: number }
  | { type: "cancel" };

/** Messages the worker sends back. */
export type WorkerResponse =
  | { type: "progress"; progress: GenerationProgress }
  | { type: "done"; result: BatchResult }
  | { type: "error"; message: string };

/** Aborts the run in flight; replaced on every `start`. */
let controller: AbortController | undefined;

/**
 * Handles start/cancel requests. Generation runs in this worker thread, so
 * the solver's long searches never block the page's main thread.
 *
 * @param event - The request message.
 */
self.onmessage = (event: MessageEvent<WorkerRequest>): void => {
  const request = event.data;
  if (request.type === "cancel") {
    controller?.abort();
    return;
  }

  controller?.abort();
  controller = new AbortController();
  const post = (message: WorkerResponse): void => self.postMessage(message);

  generateBatch(request.config, request.count, {
    signal: controller.signal,
    onProgress: (progress) => post({ type: "progress", progress }),
  }).then(
    (result) => post({ type: "done", result }),
    (error: unknown) =>
      post({ type: "error", message: error instanceof Error ? error.message : "Generation failed." }),
  );
};
