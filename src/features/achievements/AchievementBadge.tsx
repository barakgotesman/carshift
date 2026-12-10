import { Icon, type IconName } from "../../components/common/Icon";

/** Props of {@link AchievementBadge}. */
export interface AchievementBadgeProps {
  icon: IconName;
  /** Earned badges are warm and solid; locked ones are dim and show a padlock. */
  unlocked: boolean;
  /** Diameter in px. */
  size?: number;
}

/**
 * Round medal for one achievement. State is shown by shape as well as colour: a locked medal
 * carries a padlock instead of its pictogram. It is decorative; the card around it holds the text.
 *
 * @param props - See {@link AchievementBadgeProps}.
 * @returns A round, aria-hidden medal.
 */
export function AchievementBadge({ icon, unlocked, size = 52 }: AchievementBadgeProps) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`grid shrink-0 place-items-center rounded-full ${
        unlocked ? "bg-sun text-ink shadow-[inset_0_-3px_0_rgb(0_0_0/0.18)]" : "bg-paper/10 text-muted"
      }`}
    >
      <Icon name={unlocked ? icon : "lock"} size={Math.round(size * 0.5)} />
    </span>
  );
}
