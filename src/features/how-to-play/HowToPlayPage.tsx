import { PlateKey } from "../../components/common/PlateKey";
import { useI18n } from "../../hooks/useI18n";
import { HowToPlayContent } from "./HowToPlayContent";

/**
 * The How to play screen: a short intro and the animated lessons.
 *
 * @returns The page.
 */
export function HowToPlayPage() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-5 pt-1">
      <div className="flex flex-col gap-4">
        <PlateKey
          to="/"
          icon="back"
          label={t("levels.back")}
          size="icon"
          tone="night"
          className="w-fit rtl:[&_svg]:-scale-x-100"
        />
        <h1 className="font-display text-4xl font-black uppercase leading-none" style={{ fontStretch: "125%" }}>
          {t("howto.title")}
        </h1>
        <p className="max-w-prose text-muted">{t("howto.intro")}</p>
      </div>
      <HowToPlayContent
        finish={
          <PlateKey to="/levels" tone="orange" icon="go" className="w-full">
            {t("howto.start")}
          </PlateKey>
        }
      />
    </div>
  );
}
