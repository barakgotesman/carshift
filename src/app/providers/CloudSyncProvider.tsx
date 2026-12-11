import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getLevelNumber } from "../../data/level-packs";
import type { CloudBackend, CloudBackendLoader } from "../../services/cloud/cloud-backend";
import { CloudError } from "../../services/cloud/cloud-store";
import { clearLocalSave, readLocalSave, writeLocalSave } from "../../services/cloud/local-save";
import type { SyncChoice } from "../../services/cloud/save-summary";
import { CloudSyncEngine, type SyncStatus } from "../../services/cloud/sync-engine";
import { addHints } from "../../game/hints/hint-stock";
import { hintRepository } from "../../storage/hint-repository";
import { notifyRemoteApplied, onLocalChange } from "../../storage/change-events";
import { deviceBackupRepository } from "../../storage/device-backup-repository";
import { startRecordingChanges, syncMetaRepository } from "../../storage/sync-meta-repository";
import { CloudSyncContext, type CloudSyncValue } from "./cloud-sync-context";

/**
 * Credits hints friends gave to this device's allowance. The save is a real local change, so it
 * is uploaded like any other; screens showing the count are told to read it again.
 *
 * @param count - How many hints the cloud just handed over.
 */
function applyFriendHints(count: number): void {
  hintRepository.save(addHints(hintRepository.load(), count, Date.now()));
  notifyRemoteApplied();
}

/** How long after pressing "Sign in" a page load still counts as coming back from Google. */
const SIGN_IN_RETURN_WINDOW_MS = 10 * 60 * 1000;

/** Props of {@link CloudSyncProvider}. */
export interface CloudSyncProviderProps {
  /** Loads the cloud backend on first use; resolves to `undefined` when cloud save is unavailable. */
  loadBackend: CloudBackendLoader;
  /** Whether cloud save is configured in this build. When false nothing is ever loaded. */
  available: boolean;
  children: ReactNode;
}

/**
 * Owns cloud save for the whole app. It always keeps the change bookkeeping up to date, so a
 * player who signs in later is compared correctly with the cloud; everything else (loading
 * Firebase, signing in, syncing) happens only when cloud save is available and the player has
 * signed in or asks to.
 *
 * @param props - See {@link CloudSyncProviderProps}.
 * @returns The provider element.
 */
