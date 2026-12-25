/**
 * Abuse limits for the multiplayer server: a per-connection message bucket and per-address
 * counters. Pure (the caller passes the time), so the rules are unit-tested.
 */

/** A token bucket: `capacity` messages at once, refilled at `perSecond`. */
export class TokenBucket {
  private tokens: number;
  private updatedAt: number;
  private readonly capacity: number;
  private readonly perSecond: number;

  /**
   * @param capacity - Burst size.
   * @param perSecond - Sustained rate.
   * @param now - Current time in ms.
   */
  constructor(capacity: number, perSecond: number, now: number) {
    this.capacity = capacity;
    this.perSecond = perSecond;
    this.tokens = capacity;
    this.updatedAt = now;
  }

  /**
   * Takes one token if there is one.
   *
   * @param now - Current time in ms.
   * @returns `false` when the sender is over the limit.
   */
  take(now: number): boolean {
    // Refill for the time passed since the last message, never above the burst size.
    this.tokens = Math.min(this.capacity, this.tokens + ((now - this.updatedAt) / 1000) * this.perSecond);
    this.updatedAt = now;
    if (this.tokens < 1) return false;
    this.tokens -= 1;
    return true;
  }
}

/** Counts open things (connections, rooms) per network address, in memory only. */
export class AddressCounter {
  private readonly counts = new Map<string, number>();
  private readonly limit: number;

  /**
   * @param limit - Most open things one address may have.
   */
  constructor(limit: number) {
    this.limit = limit;
  }

  /**
   * Opens one for an address, if it is under the limit.
   *
   * @param address - Network address.
   * @returns Whether it was allowed.
   */
  acquire(address: string): boolean {
    const count = this.counts.get(address) ?? 0;
    if (count >= this.limit) return false;
    this.counts.set(address, count + 1);
    return true;
  }

  /**
   * Closes one for an address.
   *
   * @param address - Network address.
   */
  release(address: string): void {
    const count = (this.counts.get(address) ?? 0) - 1;
    // Drop the entry at zero, so addresses are not kept around once they have nothing open.
    if (count <= 0) this.counts.delete(address);
    else this.counts.set(address, count);
  }
}
