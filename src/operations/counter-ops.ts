/**
 * Counter operations implementation
 * Implements INCR operation mapped to Zapier API
 */

import { ApiLayer, IncrementByRequest } from '../types';
import { validateIncrementParams } from '../validators';

/**
 * Creates counter operation functions bound to an API layer
 *
 * @param api - API layer for making requests
 * @returns Object with counter operation functions
 */
export function createCounterOps(api: ApiLayer) {
  /**
   * INCR operation - Increments a counter by 1
   * Maps to Zapier's incrementBy with amount: 1
   *
   * @param key - Key of the counter
   * @returns New value after increment
   */
  async function incr(key: string): Promise<number> {
    return incrBy(key, 1);
  }

  /**
   * INCRBY operation - Increments a counter by specified amount
   * Maps to Zapier's incrementBy with custom amount
   *
   * @param key - Key of the counter
   * @param increment - Amount to increment by
   * @returns New value after increment
   */
  async function incrBy(key: string, increment: number): Promise<number> {
    validateIncrementParams(key, increment);

    const request: IncrementByRequest = {
      action: 'increment_by',
      data: {
        key,
        amount: increment,
      },
    };

    const result = await api.request({
      method: 'PATCH',
      body: JSON.stringify(request),
    });

    // Zapier API returns the new value
    return result;
  }

  return { incr, incrBy };
}
