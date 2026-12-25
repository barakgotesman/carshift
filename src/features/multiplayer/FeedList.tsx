import type { FeedEvent } from "../../game/multiplayer/protocol";
import { useI18n } from "../../hooks/useI18n";
import { feedText } from "./room-ui";

/** Props of {@link FeedList}. */
export interface FeedListProps {
  feed: readonly FeedEvent[];
  /** Most lines shown (newest first). */
  limit?: number;
}

/**
 * The live feed ("Dana cleared level 2 in 14 moves"), newest first. It is a polite live region, so
 * screen readers hear new lines without being interrupted.
 *
 * @param props - See {@link FeedListProps}.
 * @returns The feed, or nothing while it is empty.
 */
export function FeedList({ feed, limit = 6 }: FeedListProps) {
  const { t } = useI18n();
  const lines = [...feed].reverse().slice(0, limit);
  if (lines.length === 0) return null;
  return (
    <section aria-label={t("mp.feed")} className="flex flex-col gap-1.5">
      <h2 className="text-xs font-bold uppercase tracking-wider text-muted">{t("mp.feed")}</h2>
      <ol aria-live="polite" className="flex flex-col gap-1 text-sm">
        {lines.map((event, i) => (
          <li key={event.id} className={i === 0 ? "font-semibold" : "text-muted"}>
            {feedText(event, t)}
          </li>
        ))}
      </ol>
    </section>
  );
}
