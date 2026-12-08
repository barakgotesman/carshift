import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  Timestamp,
  writeBatch,
  type CollectionReference,
  type Firestore,
} from "firebase/firestore/lite";
import { CloudError, type CloudStore } from "./cloud-store";
import { toCloudError } from "./firebase-errors";
import { BACKUP_TTL_MS, chunk, isBackupExpired, planMapWrites, type MapOp } from "./map-plan";
import {
  EMPTY_SAVE,
  mapDocId,
  parseCloudMap,
  parseCloudState,
  toCloudMap,
  toCloudState,
  type MapRecord,
  type SaveData,
} from "./snapshot";

/** Claimed friend hints are kept this long (the server counts them for its 24 hour limit), then removed. */
const GIFT_KEEP_MS = 2 * 24 * 60 * 60 * 1000;
/** Writes per batch or transaction. Firestore allows 500; this leaves room for the state document. */
const WRITE_LIMIT = 400;
/**
 * Safety copies are kept for 30 days. Each records its `expiresAt`, and `deleteExpiredBackups` removes
 * old ones (Firestore's own TTL auto-delete needs billing, so the app does it at sign-in).
 */
export const CLOUD_BACKUP_TTL_MS = BACKUP_TTL_MS;

/**
 * Opens one account's data in Firestore (Lite client: smaller than the full SDK, and the
 * app does not need its offline cache because local storage is already the offline copy).
 *
 * Layout, all under `users/{uid}`:
 * - `sync/state`: progress, last played, settings, hints, deletion records.
 * - `maps/{id}`: one document per map, so a big library never hits the 1 MB document limit.
 * - `backups/{time}` and `backups/{time}/maps/{id}`: safety copies made before a replace.
 * - `hintGifts/{id}`: hints friends gave through the hint link. Written only by the server;
 *   the player claims them here.
 *
 * Security comes from the Firestore rules (an account can only touch its own `users/{uid}`),
 * not from this code. Everything read back is validated like imported data.
 *
 * @param db - The Firestore Lite instance.
 * @param uid - The signed-in account.
 * @returns A store that only touches that account's documents.
 */
