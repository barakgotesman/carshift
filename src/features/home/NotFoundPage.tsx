import { ToyButton } from "../../components/common/ToyButton";
import { useI18n } from "../../hooks/useI18n";

/**
 * Friendly 404 screen with a way home.
 *
 * @returns The not-found page.
 */
export function NotFoundPage() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-start gap-4 py-10">
      <h1 className="font-display text-4xl font-extrabold">{t("notFound.title")}</h1>
      <ToyButton to="/" variant="accent" size="lg">
        {t("notFound.back")}
      </ToyButton>
    </div>
  );
}
