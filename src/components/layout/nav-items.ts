import type { MessageKey } from "../../i18n";

/** A top-level destination shared by the site header and footer. */
export interface NavItem {
  /** Route path. */
  to: string;
  /** Message key for the visible label. */
  label: MessageKey;
}

/** The main areas of the app, in the order they appear in the header and footer. */
export const NAV_ITEMS: readonly NavItem[] = [
  { to: "/levels", label: "home.levels" },
  { to: "/create", label: "home.creator" },
  { to: "/my-maps", label: "home.myMaps" },
  { to: "/settings", label: "home.settings" },
];
