import type { LevelDefinition } from "../../game/engine";
import { validateLevel } from "../../game/engine";
import { createLevelBlob, levelFileName, levelToJson } from "../import-export/level-share";

/**
 * How a share attempt ended:
 * - `shared`: the system share sheet took the file.
 * - `downloaded`: no file sharing here, so the file was saved instead.
 * - `cancelled`: the person closed the share sheet.
 * - `invalid`: the map failed validation, so nothing was exported.
 */
export type ShareOutcome = "shared" | "downloaded" | "cancelled" | "invalid";

/**
 * Saves a blob through a temporary link, entirely on this device.
 *
 * @param blob - File contents.
 * @param name - Suggested filename.
 */
export function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Shares one map as a `.json` file: the Web Share API when the browser can
 * share files, otherwise a download. The map is validated first so only
 * well-formed data ever leaves the app.
 *
 * @param level - The map to share.
 * @returns How the attempt ended.
 */
export async function shareLevel(level: LevelDefinition): Promise<ShareOutcome> {
  if (!validateLevel(level).valid) return "invalid";
  const name = levelFileName(level);
  const blob = createLevelBlob(level);
  const file = new File([blob], name, { type: "application/json" });
  const data: ShareData = { files: [file], title: level.title };
  if (typeof navigator !== "undefined" && typeof navigator.canShare === "function" && navigator.canShare(data)) {
    try {
      await navigator.share(data);
      return "shared";
    } catch (error) {
      // Closing the share sheet rejects with AbortError; that is not a failure.
      if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
      // Any other failure falls through to the download so the person is never stuck.
    }
  }
  downloadBlob(blob, name);
  return "downloaded";
}

/**
 * Copies a map's JSON to the clipboard.
 *
 * @param level - The map to copy.
 * @returns `true` when copied; `false` if invalid or the clipboard is unavailable.
 */
export async function copyLevelJson(level: LevelDefinition): Promise<boolean> {
  if (!validateLevel(level).valid) return false;
  try {
    await navigator.clipboard.writeText(levelToJson(level));
    return true;
  } catch {
    return false;
  }
}
