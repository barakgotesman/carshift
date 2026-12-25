import type { MessageKey } from "../../i18n";

/** A top-level destination shared by the site header and footer. */
export interface NavItem {
  /** Route path. */
  to: string;
  /** Message key for the visible label. */
  label: MessageKey;
}

/**
 * The main areas of the app, in the order they appear in the header and the phone menu.
 * The Map Creator is not listed: it is reached from My Maps (its "new map" key).
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { to: "/levels", label: "home.levels" },
  { to: "/together", label: "home.together" },
  { to: "/how-to-play", label: "nav.howToPlay" },
  { to: "/my-maps", label: "home.myMaps" },
  { to: "/settings", label: "home.settings" },
];