export function createFirestoreStore(db: Firestore, uid: string): CloudStore {
  const stateRef = doc(db, "users", uid, "sync", "state");
  const mapsCollection = collection(db, "users", uid, "maps");

  /**
   * Runs a cloud operation and turns any failure into a {@link CloudError}.
   *
   * @param work - The operation.
   * @returns Its result.
   * @throws CloudError.
   */
  async function guard<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      throw toCloudError(error);
    }
  }

  /**
   * Reads every map document, skipping damaged ones and any whose id does not match its level.
   *
   * @returns The valid maps keyed by level id.
   */
  async function readMaps(): Promise<Record<string, MapRecord>> {
    const snapshot = await getDocs(mapsCollection);
    const maps: Record<string, MapRecord> = {};
    for (const document of snapshot.docs) {
      const map = parseCloudMap(document.data());
      // The document id must be the encoded level id, so one document cannot pose as another.
      if (map && mapDocId(map.level.id) === document.id) maps[map.level.id] = map;
    }
    return maps;
  }

  /**
   * Applies map writes in batches.
   *
   * @param ops - The writes to make.
   */
  async function applyMapOps(ops: readonly MapOp[]): Promise<void> {
    for (const group of chunk(ops, WRITE_LIMIT)) {
      const batch = writeBatch(db);
      for (const op of group) {
        const ref = doc(db, "users", uid, "maps", mapDocId(op.kind === "set" ? op.map.level.id : op.id));
        if (op.kind === "set") batch.set(ref, toCloudMap(op.map));
        else batch.delete(ref);
      }
      await batch.commit();
    }
  }

  /**
   * Deletes every document of a collection.
   *
   * @param reference - The collection.
   */
  async function deleteCollection(reference: CollectionReference): Promise<void> {
    const snapshot = await getDocs(reference);
    for (const group of chunk(snapshot.docs, WRITE_LIMIT)) {
      const batch = writeBatch(db);
      for (const document of group) batch.delete(document.ref);
      await batch.commit();
    }
  }

  return {
    readSave: () =>
      guard(async () => {
        const [stateSnapshot, maps] = await Promise.all([getDoc(stateRef), readMaps()]);
        if (!stateSnapshot.exists()) return Object.keys(maps).length > 0 ? { ...EMPTY_SAVE, maps } : undefined;
        const state = parseCloudState(stateSnapshot.data());
        // A damaged state document must never be mistaken for "empty": the next write would
        // overwrite whatever is left of it.
        if (!state) throw new CloudError("unknown", "The saved state in the cloud is unreadable.");
        return { ...state, maps };
      }),

    updateSave: (update) =>
      guard(async () => {
        const mapsBefore = await readMaps();
        let written: SaveData = EMPTY_SAVE;
        let leftover: MapOp[] = [];
        // A transaction re-runs this whole function when another device changes the state
        // document first, so the merge always starts from the latest copy. The two lines that
        // assign `written` and `leftover` are overwritten on each retry.
        await runTransaction(db, async (transaction) => {
          const snapshot = await transaction.get(stateRef);
          const state = snapshot.exists() ? parseCloudState(snapshot.data()) : { progress: {}, deletedMaps: {} };
          if (!state) throw new CloudError("unknown", "The saved state in the cloud is unreadable.");
          const next = update({ ...state, maps: mapsBefore });
          transaction.set(stateRef, toCloudState(next));
          const ops = planMapWrites(mapsBefore, next.maps);
          // A transaction holds at most 500 writes; the rest are applied right after. Every map
          // write is idempotent and compared by save time, so a retry or a gap is harmless.
          for (const op of ops.slice(0, WRITE_LIMIT)) {
            const ref = doc(db, "users", uid, "maps", mapDocId(op.kind === "set" ? op.map.level.id : op.id));
            if (op.kind === "set") transaction.set(ref, toCloudMap(op.map));
            else transaction.delete(ref);
          }
          leftover = ops.slice(WRITE_LIMIT);
          written = next;
        });
        await applyMapOps(leftover);
        return written;
      }),

    replaceSave: (save) =>
      guard(async () => {
        const mapsBefore = await readMaps();
        const batch = writeBatch(db);
        batch.set(stateRef, toCloudState(save));
        await batch.commit();
        await applyMapOps(planMapWrites(mapsBefore, save.maps));
      }),

    writeBackup: (save, createdAt) =>
      guard(async () => {
        const id = createdAt.toISOString().replaceAll(/[:.]/g, "-");
        const backupRef = doc(db, "users", uid, "backups", id);
        const batch = writeBatch(db);
        batch.set(backupRef, {
          schemaVersion: 1,
          createdAt: createdAt.toISOString(),
          // When this passes, deleteExpiredBackups removes the copy (it runs at sign-in).
          expiresAt: Timestamp.fromMillis(createdAt.getTime() + CLOUD_BACKUP_TTL_MS),
          state: toCloudState(save),
        });
        await batch.commit();
        const mapOps = Object.values(save.maps);
        for (const group of chunk(mapOps, WRITE_LIMIT)) {
          const mapBatch = writeBatch(db);
          for (const map of group) mapBatch.set(doc(db, "users", uid, "backups", id, "maps", mapDocId(map.level.id)), toCloudMap(map));
          await mapBatch.commit();
        }
      }),

    deleteExpiredBackups: (now) =>
      guard(async () => {
        const backups = await getDocs(collection(db, "users", uid, "backups"));
        let removed = 0;
        for (const backup of backups.docs) {
          const data = backup.data();
          const expiresAt: unknown = data.expiresAt;
          if (!isBackupExpired({ ...(expiresAt instanceof Timestamp ? { expiresAtMs: expiresAt.toMillis() } : {}), createdAt: data.createdAt }, now.getTime())) continue;
          // The maps inside a copy are separate documents: delete them with it, or they would be left behind.
          await deleteCollection(collection(db, "users", uid, "backups", backup.id, "maps"));
          const batch = writeBatch(db);
          batch.delete(backup.ref);
          await batch.commit();
          removed += 1;
        }
        return removed;
      }),

    claimGifts: () =>
      guard(async () => {
        const giftsCollection = collection(db, "users", uid, "hintGifts");
        const snapshot = await getDocs(giftsCollection);
        const nowMs = Date.now();
        let claimed = 0;
        for (const gift of snapshot.docs) {
          const data = gift.data();
          const claimedAt: unknown = data.claimedAt;
          if (typeof claimedAt === "string") {
            // The server only needs claimed gifts for the rolling 24 hour limit; clear them after two days.
            const claimedMs = Date.parse(claimedAt);
            if (Number.isFinite(claimedMs) && nowMs - claimedMs > GIFT_KEEP_MS) await deleteDoc(gift.ref);
            continue;
          }
          // The claim happens in a transaction: of two devices racing for the same gift, only one
          // sees it unclaimed, so the hint is credited once.
          const won = await runTransaction(db, async (transaction) => {
            const fresh = await transaction.get(gift.ref);
            if (!fresh.exists() || typeof fresh.data().claimedAt === "string") return false;
            transaction.update(gift.ref, { claimedAt: new Date(nowMs).toISOString() });
            return true;
          });
          if (won) claimed += 1;
        }
        return claimed;
      }),

    deleteAll: () =>
      guard(async () => {
        await deleteCollection(collection(db, "users", uid, "hintGifts"));
        const backups = await getDocs(collection(db, "users", uid, "backups"));
        for (const backup of backups.docs) {
          await deleteCollection(collection(db, "users", uid, "backups", backup.id, "maps"));
        }
        await deleteCollection(collection(db, "users", uid, "backups"));
        await deleteCollection(mapsCollection);
        await deleteCollection(collection(db, "users", uid, "sync"));
      }),
  };
}
