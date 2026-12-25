import { Plate } from "../../components/common/Plate";
import { PlateKey } from "../../components/common/PlateKey";
import { useI18n } from "../../hooks/useI18n";
import type { MessageKey } from "../../i18n";

/** The sections of the page: a heading key and the paragraph under it. */
const SECTIONS: { title: MessageKey; body: MessageKey }[] = [
  { title: "privacy.localTitle", body: "privacy.local" },
  { title: "privacy.cloudTitle", body: "privacy.cloud" },
  { title: "privacy.accountTitle", body: "privacy.account" },
  { title: "privacy.accessTitle", body: "privacy.access" },
  { title: "privacy.friendsTitle", body: "privacy.friends" },
  { title: "privacy.togetherTitle", body: "privacy.together" },
  { title: "privacy.safetyTitle", body: "privacy.safety" },
  { title: "privacy.deleteTitle", body: "privacy.delete" },
];

/**
 * The privacy page, linked from the Cloud save panel. It says in plain words what stays on the
 * device by default and what a Google sign-in stores, which Google's consent screen also asks for.
 * Plain text only, in both languages.
 *
 * @returns The privacy page.
 */
export function PrivacyPage() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-5 pt-1">
      <div className="flex flex-col gap-4">
        <PlateKey to="/settings" icon="back" label={t("privacy.back")} size="icon" tone="night" className="w-fit rtl:[&_svg]:-scale-x-100" />
        <h1 className="font-display text-3xl font-black uppercase leading-tight sm:text-4xl" style={{ fontStretch: "125%" }}>
          {t("privacy.title")}
        </h1>
      </div>
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        {SECTIONS.map(({ title, body }) => (
          <Plate key={title} title={t(title)}>
            <p>{t(body)}</p>
          </Plate>
        ))}
      </div>
    </div>
  );
}
