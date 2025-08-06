/**
 * Zapier Store Client - Redis-like semantics for Zapier Store API
 *
 * This package provides a TypeScript client that offers Redis-like operations
 * over the Zapier Store API with immediate validation and fail-fast error handling.
 *
 * @example
 * ```typescript
 * import { createZapierStoreClient } from 'zapier-store-client';
 *
 * const client = createZapierStoreClient('your-secret-here');
 *
 * // String operations
 * await client.set('key', 'value');
 * const value = await client.get('key'); // 'value'
 *
 * // List operations
 * await client.lpush('list', 'item1', 'item2');
 * const item = await client.lpop('list'); // 'item2'
 *
 * // Hash operations
 * await client.hset('hash', 'field', 'value');
 * const fieldValue = await client.hget('hash', 'field'); // 'value'
 *
 * // Counter operations
 * const newValue = await client.incr('counter'); // 1
 *
 * // Utility operations
 * await client.del('key');
 * await client.clear();
 * ```
 */

// Export main factory function
export { createZapierStoreClient } from './client';

// Export types for TypeScript users
export type {
  ZapierStoreClient,
  ZapierStoreClientFactory,
  JsonSerializable,
  JsonObject,
  JsonArray,
  JsonPrimitive,
} from './types';

// Default export for CommonJS compatibility
import { createZapierStoreClient } from './client';
export default { createZapierStoreClient };
