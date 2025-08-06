/**
 * Key tracking service for 500-key limit enforcement
 * Uses special Zapier Store keys to track key count using incr/set operations
 * Initializes from existing store data via GET /api/records
 */

import { ExtendedApiLayer } from '../api/extended-api';

/**
 * Special tracking keys used internally (prefixed to avoid collision)
 */
export const trackingKeys = {
  keyCount: '__zapier_client_key_count__',
  keySet: '__zapier_client_keys__',
} as const;

/**
 * Key tracking service interface
 */
export interface KeyTracker {
  initialize(): Promise<void>;
  trackKey(key: string): Promise<void>;
  untrackKey(key: string): Promise<void>;
  getKeyCount(): Promise<number>;
  hasKey(key: string): Promise<boolean>;
}

/**
 * Creates key tracking service bound to API layer
 *
 * @param api - Bound API layer instance
 * @returns KeyTracker implementation
 */
export function createKeyTracker(api: ExtendedApiLayer): KeyTracker {
  let initialized = false;

  return {
    /**
     * Initialize tracker by fetching all existing keys from store
     * Uses GET /api/records to get complete current state
     */
    async initialize(): Promise<void> {
      if (initialized) {
        return; // Already initialized
      }

      try {
        // Fetch all current records from store
        const allRecords = await api.getAll();

        // Filter out our own tracking keys from the count
        const userKeys = Object.keys(allRecords).filter(
          (key) => !Object.values(trackingKeys).includes(key as any)
        );

        // Build tracking data
        const keySet: Record<string, boolean> = {};
        userKeys.forEach((key) => {
          keySet[key] = true;
        });

        const keyCount = userKeys.length;

        // Set up tracking with current state
        await api.setMany({
          [trackingKeys.keySet]: keySet,
          [trackingKeys.keyCount]: keyCount,
        });

        initialized = true;
      } catch {
        // If getAll fails (e.g., no records exist), initialize with empty state
        await api.setMany({
          [trackingKeys.keySet]: {},
          [trackingKeys.keyCount]: 0,
        });

        initialized = true;
      }
    },

    /**
     * Track a new key and increment count
     * Auto-initializes if not already done
     */
    async trackKey(key: string): Promise<void> {
      await this.initialize();

      // Check if key already exists to avoid double counting
      const exists = await this.hasKey(key);
      if (exists) {
        return; // Already tracked, no need to increment
      }

      // Check current count first to enforce 500 limit
      const currentCount = await this.getKeyCount();

      if (currentCount >= 500) {
        throw new Error(
          `Key limit exceeded: Cannot add key "${key}". ` +
            `Maximum 500 keys allowed, currently have ${currentCount} keys.`
        );
      }

      // Get current key set
      const result = await api.getMany([trackingKeys.keySet]);
      const currentSet =
        (result[trackingKeys.keySet] as Record<string, boolean>) || {};

      // Add key to set
      currentSet[key] = true;

      // Update set and increment counter atomically
      await Promise.all([
        api.setMany({ [trackingKeys.keySet]: currentSet }),
        api.incr(trackingKeys.keyCount, 1),
      ]);
    },

    /**
     * Untrack a key and decrement count
     * Uses incr with negative value for atomic decrement
     */
    async untrackKey(key: string): Promise<void> {
      await this.initialize();

      // Check if key exists before attempting to remove
      const exists = await this.hasKey(key);
      if (!exists) {
        return; // Already untracked, no need to decrement
      }

      // Get current key set
      const result = await api.getMany([trackingKeys.keySet]);
      const currentSet =
        (result[trackingKeys.keySet] as Record<string, boolean>) || {};

      // Remove key from set
      delete currentSet[key];

      // Update set and decrement counter atomically
      await Promise.all([
        api.setMany({ [trackingKeys.keySet]: currentSet }),
        api.incr(trackingKeys.keyCount, -1),
      ]);
    },

    /**
     * Get current key count
     * Auto-initializes if not already done
     */
    async getKeyCount(): Promise<number> {
      await this.initialize();

      try {
        const result = await api.getMany([trackingKeys.keyCount]);
        const count = result[trackingKeys.keyCount];
        return typeof count === 'number' ? Math.max(0, count) : 0;
      } catch {
        return 0;
      }
    },

    /**
     * Check if key is currently tracked
     * Auto-initializes if not already done
     */
    async hasKey(key: string): Promise<boolean> {
      await this.initialize();

      try {
        const result = await api.getMany([trackingKeys.keySet]);
        const keySet =
          (result[trackingKeys.keySet] as Record<string, boolean>) || {};
        return Boolean(keySet[key]);
      } catch {
        return false;
      }
    },
  };
}
