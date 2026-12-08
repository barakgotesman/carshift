/** How the player would install the app on their device. */
export type InstallPlatform = "ios" | "android" | "other";

/** The few browser fields that decide the platform, so the check is testable without a browser. */
export interface NavigatorLike {
  userAgent: string;
}

/**
 * Works out whether the device is an iPhone or an Android phone, as opposed to a tablet or a
 * computer. The install button is only offered on phones.
 *
 * - iPhone and iPod report themselves in the user agent. iPad is left out on purpose (the
 *   button is for phones), and newer iPads pretend to be a Mac anyway.
 * - Android phones include the word "Mobile" in the user agent; Android tablets do not.
 *
 * @param nav - The browser's navigator (only `userAgent` is read).
 * @returns `ios` or `android` for a phone, otherwise `other`.
 */
export function detectPhonePlatform(nav: NavigatorLike): InstallPlatform {
  const ua = nav.userAgent;
  if (/iPhone|iPod/.test(ua)) return "ios";
  if (/Android/.test(ua) && /Mobile/.test(ua)) return "android";
  return "other";
}

/**
 * Whether the page is running as an installed app (opened from the home screen) rather than in a
 * browser tab. Chrome and others report it through the `display-mode` media query; iOS Safari
 * uses its own `navigator.standalone` flag.
 *
 * @param win - The window to inspect.
 * @returns True when running as an installed app.
 */
export function isRunningInstalled(win: Window): boolean {
  const standalone = (win.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return standalone || win.matchMedia?.("(display-mode: standalone)").matches === true;
}
