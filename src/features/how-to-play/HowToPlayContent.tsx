import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "../../components/common/Icon";
import { PlateKey } from "../../components/common/PlateKey";
import { StarRating } from "../../components/common/StarRating";
import { useI18n } from "../../hooks/useI18n";
import type { MessageKey } from "../../i18n";
import { DemoBoard } from "./DemoBoard";
import { DEMOS, type DemoDefinition } from "./demos";

/** The three tools a player can reach from the game's control deck. */
const TOOLS: { icon: IconName; key: MessageKey }[] = [
  { icon: "undo", key: "howto.tools.undo" },
  { icon: "restart", key: "howto.tools.restart" },
  { icon: "hint", key: "howto.tools.hint" },
];

/** One screen of the lesson: an animated board, or the tools, or how stars work. */
type Lesson = { kind: "demo"; demo: DemoDefinition } | { kind: "tools" } | { kind: "stars" };

/** The lessons in order: the five animated ideas, then the tools, then the stars. */
const LESSONS: readonly Lesson[] = [
  ...DEMOS.map((demo) => ({ kind: "demo" as const, demo })),
  { kind: "tools" },
  { kind: "stars" },
];

/** Props of {@link HowToPlayContent}. */
export interface HowToPlayContentProps {
  /** Shown in place of "Next" on the last lesson: where the player goes when they have read it all. */
  finish: ReactNode;
  /** Draw it on its own plate (the page). Inside a dialog, which already is a plate, leave it plain. */
  framed?: boolean;
}

/**
 * The How to play lessons, one at a time: a big animated board with a short title and sentence, a
 * progress row, and Back / Next keys. One card on screen keeps it calm on a phone. It is shared by the
 * How to play page and by the help dialog opened from the game screen.
 *
 * @param props - See {@link HowToPlayContentProps}.
 * @returns The lesson card.
 */
export function HowToPlayContent({ finish, framed = true }: HowToPlayContentProps) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const lesson = LESSONS[index]!;
  const last = index === LESSONS.length - 1;

  const title: MessageKey = lesson.kind === "demo" ? lesson.demo.titleKey : lesson.kind === "tools" ? "howto.tools.title" : "howto.stars.title";

  return (
    // Wide screens get two columns (board left, words right) so the card is short enough to never scroll.
    <div className={`mx-auto flex w-full max-w-md flex-col gap-4 lg:max-w-3xl ${framed ? "plate plate-night bolts p-4 sm:p-5" : ""}`}>
      {/* Progress: lamps are a shape cue, and the sentence says it in words for screen readers. */}
      <div className="flex items-center justify-between gap-3">
        <div aria-hidden="true" className="flex gap-1.5">
          {LESSONS.map((_, i) => (
            <span
              key={i}
              className="h-2.5 w-2.5 rounded-[2px]"
              style={{ background: i <= index ? "rgb(var(--c-sun))" : "rgb(var(--c-paper) / 0.15)" }}
            />
          ))}
        </div>
        <span className="text-xs font-bold uppercase tracking-wider text-muted">
          {t("howto.step", { n: index + 1, total: LESSONS.length })}
        </span>
      </div>

      {/* The lesson itself. `aria-live` announces the new title and sentence when Next is pressed. */}
      {/* The fixed lg height stops the dialog jumping between lessons whose pictures differ in size. */}
      <div aria-live="polite" className="flex min-h-[22rem] flex-col gap-3 lg:min-h-[16rem] lg:flex-row lg:items-center lg:gap-8">
        <div className="flex min-h-[15rem] items-center justify-center lg:min-h-0 lg:flex-1">
          {lesson.kind === "demo" ? (
            // Keyed by lesson, so each one starts from its first frame.
            <DemoBoard key={lesson.demo.id} demo={lesson.demo} />
          ) : lesson.kind === "tools" ? (
            <ul className="flex w-full list-none flex-col gap-3">
              {TOOLS.map(({ icon, key }) => (
                <li key={icon} className="flex items-center gap-3 text-sm">
                  <span aria-hidden="true" className="well grid h-11 w-11 shrink-0 place-items-center text-sun">
                    <Icon name={icon} size={24} />
                  </span>
                  <span>{t(key)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <StarRating stars={3} size={52} animate={false} label={t("complete.stars", { n: 3 })} />
          )}
        </div>
        <div className="flex flex-col gap-3 lg:flex-1">
          <h2 className="font-display text-xl font-black uppercase leading-tight tracking-wide">{t(title)}</h2>
          {lesson.kind === "demo" ? <p className="text-sm text-muted">{t(lesson.demo.bodyKey)}</p> : null}
          {lesson.kind === "stars" ? <p className="text-sm text-muted">{t("howto.stars.body")}</p> : null}
        </div>
      </div>

      <div className="flex gap-3">
        <PlateKey tone="paper" disabled={index === 0} onClick={() => setIndex(index - 1)} className="flex-1">
          {t("howto.back")}
        </PlateKey>
        {last ? (
          <div className="flex flex-1">{finish}</div>
        ) : (
          <PlateKey tone="orange" onClick={() => setIndex(index + 1)} className="flex-1">
            {t("howto.next")}
          </PlateKey>
        )}
      </div>
    </div>
  );
}
