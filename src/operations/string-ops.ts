/**
 * String operations implementation
 * Implements SET and GET operations with Redis semantics
 */

import { JsonSerializable } from '../types';
import { ExtendedApiLayer } from '../api/extended-api';
import { KeyTracker } from '../utils/key-tracker';
import { validateSetParams, validateGetParams } from '../validators';
import { returnUndefined } from '../api';

/**
 * Creates string operation functions bound to an API layer
 *
 * @param api - Extended API layer for making requests
 * @param keyTracker - Key tracking service for 500-key limit
 * @returns Object with string operation functions
 */
export function createStringOps(api: ExtendedApiLayer, keyTracker: KeyTracker) {
  /**
   * SET operation - Sets a key-value pair
   * Maps to Zapier's setMany with single key object
   *
   * @param key - Key to set
   * @param value - Value to set
   */
  async function set(key: string, value: JsonSerializable): Promise<void> {
    validateSetParams(key, value);

    // Track key for 500-key limit (auto-initializes if needed)
    await keyTracker.trackKey(key);

    const obj = { [key]: value };

    await api.request({
      method: 'POST',
      body: JSON.stringify(obj),
    });

    return returnUndefined();
  }

  /**
   * GET operation - Gets a value by key
   * Maps to Zapier's get with key parameter, returns null for missing keys
   * Unwraps list data for Redis-like behavior
   *
   * @param key - Key to get
   * @returns Value or null if not found
   */
  async function get(key: string): Promise<JsonSerializable | null> {
    validateGetParams(key);

    const result = await api.request({
      params: {
        key: [key],
      },
    });

    // Return null for missing keys (Redis-like behavior)
    if (!result || result[key] === undefined) {
      return null;
    }

    const value = result[key];

    // Unwrap list data for Redis-like behavior
    // Zapier returns lists as {"list": [...]} but Redis expects [...]
    if (
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      'list' in value
    ) {
      return value.list as JsonSerializable;
    }

    return value;
  }

  return { set, get };
}
