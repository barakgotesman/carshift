import { useState } from "react";
import { PlateKey } from "../../components/common/PlateKey";
import { CODE_ALPHABET, CODE_LENGTH, MAX_NAME_LENGTH, cleanName } from "../../game/multiplayer/protocol";
import { useI18n } from "../../hooks/useI18n";
import { playSound } from "../../hooks/useSound";
import { multiplayerSeatRepository } from "../../storage/multiplayer-seat-repository";

/** Props of {@link EntryScreen}. */
export interface EntryScreenProps {
  /** Code from an invite link, filled in for the player. */
  initialCode?: string;
  /** A request is on its way (connecting, or waiting for the server). */
  busy: boolean;
  /** Translated message to show above the form (an error, or why the last room closed). */
  notice?: string;
  onCreate(name: string): void;
  onJoin(code: string, name: string): void;
}

/**
 * Keeps only the characters a room code can have, upper-cased, so a code typed in lower case or
 * with spaces still works.
 *
 * @param raw - What was typed.
 * @returns The cleaned code (at most {@link CODE_LENGTH} characters).
 */
function cleanCode(raw: string): string {
  return [...raw.toUpperCase()].filter((c) => CODE_ALPHABET.includes(c)).join("").slice(0, CODE_LENGTH);
}

/**
 * First "Play together" screen: a nickname, then either a new room or a friend's room code.
 *
 * @param props - See {@link EntryScreenProps}.
 * @returns The entry form.
 */
export function EntryScreen({ initialCode = "", busy, notice, onCreate, onJoin }: EntryScreenProps) {
  const { t } = useI18n();
  const [name, setName] = useState(() => multiplayerSeatRepository.loadName());
  const [code, setCode] = useState(() => cleanCode(initialCode));
  const clean = cleanName(name);
  const invited = cleanCode(initialCode).length === CODE_LENGTH;

  /** Remembers the name for next time and runs the chosen action. */
  const withName = (run: (name: string) => void) => {
    if (!clean) return;
    playSound("ui-click");
    multiplayerSeatRepository.saveName(clean);
    run(clean);
  };

  const joinForm = (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (code.length === CODE_LENGTH) withName((n) => onJoin(code, n));
      }}
    >
      <h2 className="font-display text-lg font-black uppercase">{t("mp.joinTitle")}</h2>
      <label className="flex flex-col gap-1 text-sm font-bold">
        {t("mp.codeLabel")}
        <input
          value={code}
          dir="ltr"
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          maxLength={CODE_LENGTH + 4}
          onChange={(event) => setCode(cleanCode(event.target.value))}
          className="min-h-12 w-full rounded-md border border-current/20 bg-transparent px-3 text-center font-display text-2xl font-black tracking-[0.3em] text-current"
        />
      </label>
      <PlateKey type="submit" tone={invited ? "orange" : "blue"} size={invited ? "lg" : "md"} icon="go" disabled={busy || !clean || code.length !== CODE_LENGTH}>
        {t("mp.join")}
      </PlateKey>
    </form>
  );

  return (
    <div className="flex flex-col gap-5">
      <section className="plate plate-night bolts flex flex-col gap-3 p-5">
        <h1 className="font-display text-3xl font-black uppercase" style={{ fontStretch: "122%" }}>
          {t("mp.title")}
        </h1>
        <p className="text-muted">{t("mp.intro")}</p>
      </section>

      {notice ? (
        <p role="alert" className="well px-4 py-3 text-sm font-semibold">
          {notice}
        </p>
      ) : null}

      <section className="plate plate-night flex flex-col gap-5 p-5">
        <label className="flex flex-col gap-1 text-sm font-bold">
          {t("mp.nameLabel")}
          <input
            value={name}
            maxLength={MAX_NAME_LENGTH + 8}
            autoComplete="nickname"
            onChange={(event) => setName(event.target.value)}
            className="min-h-12 w-full rounded-md border border-current/20 bg-transparent px-3 text-lg text-current"
          />
          <span className="text-xs font-normal text-muted">{t("mp.nameNote")}</span>
        </label>

        {/* An invite link puts joining first; otherwise creating a room is the main action. */}
        {invited ? joinForm : null}
        <PlateKey
          tone={invited ? "paper" : "orange"}
          size={invited ? "md" : "lg"}
          icon="plus"
          disabled={busy || !clean}
          onClick={() => withName(onCreate)}
        >
          {t("mp.create")}
        </PlateKey>
        {invited ? null : joinForm}
      </section>

      <p className="text-sm text-muted">{t("mp.notPersonal")}</p>
    </div>
  );
}
