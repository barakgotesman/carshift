import { useI18n } from "../../hooks/useI18n";

/**
 * One quiet line under the board: the tagline, and on wide screens the
 * keyboard shortcuts. It is hidden on short screens (see `.game-footer` in the
 * styles), where the board needs every pixel of height.
 *
 * @returns The in-game footer.
 */
export function GameFooter() {
  const { t } = useI18n();
  return (
    <footer className="game-footer mx-auto flex h-[var(--game-footer-h)] w-full max-w-6xl items-center justify-between gap-4 px-3 text-xs text-muted lg:px-6">
      <p className="font-bold uppercase tracking-wider rtl:tracking-normal">{t("app.tagline")}</p>
      <p className="hidden lg:block">{t("game.keysHelp")}</p>
    </footer>
  );
}
