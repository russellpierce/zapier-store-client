/**
 * ZapierStoreClient implementation
 * Factory function with immediate validation and fail-fast error handling
 */

import { ZapierStoreClient, ZapierStoreClientOptions } from './types';
import { validateSecret } from './validators';
import { createApiLayer, createExtendedApi } from './api';
import { createKeyTracker } from './utils/key-tracker';
import { createStringOps } from './operations/string-ops';
import { createListOps } from './operations/list-ops';
import { createHashOps } from './operations/hash-ops';
import { createCounterOps } from './operations/counter-ops';
import { createUtilityOps } from './utils/utility-ops';

/**
 * Creates a Zapier Store client with Redis-like semantics
 * Implements factory function pattern with immediate UUID validation
 *
 * @param secret - Zapier Store secret (must be valid UUID)
 * @param options - Optional client configuration
 * @returns ZapierStoreClient with bound methods
 * @throws Error if secret is invalid
 */
export function createZapierStoreClient(
  secret: string,
  options?: ZapierStoreClientOptions
): ZapierStoreClient {
  validateSecret(secret);

  // Create centralized API layer bound to secret
  const baseApi = createApiLayer(secret, options?.baseUrl);
  const api = createExtendedApi(baseApi);

  // Create key tracking service
  const keyTracker = createKeyTracker(api);

  // Create operation groups
  const stringOps = createStringOps(api, keyTracker);
  const listOps = createListOps(api, keyTracker);
  const hashOps = createHashOps(api, keyTracker);
  const counterOps = createCounterOps(baseApi);
  const utilityOps = createUtilityOps(api, keyTracker);

  // Return client object with bound methods (no `this` context issues)
  const client: ZapierStoreClient = {
    // Key tracking
    keyTracker: {
      getKeyCount: keyTracker.getKeyCount.bind(keyTracker),
      hasKey: keyTracker.hasKey.bind(keyTracker),
    },

    // String operations
    set: stringOps.set,
    get: stringOps.get,

    // List operations - JavaScript-style
    lpush: listOps.lpush,
    lpop: listOps.lpop,
    rpush: listOps.rpush,
    rpop: listOps.rpop,
    lrange: listOps.lrange,

    // List operations - Redis-style aliases
    lPush: listOps.lPush,
    lPop: listOps.lPop,
    rPush: listOps.rPush,
    rPop: listOps.rPop,
    lRange: listOps.lRange,

    // Hash operations - JavaScript-style
    hset: hashOps.hset,
    hget: hashOps.hget,
    hgetall: hashOps.hgetall,
    hdel: hashOps.hdel,

    // Hash operations - Redis-style aliases
    hSet: hashOps.hSet,
    hGet: hashOps.hGet,
    hGetAll: hashOps.hGetAll,
    hDel: hashOps.hDel,

    // Counter operations
    incr: counterOps.incr,
    incrBy: counterOps.incrBy,

    // Utility operations
    del: utilityOps.del,
    clear: utilityOps.clear,
  };

  return client;
}