export function CloudSyncProvider({ loadBackend, available, children }: CloudSyncProviderProps) {
  const [status, setStatus] = useState<SyncStatus>({ kind: "idle" });
  const [signedIn, setSignedIn] = useState(false);
  // Name and photo for display only: held in memory while signed in, never written anywhere.
  const [profile, setProfile] = useState<CloudSyncValue["profile"]>(undefined);
  const [friendHints, setFriendHints] = useState<CloudSyncValue["friendHints"]>(undefined);
  const backendRef = useRef<CloudBackend | undefined>(undefined);
  const engineRef = useRef<CloudSyncEngine | undefined>(undefined);
  const authStopRef = useRef<(() => void) | undefined>(undefined);

  /**
   * Loads the backend once and starts listening for sign-in changes.
   *
   * @returns The backend, or `undefined` when unavailable.
   */
  const ensureBackend = useCallback(async (): Promise<CloudBackend | undefined> => {
    if (!available) return undefined;
    if (backendRef.current) return backendRef.current;
    const backend = await loadBackend();
    if (!backend) return undefined;
    backendRef.current = backend;
    authStopRef.current = backend.auth.onAuthChange((user) => {
      if (!user) {
        // Signed out elsewhere (another tab, or the session expired): stop syncing.
        engineRef.current?.dispose();
        engineRef.current = undefined;
        setSignedIn(false);
        setProfile(undefined);
        setStatus({ kind: "idle" });
        return;
      }
      setProfile({
        uid: user.uid,
        ...(user.displayName ? { name: user.displayName } : {}),
        ...(user.photoURL ? { photoUrl: user.photoURL } : {}),
        ...(user.memberSince ? { memberSince: user.memberSince } : {}),
      });
      // A new sign-in (or a restored session): start a fresh engine for this account.
      engineRef.current?.dispose();
      const engine = new CloudSyncEngine({
        store: backend.createStore(user.uid),
        readLocal: readLocalSave,
        writeLocal: writeLocalSave,
        clearLocal: clearLocalSave,
        meta: syncMetaRepository,
        deviceBackup: deviceBackupRepository,
        levelNumberOf: (id) => getLevelNumber(id) || undefined,
        applyGifts: applyFriendHints,
        now: () => new Date(),
      });
      engineRef.current = engine;
      engine.subscribe(setStatus);
      engine.subscribeGifts((count) => setFriendHints((previous) => ({ id: (previous?.id ?? 0) + 1, count })));
      setSignedIn(true);
      syncMetaRepository.save({ ...syncMetaRepository.load(), signedIn: true });
      void engine.signIn(user.uid);
    });
    return backend;
  }, [available, loadBackend]);

  // Keep the change bookkeeping current and react to what the player does, whether or not
  // anyone is signed in.
  useEffect(() => {
    const stopRecording = startRecordingChanges();
    const stopListening = onLocalChange(() => engineRef.current?.localChanged());
    const onVisibility = () => {
      // Hidden: flush a waiting change now. Visible: pull other devices' changes.
      if (document.visibilityState === "hidden") void engineRef.current?.flush();
      else void engineRef.current?.refresh();
    };
    const onOnline = () => void engineRef.current?.refresh();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", onOnline);
    window.addEventListener("pagehide", onVisibility);
    return () => {
      stopRecording();
      stopListening();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("pagehide", onVisibility);
      authStopRef.current?.();
      engineRef.current?.dispose();
    };
  }, []);

  // Restore a session from an earlier visit, or finish a sign-in that left the page (iPhone
  // redirect). Players who never signed in never load Firebase.
  useEffect(() => {
    if (!available) return;
    const meta = syncMetaRepository.load();
    // A sign-in started in the last few minutes may be coming back from Google: Firebase must
    // be loaded for it to call getRedirectResult, otherwise the player returns still signed out.
    const startedMs = meta.signInStartedAt ? Date.parse(meta.signInStartedAt) : Number.NaN;
    const returningFromSignIn = Number.isFinite(startedMs) && Date.now() - startedMs < SIGN_IN_RETURN_WINDOW_MS;
    if (meta.signInStartedAt) {
      // One use only, so a cancelled sign-in does not load Firebase on every later visit.
      const { signInStartedAt: _consumed, ...rest } = meta;
      void _consumed;
      syncMetaRepository.save(rest);
    }
    if (meta.signedIn || returningFromSignIn) void ensureBackend();
  }, [available, ensureBackend]);

  const signIn = useCallback(async () => {
    // Written before leaving the page: a redirect never returns to this function.
    syncMetaRepository.save({ ...syncMetaRepository.load(), signInStartedAt: new Date().toISOString() });
    const backend = await ensureBackend();
    if (!backend) return;
    try {
      await backend.auth.signInWithGoogle();
    } catch (error) {
      // Closing the sign-in window is a normal choice, not an error to show.
      if (!(error instanceof CloudError && error.code === "sign-in-cancelled")) {
        setStatus({ kind: "error", code: error instanceof CloudError ? error.code : "unknown" });
      }
    }
  }, [ensureBackend]);

  const finishSignOut = useCallback(async () => {
    syncMetaRepository.save({ ...syncMetaRepository.load(), signedIn: false });
    engineRef.current?.dispose();
    engineRef.current = undefined;
    setSignedIn(false);
    setProfile(undefined);
    setStatus({ kind: "idle" });
    await backendRef.current?.auth.signOut();
  }, []);

  const signOut = useCallback(
    async (keepLocal: boolean) => {
      const engine = engineRef.current;
      if (!engine) return;
      await engine.signOut(keepLocal);
      // The engine reports an error and stays signed in when it could not upload the last changes.
      if (engine.getStatus().kind === "idle") await finishSignOut();
    },
    [finishSignOut],
  );

  const syncNow = useCallback(async () => {
    await engineRef.current?.syncNow();
  }, []);

  const resolveChoice = useCallback(
    async (choice: SyncChoice | "cancel") => {
      const engine = engineRef.current;
      if (!engine) return;
      await engine.resolveChoice(choice);
      if (choice === "cancel") await finishSignOut();
    },
    [finishSignOut],
  );

  const getIdToken = useCallback(async () => {
    try {
      return await backendRef.current?.auth.getIdToken();
    } catch {
      return undefined;
    }
  }, []);

  const deleteAccount = useCallback(async () => {
    const backend = backendRef.current;
    const engine = engineRef.current;
    if (!backend || !engine) return;
    // Firebase requires a recent sign-in before deleting an account.
    await backend.auth.reauthenticate();
    await engine.deleteCloudData();
    await backend.auth.deleteAccount();
    await finishSignOut();
  }, [finishSignOut]);

  const value = useMemo<CloudSyncValue>(
    () => ({ available, signedIn, profile, status, signIn, signOut, syncNow, resolveChoice, getIdToken, friendHints, deleteAccount }),
    [available, signedIn, profile, status, signIn, signOut, syncNow, resolveChoice, getIdToken, friendHints, deleteAccount],
  );
  return <CloudSyncContext.Provider value={value}>{children}</CloudSyncContext.Provider>;
}
