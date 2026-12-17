import type { ValidationIssue } from "../../game/engine";
import type { MessageKey, MessageParams } from "../../i18n";

/** Looks up a message in the current language (the app's `t`). */
type Translate = (key: MessageKey, params?: MessageParams) => string;

/**
 * Writes a validation problem as a sentence in the current language.
 *
 * The engine's `message` is English. Its `code` and `params` carry the facts (which vehicles
 * overlap, which row the escape car is in), so the sentence is rebuilt from localised strings.
 * Anything without a translation (a raw schema error, for example) falls back to the English
 * message rather than showing nothing.
 *
 * @param issue - Problem reported by `validateLevel`.
 * @param t - Translation lookup.
 * @param nameOf - Turns a vehicle id into the name the vehicle list shows.
 * @returns A sentence for the player.
 */
export function describeProblem(issue: ValidationIssue, t: Translate, nameOf: (id: string) => string): string {
  const params = issue.params ?? {};
  const named = (id: unknown): string => nameOf(String(id));
  // "horizontal" / "vertical" and the side names sit inside sentences, so they are lower case.
  const word = (key: MessageKey): string => t(key).toLowerCase();
  switch (issue.code) {
    case "board-size":
      return t("edit.problem.board-size", params);
    case "exit-out-of-range":
      return t("edit.problem.exit-out-of-range", { n: Number(params.index) + 1 });
    case "duplicate-vehicle-id":
      return t("edit.problem.duplicate-vehicle-id", { name: named(params.id) });
    case "vehicle-length-mismatch":
      return t("edit.problem.vehicle-length-mismatch", { name: named(params.id) });
    case "out-of-bounds":
      return t("edit.problem.out-of-bounds", { name: named(params.id) });
    case "overlap":
      return t("edit.problem.overlap", { a: named(params.a), b: named(params.b) });
    case "obstacle-out-of-bounds":
      return t("edit.problem.obstacle-out-of-bounds");
    case "obstacle-overlap":
      return t("edit.problem.obstacle-overlap");
    case "obstacle-blocks-exit":
      return t("edit.problem.obstacle-blocks-exit", { row: Number(params.row), col: Number(params.col) });
    case "escape-missing":
      return t("edit.problem.escape-missing");
    case "escape-multiple":
      return t("edit.problem.escape-multiple", { count: Number(params.count) });
    case "escape-mismatch":
      return t("edit.problem.escape-mismatch");
    case "escape-misaligned": {
      const orientation = (value: unknown): MessageKey => (value === "vertical" ? "edit.vertical" : "edit.horizontal");
      if (params.variant === "orientation") {
        return t("edit.problem.escape-misaligned.orientation", {
          orientation: word(orientation(params.orientation)),
          side: word(`edit.side.${String(params.side)}` as MessageKey),
          needed: word(orientation(params.needed)),
        });
      }
      return t("edit.problem.escape-misaligned.lane", {
        axis: t(params.axis === "column" ? "edit.axis.column" : "edit.axis.row"),
        lane: Number(params.lane) + 1,
        exit: Number(params.exit) + 1,
      });
    }
    default:
      return issue.message;
  }
}
