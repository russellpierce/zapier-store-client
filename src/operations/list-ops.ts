/**
 * List operations implementation
 * Implements LPUSH, LPOP, RPUSH, RPOP operations mapped to Zapier API
 */

import { JsonSerializable } from '../types';
import { ListPushRequest, ListPopRequest } from '../types';
import { ExtendedApiLayer } from '../api/extended-api';
import { KeyTracker } from '../utils/key-tracker';
import { validateListPushParams, validateListPopParams } from '../validators';

/**
 * Creates list operation functions bound to an API layer
 *
 * @param api - Extended API layer for making requests
 * @param keyTracker - Key tracking service for 500-key limit
 * @returns Object with list operation functions
 */
export function createListOps(api: ExtendedApiLayer, keyTracker: KeyTracker) {
  /**
   * LPUSH operation - Pushes values to the head of a list
   * Maps to Zapier's listPush with location: 'head'
   * Supports both variadic and array argument patterns
   *
   * @param key - Key of the list
   * @param args - Either variadic values or single array of values
   * @returns Length of the list after push (note: actual length not returned by API for performance)
   */
  async function lpush(key: string, ...args: any[]): Promise<number> {
    // Strict argument validation
    if (args.length === 0) {
      console.error(
        'ZapierStoreClient Error: lpush requires at least one value'
      );
      throw new Error('lpush requires at least one value');
    }

    let values: JsonSerializable[];

    if (args.length === 1 && Array.isArray(args[0])) {
      // Array pattern: lpush(key, [val1, val2, ...])
      values = args[0];
    } else if (args.length >= 1 && !Array.isArray(args[0])) {
      // Variadic pattern: lpush(key, val1, val2, ...)
      values = args;
    } else {
      // Invalid: mixed patterns like lpush(key, [values], extraArg)
      console.error(
        'ZapierStoreClient Error: Invalid lpush arguments - use either lpush(key, ...values) or lpush(key, [values])'
      );
      throw new Error(
        'Invalid lpush arguments: use either lpush(key, ...values) or lpush(key, [values])'
      );
    }

    validateListPushParams(key, values);

    // Track key for 500-key limit (auto-initializes if needed)
    await keyTracker.trackKey(key);

    // Push each value individually (Zapier API limitation)
    for (const value of values) {
      const request: ListPushRequest = {
        action: 'list_push',
        data: {
          key,
          value,
          location: 'head',
        },
      };

      await api.request({
        method: 'PATCH',
        body: JSON.stringify(request),
      });
    }

    // Note: Zapier API doesn't return list length for performance reasons
    // Return number of values pushed as approximate length
    return values.length;
  }

  /**
   * LPOP operation - Pops a value from the head of a list
   * Maps to Zapier's listPop with location: 'head'
   *
   * @param key - Key of the list
   * @returns Popped value or null if list is empty
   */
  async function lpop(key: string): Promise<JsonSerializable | null> {
    validateListPopParams(key);

    const request: ListPopRequest = {
      action: 'list_pop',
      data: {
        key,
        location: 'head',
      },
    };

    try {
      const result = await api.request({
        method: 'PATCH',
        body: JSON.stringify(request),
      });

      return result !== undefined ? result : null;
    } catch (error) {
      // Return null for empty lists (Redis-like behavior)
      if (error instanceof Error && error.message === 'list is empty') {
        return null;
      }
      throw error;
    }
  }

  /**
   * RPUSH operation - Pushes values to the tail of a list
   * Maps to Zapier's listPush with location: 'tail'
   * Supports both variadic and array argument patterns
   *
   * @param key - Key of the list
   * @param args - Either variadic values or single array of values
   * @returns Length of the list after push (note: actual length not returned by API for performance)
   */
  async function rpush(key: string, ...args: any[]): Promise<number> {
    // Strict argument validation
    if (args.length === 0) {
      console.error(
        'ZapierStoreClient Error: rpush requires at least one value'
      );
      throw new Error('rpush requires at least one value');
    }

    let values: JsonSerializable[];

    if (args.length === 1 && Array.isArray(args[0])) {
      // Array pattern: rpush(key, [val1, val2, ...])
      values = args[0];
    } else if (args.length >= 1 && !Array.isArray(args[0])) {
      // Variadic pattern: rpush(key, val1, val2, ...)
      values = args;
    } else {
      // Invalid: mixed patterns like rpush(key, [values], extraArg)
      console.error(
        'ZapierStoreClient Error: Invalid rpush arguments - use either rpush(key, ...values) or rpush(key, [values])'
      );
      throw new Error(
        'Invalid rpush arguments: use either rpush(key, ...values) or rpush(key, [values])'
      );
    }

    validateListPushParams(key, values);

    // Track key for 500-key limit (auto-initializes if needed)
    await keyTracker.trackKey(key);

    // Push each value individually (Zapier API limitation)
    for (const value of values) {
      const request: ListPushRequest = {
        action: 'list_push',
        data: {
          key,
          value,
          location: 'tail',
        },
      };

      await api.request({
        method: 'PATCH',
        body: JSON.stringify(request),
      });
    }

    // Note: Zapier API doesn't return list length for performance reasons
    // Return number of values pushed as approximate length
    return values.length;
  }

  /**
   * RPOP operation - Pops a value from the tail of a list
   * Maps to Zapier's listPop with location: 'tail'
   *
   * @param key - Key of the list
   * @returns Popped value or null if list is empty
   */
  async function rpop(key: string): Promise<JsonSerializable | null> {
    validateListPopParams(key);

    const request: ListPopRequest = {
      action: 'list_pop',
      data: {
        key,
        location: 'tail',
      },
    };

    try {
      const result = await api.request({
        method: 'PATCH',
        body: JSON.stringify(request),
      });

      return result !== undefined ? result : null;
    } catch (error) {
      // Return null for empty lists (Redis-like behavior)
      if (error instanceof Error && error.message === 'list is empty') {
        return null;
      }
      throw error;
    }
  }

  /**
   * LRANGE operation - Gets a range of elements from a list
   * Implemented locally by getting the full list and slicing
   * Redis-compatible: supports negative indices and returns empty array for out-of-bounds
   *
   * @param key - Key of the list
   * @param start - Start index (0-based, negative indices supported)
   * @param stop - Stop index (inclusive, negative indices supported)
   * @returns Array of elements in the specified range
   */
  async function lrange(
    key: string,
    start: number,
    stop: number
  ): Promise<JsonSerializable[]> {
    // Validate key
    if (!key || typeof key !== 'string') {
      console.error('ZapierStoreClient Error: lrange requires a valid key');
      throw new Error('lrange requires a valid key');
    }

    if (key.length > 32) {
      console.error(
        `ZapierStoreClient Error: Key too long (${key.length} chars), max 32`
      );
      throw new Error('Key must be 32 characters or less');
    }

    // Get the full list using the existing API
    try {
      const result = await api.request({
        params: { key: [key] },
      });

      // If the key doesn't exist or is not a list, return empty array
      if (!result?.[key]) {
        return [];
      }

      // Zapier stores lists as objects with a 'list' property
      const listData = result[key];
      let list: JsonSerializable[];

      if (
        typeof listData === 'object' &&
        listData !== null &&
        'list' in listData &&
        Array.isArray(listData.list)
      ) {
        list = listData.list as JsonSerializable[];
      } else if (Array.isArray(listData)) {
        // Fallback: if it's already an array (from list_push response)
        list = listData as JsonSerializable[];
      } else {
        // Not a list
        return [];
      }

      const length = list.length;

      // Handle negative indices (Redis-compatible)
      const actualStart = start < 0 ? Math.max(0, length + start) : start;
      let actualStop = stop < 0 ? Math.max(0, length + stop) : stop;

      // Ensure start is not beyond the list length
      if (actualStart >= length) {
        return [];
      }

      // Ensure stop is not beyond the list length
      if (actualStop >= length) {
        actualStop = length - 1;
      }

      // Return the slice (Redis LRANGE is inclusive of stop index)
      return list.slice(actualStart, actualStop + 1);
    } catch (error) {
      // If the key doesn't exist, return empty array (Redis-like behavior)
      if (error instanceof Error && error.message.includes('not found')) {
        return [];
      }
      throw error;
    }
  }

  // Redis-style aliases
  const lPush = lpush;
  const lPop = lpop;
  const rPush = rpush;
  const rPop = rpop;
  const lRange = lrange;

  return {
    // JavaScript-style
    lpush,
    lpop,
    rpush,
    rpop,
    lrange,
    // Redis-style aliases
    lPush,
    lPop,
    rPush,
    rPop,
    lRange,
  };
}
