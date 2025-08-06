/**
 * Extended API layer with higher-level operations
 * Adds convenience methods on top of the basic request layer
 */

import { ApiLayer } from '../types';
import { JsonSerializable } from '../types';
import { IncrementByRequest } from '../types';

/**
 * Extended API interface with higher-level operations
 */
export interface ExtendedApiLayer extends ApiLayer {
  getMany(keys: string[]): Promise<Record<string, JsonSerializable>>;
  setMany(values: Record<string, JsonSerializable>): Promise<void>;
  incr(key: string, amount: number): Promise<number>;
  getAll(): Promise<Record<string, JsonSerializable>>;
}

/**
 * Creates extended API layer with high-level operations
 *
 * @param api - Base API layer
 * @returns Extended API layer
 */
export function createExtendedApi(api: ApiLayer): ExtendedApiLayer {
  return {
    ...api,

    /**
     * Get multiple keys at once
     * Maps to GET with key array parameter
     */
    async getMany(keys: string[]): Promise<Record<string, JsonSerializable>> {
      if (keys.length === 0) {
        return {};
      }

      const result = await api.request({
        params: {
          key: keys,
        },
      });

      return result || {};
    },

    /**
     * Set multiple key-value pairs
     * Maps to POST with object body
     */
    async setMany(values: Record<string, JsonSerializable>): Promise<void> {
      if (Object.keys(values).length === 0) {
        return;
      }

      await api.request({
        method: 'POST',
        body: JSON.stringify(values),
      });
    },

    /**
     * Increment a counter by amount
     * Maps to PATCH with increment_by action
     */
    async incr(key: string, amount: number): Promise<number> {
      const request: IncrementByRequest = {
        action: 'increment_by',
        data: {
          key,
          amount,
        },
      };

      const result = await api.request({
        method: 'PATCH',
        body: JSON.stringify(request),
      });

      return result;
    },

    /**
     * Get all records in the store
     * Maps to GET /api/records (no parameters)
     */
    async getAll(): Promise<Record<string, JsonSerializable>> {
      const result = await api.request({
        // No parameters = get all records
      });

      return result || {};
    },
  };
}
