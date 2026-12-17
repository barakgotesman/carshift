import { useState } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "../../hooks/useI18n";
import { useFullscreen } from "../../hooks/useFullscreen";
import { useSettings } from "../../hooks/useSettings";
import { Icon } from "../common/Icon";
import { Wordmark } from "../common/Wordmark";
import { HelpDialog } from "../../features/how-to-play/HelpDialog";

/**
 * Slim bar above the board: the wordmark (a link home), a sound toggle, a full-screen
 * toggle (only where the browser supports it) and a link to Settings. It is kept to one short row because the board needs the
 * height; the level, move counter and controls stay in the game's own HUD. It
 * is hidden on short landscape screens (see `.game-header` in the styles).
 *
 * @returns The in-game header.
 */
export function GameHeader() {
  const { t } = useI18n();
  const { settings, update } = useSettings();
  const on = settings.soundEnabled;
  const fullscreen = useFullscreen();
  const [helpOpen, setHelpOpen] = useState(false);
  return (
    <header className="game-header mx-auto flex h-[var(--game-header-h)] w-full max-w-6xl items-center justify-between gap-2 px-3 lg:px-6">
      <Link to="/" aria-label={t("app.name")} className="rounded-xl">
        <Wordmark className="text-base" />
      </Link>
      <div className="flex items-center gap-1">
        {/* How to play opens over the game, so the player does not leave the level they are on. */}
        <button
          type="button"
          aria-label={t("nav.howToPlay")}
          title={t("nav.howToPlay")}
          onClick={() => setHelpOpen(true)}
          className="grid h-11 w-11 place-items-center rounded-lg text-paper hover:bg-paper/10"
        >
          <Icon name="help" size={22} />
        </button>
        <button
          type="button"
          // A toggle: the name says what the control is, the pressed state says whether it is on.
          aria-pressed={on}
          aria-label={t("settings.sound")}
          title={t(on ? "game.soundOn" : "game.soundOff")}
          onClick={() => update({ soundEnabled: !on })}
          className="grid h-11 w-11 place-items-center rounded-lg text-paper hover:bg-paper/10"
        >
          <Icon name={on ? "sound" : "mute"} size={22} />
        </button>
        {fullscreen.supported ? (
          <button
            type="button"
            aria-pressed={fullscreen.active}
            aria-label={t("game.fullscreen")}
            title={t(fullscreen.active ? "game.exitFullscreen" : "game.fullscreen")}
            onClick={fullscreen.toggle}
            className="grid h-11 w-11 place-items-center rounded-lg text-paper hover:bg-paper/10"
          >
            <Icon name={fullscreen.active ? "exit-fullscreen" : "fullscreen"} size={22} />
          </button>
        ) : null}
        <Link
          to="/settings"
          aria-label={t("home.settings")}
          className="grid h-11 w-11 place-items-center rounded-lg text-paper hover:bg-paper/10"
        >
          <Icon name="settings" size={22} />
        </Link>
      </div>
      {helpOpen ? <HelpDialog onClose={() => setHelpOpen(false)} /> : null}
    </header>
  );
}
