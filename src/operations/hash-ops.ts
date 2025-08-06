/**
 * Hash operations implementation
 * Implements HSET, HGET, HGETALL, HDEL operations with type guards
 */

import { JsonSerializable } from '../types';
import { SetChildValueRequest, RemoveChildValueRequest } from '../types';
import { ExtendedApiLayer } from '../api/extended-api';
import { KeyTracker } from '../utils/key-tracker';
import {
  validateHashSetParams,
  validateHashGetParams,
  validateHashGetAllParams,
  validateHashDeleteParams,
  isPlainObject,
} from '../validators';
import { returnUndefined } from '../api';

/**
 * Creates hash operation functions bound to an API layer
 *
 * @param api - Extended API layer for making requests
 * @param keyTracker - Key tracking service for 500-key limit
 * @returns Object with hash operation functions
 */
export function createHashOps(api: ExtendedApiLayer, keyTracker: KeyTracker) {
  /**
   * HSET operation - Sets a field in a hash
   * Maps to Zapier's setChildValues
   *
   * @param key - Key of the hash
   * @param field - Field to set
   * @param value - Value to set
   */
  async function hset(
    key: string,
    field: string,
    value: JsonSerializable
  ): Promise<void> {
    validateHashSetParams(key, field, value);

    // Track key for 500-key limit (auto-initializes if needed)
    await keyTracker.trackKey(key);

    const request: SetChildValueRequest = {
      action: 'set_child_value',
      data: {
        key,
        values: { [field]: value },
      },
    };

    await api.request({
      method: 'PATCH',
      body: JSON.stringify(request),
    });

    return returnUndefined();
  }

  /**
   * HGET operation - Gets a field from a hash
   * Maps to Zapier's get then field extraction
   *
   * @param key - Key of the hash
   * @param field - Field to get
   * @returns Field value or null if not found
   */
  async function hget(
    key: string,
    field: string
  ): Promise<JsonSerializable | null> {
    validateHashGetParams(key, field);

    const result = await api.request({
      params: {
        key: [key],
      },
    });

    // Check if key exists and is an object
    if (!result || result[key] === undefined) {
      return null;
    }

    const hashValue = result[key];

    // Type guard: ensure the value is a plain object
    if (!isPlainObject(hashValue)) {
      console.error(
        `ZapierStoreClient Error: Key '${key}' is not a hash (got ${typeof hashValue})`
      );
      return null;
    }

    // Return field value or null if field doesn't exist
    return hashValue[field] !== undefined ? hashValue[field] : null;
  }

  /**
   * HGETALL operation - Gets all fields from a hash
   * Maps to Zapier's get expecting object return
   *
   * @param key - Key of the hash
   * @returns Object with all fields or null if not found
   */
  async function hgetall(
    key: string
  ): Promise<Record<string, JsonSerializable> | null> {
    validateHashGetAllParams(key);

    const result = await api.request({
      params: {
        key: [key],
      },
    });

    // Check if key exists
    if (!result || result[key] === undefined) {
      return null;
    }

    const hashValue = result[key];

    // Type guard: ensure the value is a plain object
    if (!isPlainObject(hashValue)) {
      console.error(
        `ZapierStoreClient Error: Key '${key}' is not a hash (got ${typeof hashValue})`
      );
      return null;
    }

    return hashValue;
  }

  /**
   * HDEL operation - Deletes a field from a hash
   * Maps to Zapier's removeChildValues
   *
   * @param key - Key of the hash
   * @param field - Field to delete
   */
  async function hdel(key: string, field: string): Promise<void> {
    validateHashDeleteParams(key, field);

    const request: RemoveChildValueRequest = {
      action: 'remove_child_value',
      data: {
        key,
        keys: [field],
      },
    };

    await api.request({
      method: 'PATCH',
      body: JSON.stringify(request),
    });

    return returnUndefined();
  }

  // Redis-style aliases
  const hSet = hset;
  const hGet = hget;
  const hGetAll = hgetall;
  const hDel = hdel;

  return {
    // JavaScript-style
    hset,
    hget,
    hgetall,
    hdel,
    // Redis-style aliases
    hSet,
    hGet,
    hGetAll,
    hDel,
  };
}
