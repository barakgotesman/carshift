/**
 * One migration step: receives data written at version `n` and returns it
 * in the shape of version `n + 1`. Steps must not mutate their input.
 */
export type MigrationStep = (data: Record<string, unknown>) => Record<string, unknown>;

/**
 * Upgrades persisted data to the current schema version by running each
 * missing step in order.
 *
 * Data written by a *newer* app version (higher number than we know) is
 * returned untouched so the caller's validation rejects it instead of
 * silently discarding fields.
 *
 * @param raw - Parsed JSON read from storage.
 * @param currentVersion - Version the running app understands.
 * @param steps - Migration steps keyed by the version they upgrade FROM.
 * @returns Migrated data with `schemaVersion` set, or the input if it is not
 *   a versioned object.
 */
export function runMigrations(
  raw: unknown,
  currentVersion: number,
  steps: Readonly<Record<number, MigrationStep>>,
): unknown {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return raw;
  let data = raw as Record<string, unknown>;
  let version = data.schemaVersion;
  if (typeof version !== "number" || !Number.isInteger(version)) return raw;
  while (version < currentVersion) {
    const step: MigrationStep | undefined = steps[version];
    // A missing step means we cannot upgrade safely: let validation reject it.
    if (!step) return data;
    data = { ...step(data), schemaVersion: version + 1 };
    version += 1;
  }
  return data;
}
