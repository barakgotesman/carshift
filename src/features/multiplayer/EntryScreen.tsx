import { useState } from "react";
import { LanguageSwitcher } from "../../components/common/LanguageSwitcher";
import { PlateKey } from "../../components/common/PlateKey";
import { CODE_ALPHABET, CODE_LENGTH, MAX_NAME_LENGTH, cleanName } from "../../game/multiplayer/protocol";
import { useI18n } from "../../hooks/useI18n";
import { playSound } from "../../hooks/useSound";
import { useCloudSync } from "../../hooks/useCloudSync";
import { multiplayerSeatRepository } from "../../storage/multiplayer-seat-repository";
import { PlayerBadge } from "./PlayerList";

/** Props of {@link EntryScreen}. */
export interface EntryScreenProps {
  /** Code from an invite link, filled in for the player. */
  initialCode?: string;
  /** A request is on its way (connecting, or waiting for the server). */
  busy: boolean;
  /** Translated message to show above the form (an error, or why the last room closed). */
  notice?: string;
  /** The server just refused the code that was tried (no such room, full, already started). */
  refused?: boolean;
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
 * First "Play together" screen. The nickname comes first (with a live preview of the badge the room
 * will see), then the two ways in: start a new room (the one orange key) or join with a friend's
 * code (field and key on one row). An invite link turns the screen around: joining that room is the
 * main action and starting a room becomes a quiet link.
 *
 * @param props - See {@link EntryScreenProps}.
 * @returns The entry screen.
 */
export function EntryScreen({ initialCode = "", busy, notice, refused = false, onCreate, onJoin }: EntryScreenProps) {
  const { t } = useI18n();
  const [name, setName] = useState(() => multiplayerSeatRepository.loadName());
  // Signed in with Google: the first name is filled in for the player (they can still change it). It is
  // read at sign-in, held in memory only, and never saved as the remembered nickname (CLAUDE.md, section 28).
  const { profile } = useCloudSync();
  const googleFirst = cleanName(profile?.name?.trim().split(/s+/)[0] ?? "");
  const [prefilled, setPrefilled] = useState(false);
  // The profile arrives after the first render: fill an empty field once, when it does.
  if (!prefilled && googleFirst && !name) {
    setPrefilled(true);
    setName(googleFirst);
  }
  const invitedCode = cleanCode(initialCode).length === CODE_LENGTH ? cleanCode(initialCode) : "";
  const [code, setCode] = useState(invitedCode);
  const clean = cleanName(name);
  // The last code sent: once the server refuses it, Join stays off until the player types another.
  const [triedCode, setTriedCode] = useState("");
  const codeReady = code.length === CODE_LENGTH && !(refused && code === triedCode);

  /** Remembers the name for next time and runs the chosen action. */
  const withName = (run: (name: string) => void) => {
    if (!clean) return;
    playSound("ui-click");
    // A name the player typed is remembered for next time; the untouched Google first name is not stored.
    if (clean !== googleFirst) multiplayerSeatRepository.saveName(clean);
    run(clean);
  };

  const nameField = (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="mp-name" className="text-xs font-bold uppercase tracking-wider text-muted">
        {t("mp.nameLabel")}
      </label>
      <div className="flex items-center gap-3">
        {/* Live preview of the badge the others will see (the room picks the real colour). */}
        <span title={t("mp.namePreview")} className="shrink-0">
          <PlayerBadge player={{ name: clean || "?", color: 0 }} size={44} />
        </span>
        <input
          id="mp-name"
          value={name}
          maxLength={MAX_NAME_LENGTH + 8}
          autoComplete="nickname"
          placeholder={t("mp.namePlaceholder")}
          enterKeyHint="done"
          onChange={(event) => setName(event.target.value)}
          className="well min-h-12 w-full min-w-0 px-3 text-lg font-bold text-paper outline-none placeholder:text-muted focus-visible:ring-2 focus-visible:ring-sun"
        />
      </div>
      <p className="text-xs text-muted">{t("mp.nameNote")}</p>
    </div>
  );

  const joinForm = (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!codeReady) return;
        setTriedCode(code);
        withName((n) => onJoin(code, n));
      }}
    >
      <label htmlFor="mp-code" className="text-xs font-bold uppercase tracking-wider text-muted">
        {t("mp.codeLabel")}
      </label>
      <div className="flex items-stretch gap-2">
        <input
          id="mp-code"
          value={code}
          dir="ltr"
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="go"
          placeholder="ABC234"
          maxLength={CODE_LENGTH + 4}
          aria-describedby="mp-code-note"
          onChange={(event) => setCode(cleanCode(event.target.value))}
          className="well min-h-14 w-full min-w-0 px-3 text-center font-display text-2xl font-black uppercase tracking-[0.28em] text-sun outline-none placeholder:text-paper/20 focus-visible:ring-2 focus-visible:ring-sun"
        />
        <PlateKey type="submit" tone="blue" icon="go" disabled={busy || !clean || !codeReady} className="shrink-0">
          {t("mp.join")}
        </PlateKey>
      </div>
      <p id="mp-code-note" className="text-xs text-muted">
        {t("mp.joinNote")}
      </p>
    </form>
  );

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="font-display text-3xl font-black uppercase leading-none" style={{ fontStretch: "122%" }}>
            {t("mp.title")}
          </h1>
          <p className="text-sm text-muted">{t("mp.entryIntro")}</p>
        </div>
        {/* A friend's invite often opens in the wrong language: switch it here, without leaving the invite. */}
        <LanguageSwitcher />
      </header>

      {notice ? (
        <p role="alert" className="well px-4 py-3 text-sm font-semibold">
          {notice}
        </p>
      ) : null}

      {invitedCode ? (
        <section className="plate plate-night bolts flex flex-col gap-5 p-5">
          <div className="flex flex-col items-center gap-1 text-center">
            <h2 className="text-sm font-bold text-muted">{t("mp.invited")}</h2>
            <span dir="ltr" className="font-display text-4xl font-black tracking-[0.28em] text-sun">
              {invitedCode}
            </span>
          </div>
          {nameField}
          <PlateKey
            tone="orange"
            size="lg"
            icon="go"
            disabled={busy || !clean}
            onClick={() => withName((n) => onJoin(invitedCode, n))}
          >
            {t("mp.join")}
          </PlateKey>
          <button
            type="button"
            disabled={busy || !clean}
            onClick={() => withName(onCreate)}
            className="min-h-11 self-center text-sm font-semibold text-muted underline underline-offset-4 hover:text-paper disabled:opacity-50"
          >
            {t("mp.createInstead")}
          </button>
        </section>
      ) : (
        <section className="plate plate-night bolts flex flex-col gap-5 p-5">
          {nameField}
          <div className="flex flex-col gap-2">
            <PlateKey tone="orange" size="lg" icon="plus" disabled={busy || !clean} onClick={() => withName(onCreate)}>
              {t("mp.create")}
            </PlateKey>
            <p className="text-center text-xs text-muted">{t("mp.newRoomNote")}</p>
          </div>
          {/* A rule with the word in the gap: the two ways in are alternatives. */}
          <div aria-hidden="true" className="flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-muted">
            <span className="h-px flex-1 bg-paper/15" />
            {t("mp.or")}
            <span className="h-px flex-1 bg-paper/15" />
          </div>
          {joinForm}
        </section>
      )}

      <p className="text-xs text-muted">{t("mp.notPersonal")}</p>
    </div>
  );
}
