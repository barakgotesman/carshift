import { CloudError } from "./cloud-store";

/**
 * Turns anything Firebase (or the network) can throw into a {@link CloudError} the rest of
 * the app understands. The Firebase SDK itself is not imported here, so this stays testable
 * and out of the main bundle: it only reads the `code` string every Firebase error carries.
 *
 * @param error - Whatever was thrown.
 * @returns A CloudError (an existing one is returned as it is).
 */
export function toCloudError(error: unknown): CloudError {
  if (error instanceof CloudError) return error;
  const code = typeof error === "object" && error !== null && "code" in error ? String((error as { code: unknown }).code) : "";
  const message = error instanceof Error ? error.message : "Cloud request failed.";

  // The sign-in window was closed or replaced: the player's own choice, not a failure.
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request" || code === "auth/user-cancelled") {
    return new CloudError("sign-in-cancelled", message);
  }
  // The project itself is not ready (Authentication never turned on, the Google provider is
  // off, or this address is not in the authorized domains). Retrying cannot help, and the
  // generic "something went wrong" message would hide the real problem.
  if (
    code === "auth/configuration-not-found" ||
    code === "auth/operation-not-allowed" ||
    code === "auth/unauthorized-domain" ||
    code === "auth/invalid-api-key" ||
    code === "auth/api-key-not-valid.-please-pass-a-valid-api-key."
  ) {
    return new CloudError("not-configured", message);
  }
  // Network trouble: the request never reached the server, so retrying later makes sense.
  if (
    code === "unavailable" ||
    code === "deadline-exceeded" ||
    code === "auth/network-request-failed" ||
    (typeof navigator !== "undefined" && navigator.onLine === false) ||
    (error instanceof TypeError && /fetch|network/i.test(error.message))
  ) {
    return new CloudError("offline", message);
  }
  // The server understood the request and refused it.
  if (
    code === "permission-denied" ||
    code === "unauthenticated" ||
    code === "auth/requires-recent-login" ||
    code === "auth/user-token-expired" ||
    code === "auth/user-disabled" ||
    code === "auth/popup-blocked"
  ) {
    return new CloudError("permission", message);
  }
  if (code === "resource-exhausted" || code === "auth/quota-exceeded") return new CloudError("quota", message);
  return new CloudError("unknown", message);
}
