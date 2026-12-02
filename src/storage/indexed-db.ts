import { StorageError, toStorageError } from "./errors";

/** Database name and version. Bump the version only together with an upgrade step. */
export const DB_NAME = "carshift";
export const DB_VERSION = 1;
/** Object store holding user-created and imported levels, keyed by level id. */
export const LEVELS_STORE = "levels";

let dbPromise: Promise<IDBDatabase> | undefined;

/**
 * Opens (and on first use creates) the CarShift database. The connection is
 * shared by every repository.
 *
 * @returns The open database.
 * @throws StorageError if IndexedDB is missing, blocked or fails to open.
 */
export function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new StorageError("unavailable", "IndexedDB is not available."));
      return;
    }
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch (error) {
      reject(toStorageError(error));
      return;
    }
    // Runs for a brand-new database and for every future version bump.
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(LEVELS_STORE)) {
        db.createObjectStore(LEVELS_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      // Another tab upgrading the schema must not be blocked by this connection.
      db.onversionchange = () => {
        db.close();
        dbPromise = undefined;
      };
      resolve(db);
    };
    request.onerror = () => reject(toStorageError(request.error));
    request.onblocked = () =>
      reject(new StorageError("unavailable", "Database upgrade is blocked by another tab."));
  });
  // Allow a retry on the next call if opening failed.
  dbPromise.catch(() => {
    dbPromise = undefined;
  });
  return dbPromise;
}

/**
 * Runs one request against an object store inside its own transaction.
 *
 * @param mode - Transaction mode.
 * @param run - Creates the request on the store.
 * @returns The request's result, resolved once the transaction has committed.
 * @throws StorageError on any failure (including quota errors).
 */
export async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    try {
      const tx = db.transaction(LEVELS_STORE, mode);
      const request = run(tx.objectStore(LEVELS_STORE));
      let result: T;
      request.onsuccess = () => {
        result = request.result;
      };
      // Resolve on commit, not on request success, so a failed commit is reported.
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(toStorageError(tx.error ?? request.error));
      tx.onabort = () => reject(toStorageError(tx.error ?? request.error));
    } catch (error) {
      reject(toStorageError(error));
    }
  });
}

/** Closes the shared connection and forgets it (used by tests). */
export async function closeDbForTests(): Promise<void> {
  if (!dbPromise) return;
  const db = await dbPromise.catch(() => undefined);
  db?.close();
  dbPromise = undefined;
}
