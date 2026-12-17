/**
 * The help dialog is opened from the game header, but the game screen owns the clock and the board.
 * These small events let the header tell the screen that help is open (so the clock and the board
 * rest) without the two components knowing about each other.
 */
export const HELP_EVENT = "carshift:help";

/**
 * Announces that the help dialog opened or closed.
 *
 * @param open - `true` when it opened, `false` when it closed.
 */
export function announceHelp(open: boolean): void {
  window.dispatchEvent(new CustomEvent<boolean>(HELP_EVENT, { detail: open }));
}
