/**
 * Core client interface definitions for Zapier Store Client
 * Provides Redis-like semantics over Zapier Store API
 */

/**
 * JSON serializable value types
 * Replaces 'any' type for better type safety
 */
export type JsonPrimitive = string | number | boolean | null;
export type JsonObject = { [Key in string]: JsonSerializable };
export type JsonArray = JsonSerializable[];
export type JsonSerializable = JsonPrimitive | JsonObject | JsonArray;

/**
 * Main client interface providing Redis-like operations
 * Supports both JavaScript-style and Redis-style method names
 * Supports both variadic and array argument patterns for list operations
 */
export interface ZapierStoreClient {
  // Key tracking
  keyTracker: {
    getKeyCount(): Promise<number>;
    hasKey(key: string): Promise<boolean>;
  };

  // String operations
  set(key: string, value: JsonSerializable): Promise<void>;
  set<T extends JsonSerializable>(key: string, value: T): Promise<void>;

  get(key: string): Promise<JsonSerializable | null>;
  get<T = JsonSerializable>(key: string): Promise<T | null>;

  // List operations - JavaScript-style with flexible overloads
  // Variadic: lpush(key, val1, val2, ...)
  lpush(key: string, ...values: JsonSerializable[]): Promise<number>;
  // Array: lpush(key, [val1, val2, ...])
  lpush(key: string, values: JsonSerializable[]): Promise<number>;

  lpop(key: string): Promise<JsonSerializable | null>;

  // Variadic: rpush(key, val1, val2, ...)
  rpush(key: string, ...values: JsonSerializable[]): Promise<number>;
  // Array: rpush(key, [val1, val2, ...])
  rpush(key: string, values: JsonSerializable[]): Promise<number>;

  rpop(key: string): Promise<JsonSerializable | null>;

  lrange(key: string, start: number, stop: number): Promise<JsonSerializable[]>;

  // List operations - Redis-style aliases with same overloads
  lPush(key: string, ...values: JsonSerializable[]): Promise<number>;
  lPush(key: string, values: JsonSerializable[]): Promise<number>;

  lPop(key: string): Promise<JsonSerializable | null>;

  rPush(key: string, ...values: JsonSerializable[]): Promise<number>;
  rPush(key: string, values: JsonSerializable[]): Promise<number>;

  rPop(key: string): Promise<JsonSerializable | null>;

  lRange(key: string, start: number, stop: number): Promise<JsonSerializable[]>;

  // Hash operations - both styles
  hset(key: string, field: string, value: JsonSerializable): Promise<void>;
  hget(key: string, field: string): Promise<JsonSerializable | null>;
  hgetall(key: string): Promise<Record<string, JsonSerializable> | null>;
  hdel(key: string, field: string): Promise<void>;

  // Redis-style hash aliases
  hSet(key: string, field: string, value: JsonSerializable): Promise<void>;
  hGet(key: string, field: string): Promise<JsonSerializable | null>;
  hGetAll(key: string): Promise<Record<string, JsonSerializable> | null>;
  hDel(key: string, field: string): Promise<void>;

  // Counter operations
  incr(key: string): Promise<number>;
  incrBy(key: string, increment: number): Promise<number>;

  // Utility operations
  del(key: string): Promise<void>;
  clear(): Promise<void>;
}

/**
 * Client configuration options
 */
export interface ZapierStoreClientOptions {
  /**
   * Custom base URL for API requests
   * Defaults to 'https://store.zapier.com/api/records'
   * Useful for proxy servers or custom endpoints
   */
  baseUrl?: string;
}

/**
 * Factory function type
 */
export type ZapierStoreClientFactory = (
  secret: string,
  options?: ZapierStoreClientOptions
) => ZapierStoreClient;
