import { PlateKey } from "../../components/common/PlateKey";
import { useI18n } from "../../hooks/useI18n";

/**
 * Friendly 404 screen with a way home: a "no entry" plate and one big key.
 *
 * @returns The not-found page.
 */
export function NotFoundPage() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-start gap-6 py-10">
      <div className="plate plate-night bolts flex w-full flex-col gap-4 p-6 pt-7">
        <svg aria-hidden="true" width="64" height="64" viewBox="0 0 64 64">
          <circle cx="32" cy="32" r="30" fill="rgb(var(--c-orange))" />
          <rect x="14" y="26" width="36" height="12" fill="#f3f0e6" />
        </svg>
        <h1 className="font-display text-4xl font-black" style={{ fontStretch: "118%" }}>
          {t("notFound.title")}
        </h1>
      </div>
      <PlateKey to="/" tone="orange" size="lg">
        {t("notFound.back")}
      </PlateKey>
    </div>
  );
}
