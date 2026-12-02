import { Link } from "react-router-dom";
import { useI18n } from "../../hooks/useI18n";

export function NotFoundPage() {
  const { t } = useI18n();
  return (
    <div className="py-10">
      <h1 className="text-2xl font-bold">{t("notFound.title")}</h1>
      <Link to="/" className="mt-4 inline-flex min-h-11 items-center font-semibold text-brand underline">
        {t("notFound.back")}
      </Link>
    </div>
  );
}
