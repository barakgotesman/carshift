import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../src/app/App";
import { I18nProvider } from "../../src/app/providers/I18nProvider";
import { SettingsProvider } from "../../src/app/providers/SettingsProvider";
import { InstallAppButton } from "../../src/features/home/InstallAppButton";
import en from "../../src/i18n/locales/en.json";
import he from "../../src/i18n/locales/he.json";
import {
  getInstallSnapshot,
  promptInstall,
  startInstallPromptListener,
  type BeforeInstallPromptEvent,
} from "../../src/services/install/install-prompt";
import { DEFAULT_SETTINGS, settingsRepository } from "../../src/storage/settings-repository";
import { detectPhonePlatform, isRunningInstalled } from "../../src/utils/platform";

const UA = {
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
  androidPhone: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
  androidTablet: "Mozilla/5.0 (Linux; Android 13; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  ipad: "Mozilla/5.0 (iPad; CPU OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
  ipadAsMac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
  desktopChrome: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
};

describe("detectPhonePlatform", () => {
  it("recognises iPhones and Android phones", () => {
    expect(detectPhonePlatform({ userAgent: UA.iphone })).toBe("ios");
    expect(detectPhonePlatform({ userAgent: UA.androidPhone })).toBe("android");
  });

  it("leaves tablets and computers out: the button is for phones only", () => {
    for (const userAgent of [UA.androidTablet, UA.ipad, UA.ipadAsMac, UA.desktopChrome, ""]) {
      expect(detectPhonePlatform({ userAgent })).toBe("other");
    }
  });
});

describe("isRunningInstalled", () => {
  const fakeWindow = (opts: { standalone?: boolean; displayMode?: boolean }) =>
    ({
      navigator: { standalone: opts.standalone },
      matchMedia: () => ({ matches: opts.displayMode === true }),
    }) as unknown as Window;

  it("is true for the home-screen app on Android (display-mode) and on iOS (navigator.standalone)", () => {
    expect(isRunningInstalled(fakeWindow({ displayMode: true }))).toBe(true);
    expect(isRunningInstalled(fakeWindow({ standalone: true }))).toBe(true);
  });

  it("is false in an ordinary browser tab", () => {
    expect(isRunningInstalled(fakeWindow({}))).toBe(false);
  });
});

/** Makes a stand-in for the browser's install event. */
function installEvent(outcome: "accepted" | "dismissed" = "accepted", failPrompt = false) {
  const event = new Event("beforeinstallprompt", { cancelable: true }) as BeforeInstallPromptEvent;
  const prompt = vi.fn(() => (failPrompt ? Promise.reject(new Error("blocked")) : Promise.resolve()));
  Object.assign(event, { prompt, userChoice: Promise.resolve({ outcome }) });
  return { event, prompt };
}

describe("install prompt store", () => {
  let stop: () => void;
  beforeEach(() => {
    stop = startInstallPromptListener();
  });
  afterEach(() => stop());

  it("starts with nothing to offer", async () => {
    expect(getInstallSnapshot()).toEqual({ canPrompt: false, installed: false });
    expect(await promptInstall()).toBe("unavailable");
  });

  it("keeps the browser's event, and stops the browser's own install bar", () => {
    const { event } = installEvent();
    act(() => {
      window.dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(true);
    expect(getInstallSnapshot().canPrompt).toBe(true);
  });

  it("shows the browser's dialog and reports the answer; the event is single-use", async () => {
    const { event, prompt } = installEvent("dismissed");
    act(() => {
      window.dispatchEvent(event);
    });
    expect(await promptInstall()).toBe("dismissed");
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(getInstallSnapshot().canPrompt).toBe(false);
    expect(await promptInstall()).toBe("unavailable");
  });

  it("reports unavailable when the browser refuses to show the dialog", async () => {
    const { event } = installEvent("accepted", true);
    act(() => {
      window.dispatchEvent(event);
    });
    expect(await promptInstall()).toBe("unavailable");
  });

  it("remembers that the app was installed", () => {
    act(() => {
      window.dispatchEvent(installEvent().event);
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(getInstallSnapshot()).toEqual({ canPrompt: false, installed: true });
  });

  it("forgets everything when it stops listening", () => {
    act(() => {
      window.dispatchEvent(installEvent().event);
    });
    stop();
    expect(getInstallSnapshot()).toEqual({ canPrompt: false, installed: false });
  });
});

describe("InstallAppButton", () => {
  const realUserAgent = Object.getOwnPropertyDescriptor(window.navigator, "userAgent");
  let stop: () => void;

  /** Pretends to be a given browser (user agent and "running as an installed app" state). */
  function pretend(userAgent: string, installed = false) {
    Object.defineProperty(window.navigator, "userAgent", { value: userAgent, configurable: true });
    window.matchMedia = ((query: string) => ({
      matches: installed && query.includes("standalone"),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia;
  }

  function mount() {
    return render(
      <SettingsProvider>
        <I18nProvider>
          <InstallAppButton />
        </I18nProvider>
      </SettingsProvider>,
    );
  }

  beforeEach(() => {
    window.localStorage.clear();
    stop = startInstallPromptListener();
  });
  afterEach(() => {
    stop();
    cleanup();
    if (realUserAgent) Object.defineProperty(window.navigator, "userAgent", realUserAgent);
  });

  it("renders nothing on a computer or a tablet", () => {
    for (const ua of [UA.desktopChrome, UA.androidTablet, UA.ipad]) {
      pretend(ua);
      const { unmount } = mount();
      expect(screen.queryByRole("button", { name: en["install.button"] })).not.toBeInTheDocument();
      unmount();
    }
  });

  it("renders nothing when the game is already running as an installed app", () => {
    pretend(UA.iphone, true);
    mount();
    expect(screen.queryByRole("button", { name: en["install.button"] })).not.toBeInTheDocument();
  });

  it("shows the Add to Home Screen steps on an iPhone, which has no install dialog", async () => {
    const user = userEvent.setup();
    pretend(UA.iphone);
    mount();
    await user.click(screen.getByRole("button", { name: en["install.button"] }));
    const dialog = screen.getByRole("dialog", { name: en["install.title"] });
    expect(dialog).toHaveTextContent(en["install.ios.1"]);
    expect(dialog).toHaveTextContent(en["install.ios.2"]);
    expect(dialog).not.toHaveTextContent(en["install.android.1"]);
    await user.click(screen.getByRole("button", { name: en["install.close"] }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes the steps with Escape", async () => {
    const user = userEvent.setup();
    pretend(UA.iphone);
    mount();
    await user.click(screen.getByRole("button", { name: en["install.button"] }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the browser-menu steps on an Android phone when the browser offers no install dialog", async () => {
    const user = userEvent.setup();
    pretend(UA.androidPhone);
    mount();
    await user.click(screen.getByRole("button", { name: en["install.button"] }));
    const dialog = screen.getByRole("dialog", { name: en["install.title"] });
    expect(dialog).toHaveTextContent(en["install.android.1"]);
    expect(dialog).not.toHaveTextContent(en["install.ios.1"]);
  });

  it("uses the browser's own install dialog when it is offered, with no steps dialog", async () => {
    const user = userEvent.setup();
    pretend(UA.androidPhone);
    mount();
    const { event, prompt } = installEvent("accepted");
    act(() => {
      window.dispatchEvent(event);
    });
    await user.click(screen.getByRole("button", { name: en["install.button"] }));
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("falls back to the steps when the browser's dialog cannot be shown", async () => {
    const user = userEvent.setup();
    pretend(UA.androidPhone);
    mount();
    act(() => {
      window.dispatchEvent(installEvent("accepted", true).event);
    });
    await user.click(screen.getByRole("button", { name: en["install.button"] }));
    expect(await screen.findByRole("dialog", { name: en["install.title"] })).toBeInTheDocument();
  });

  it("disappears once the app has been installed", async () => {
    pretend(UA.androidPhone);
    mount();
    expect(screen.getByRole("button", { name: en["install.button"] })).toBeInTheDocument();
    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    await waitFor(() => expect(screen.queryByRole("button", { name: en["install.button"] })).not.toBeInTheDocument());
  });

  it("reads in Hebrew", async () => {
    const user = userEvent.setup();
    settingsRepository.save({ ...DEFAULT_SETTINGS, language: "he" });
    pretend(UA.iphone);
    mount();
    await user.click(screen.getByRole("button", { name: he["install.button"] }));
    expect(screen.getByRole("dialog", { name: he["install.title"] })).toHaveTextContent(he["install.ios.2"]);
  });
});

describe("the landing page", () => {
  const realUserAgent = Object.getOwnPropertyDescriptor(window.navigator, "userAgent");
  beforeEach(() => window.localStorage.clear());
  afterEach(() => {
    cleanup();
    if (realUserAgent) Object.defineProperty(window.navigator, "userAgent", realUserAgent);
  });

  it("offers the install button to phones", () => {
    Object.defineProperty(window.navigator, "userAgent", { value: UA.androidPhone, configurable: true });
    window.matchMedia = (() => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined })) as unknown as typeof window.matchMedia;
    render(<App />);
    expect(screen.getByRole("button", { name: en["install.button"] })).toBeInTheDocument();
  });

  it("does not show it on a computer", () => {
    Object.defineProperty(window.navigator, "userAgent", { value: UA.desktopChrome, configurable: true });
    render(<App />);
    expect(screen.queryByRole("button", { name: en["install.button"] })).not.toBeInTheDocument();
  });
});
