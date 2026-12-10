/**
 * The real {@link AdminDb}: Firebase Authentication for account ids and sign-in dates, Firestore for
 * each player's cloud save. Admin access bypasses the Firestore rules, which stay closed to every
 * client. Nothing here writes anything.
 */
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { adminApp } from "./admin-db.js";
import { MAX_PLAYERS, parseAdminUids, toAdminPlayer, type AdminDb, type AdminEnv, type AdminPlayer } from "./admin-core.js";

/** Firestore `getAll` takes many references at once; this keeps each call a sensible size. */
const READ_BATCH = 300;

/**
 * Builds the production admin environment.
 *
 * @returns The database and the admin list from `ADMIN_UIDS`.
 */
export function createAdminEnv(): AdminEnv {
  const app = adminApp();
  const auth = getAuth(app);
  const firestore = getFirestore(app);
  const db: AdminDb = {
    async verifyIdToken(idToken) {
      try {
        // `true` also checks that the token was not revoked.
        return (await auth.verifyIdToken(idToken, true)).uid;
      } catch {
        return undefined;
      }
    },

    async listPlayers() {
      // Page through the accounts (1000 per page) until the cap or the end.
      const accounts: { uid: string; createdAt?: string; lastSignInAt?: string }[] = [];
      let truncated = false;
      let pageToken: string | undefined;
      do {
        const page = await auth.listUsers(1000, pageToken);
        for (const user of page.users) {
          if (accounts.length >= MAX_PLAYERS) {
            truncated = true;
            break;
          }
          const created = Date.parse(user.metadata.creationTime);
          const lastSignIn = Date.parse(user.metadata.lastSignInTime);
          accounts.push({
            uid: user.uid,
            ...(Number.isNaN(created) ? {} : { createdAt: new Date(created).toISOString() }),
            ...(Number.isNaN(lastSignIn) ? {} : { lastSignInAt: new Date(lastSignIn).toISOString() }),
          });
        }
        pageToken = truncated ? undefined : page.pageToken;
      } while (pageToken);

      // One batched read per group of players for their small `sync/state` document.
      const players: AdminPlayer[] = [];
      for (let start = 0; start < accounts.length; start += READ_BATCH) {
        const group = accounts.slice(start, start + READ_BATCH);
        const snapshots = await firestore.getAll(
          ...group.map((account) => firestore.collection("users").doc(account.uid).collection("sync").doc("state")),
        );
        group.forEach((account, index) => players.push(toAdminPlayer(account, snapshots[index]?.data())));
      }
      return { players, truncated };
    },
  };
  return { db, adminUids: parseAdminUids(process.env.ADMIN_UIDS) };
}
