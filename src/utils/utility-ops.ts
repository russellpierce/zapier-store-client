/**
 * Utility operations implementation
 * Implements DEL and CLEAR operations
 */

import { ExtendedApiLayer } from '../api/extended-api';
import { KeyTracker, trackingKeys } from './key-tracker';
import { validateDeleteParams } from '../validators';
import { returnUndefined } from '../api';

/**
 * Creates utility operation functions bound to an API layer
 *
 * @param api - Extended API layer for making requests
 * @param keyTracker - Key tracking service for 500-key limit
 * @returns Object with utility operation functions
 */
export function createUtilityOps(
  api: ExtendedApiLayer,
  keyTracker: KeyTracker
) {
  /**
   * DEL operation - Deletes a key
   * Maps to Zapier's set with null value
   *
   * @param key - Key to delete
   */
  async function del(key: string): Promise<void> {
    validateDeleteParams(key);

    // Untrack key from 500-key limit
    await keyTracker.untrackKey(key);

    const obj = { [key]: null };

    await api.request({
      method: 'POST',
      body: JSON.stringify(obj),
    });

    return returnUndefined();
  }

  /**
   * CLEAR operation - Clears all keys
   * Maps to Zapier's DELETE /api/records
   * Resets key tracking after clearing
   */
  async function clear(): Promise<void> {
    await api.request({
      method: 'DELETE',
    });

    // Reset key tracking to empty state
    await api.setMany({
      [trackingKeys.keySet]: {},
      [trackingKeys.keyCount]: 0,
    });

    return returnUndefined();
  }

  return { del, clear };
}
