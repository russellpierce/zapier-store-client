# Zapier Store Client

A TypeScript package providing Redis-like semantics for Zapier Store API. Offers both **JavaScript-friendly** and **Redis-compatible** APIs with strict validation and excellent developer experience.

## Features

### **🎯 Dual API Support**

- **JavaScript-style**: `rpush`, `lpush`, `hset` (developer-friendly lowercase methods)
- **Redis-style**: `rPush`, `lPush`, `hSet` (drop-in Redis client compatibility)
- **Flexible arguments**: Both `client.rpush(key, val1, val2)` and `client.rPush(key, [val1, val2])` patterns
- **Runtime validation**: Prevents invalid mixed argument patterns with clear error messages

### **🚀 Developer Experience**

- **TypeScript-first**: Full type inference and compile-time validation
- **Redis semantics**: Identical behavior patterns to Redis operations
- **Fail-fast validation**: Immediate feedback on constraint violations
- **Zero dependencies**: Lightweight with no runtime dependencies

### **📦 Production Ready**

- **Dual builds**: Both CommonJS and ESM formats included
- **Browser ready**: Minified builds optimized for CDN distribution
- **Comprehensive testing**: 76+ tests covering all edge cases and Redis compatibility
- **Redis compatibility**: Test patterns adapted from [node-redis](https://github.com/redis/node-redis) for authentic behavior validation

## Installation

```bash
npm install zapier-store-client
```

## Quick Start

```typescript
import { createZapierStoreClient } from 'zapier-store-client';

// Create client with your Zapier Store secret (must be UUID)
const client = createZapierStoreClient('your-uuid-secret-here');

// String operations
await client.set('user:123', { name: 'John', email: 'john@example.com' });
const user = await client.get('user:123');

// List operations - JavaScript-style (variadic)
await client.rpush('tasks', 'task1', 'task2', 'task3');
const task = await client.lpop('tasks'); // 'task1'

// List operations - Redis-style (array)
await client.rPush('queue', ['job1', 'job2']);
const job = await client.lPop('queue'); // 'job1'

// Hash operations - both styles work
await client.hset('user:456', 'name', 'Jane'); // JavaScript-style
await client.hSet('user:456', 'email', 'jane@...'); // Redis-style
const profile = await client.hGetAll('user:456');

// Counter operations
const count = await client.incr('page_views'); // 1
const newCount = await client.incrBy('page_views', 5); // 6

// Utility operations
await client.del('user:123');
await client.clear(); // Remove all data
```

## 🔄 **Drop-in Redis Replacement**

Migrate from Redis with **zero code changes**:

```typescript
// Your existing Redis code works unchanged!
await client.rPush('list', ['item1', 'item2']);
await client.hSet('hash', 'field', 'value');
const value = await client.hGet('hash', 'field');
const all = await client.hGetAll('hash');
```

## 🌐 **Custom Base URL**

Use a custom base URL for alternative storage endpoints:

```typescript
// Use with a custom storage service
const client = createZapierStoreClient('your-secret', {
  baseUrl: 'https://your-storage-service.com/api/records',
});

// Use with a self-hosted storage endpoint
const client = createZapierStoreClient('your-secret', {
  baseUrl: 'https://abc123def456.lambda-url.us-east-1.on.aws/',
});

// All operations work the same way
await client.set('key', 'value');
const value = await client.get('key');
```

## 🚧 **Self-Hosted Storage API (Coming Soon)**

**Note**: The Zapier Store API has CORS restrictions that prevent direct browser usage from most domains. For production applications, we recommend creating your own storage endpoint.

**Coming soon to this repository**: A complete self-hosted storage API that you can deploy to your own infrastructure, providing the same Redis-like semantics without CORS limitations.

## 💙 **About Zapier**

This client is designed to work with [Zapier's Store API](https://platform.zapier.com/docs/key-value-store), which provides reliable, scalable key-value storage as part of the Zapier platform.

**Why Zapier?**

- **Reliable**: Enterprise-grade infrastructure with 99.9% uptime
- **Scalable**: Handles millions of operations seamlessly
- **Secure**: Built-in authentication and data protection
- **Integrated**: Works seamlessly with 5000+ apps and services
- **Cost-effective**: Generous free tier with affordable paid plans

If you're building integrations or automation workflows, we highly recommend trying out Zapier's full platform. The Store API is just one small part of what Zapier offers - from simple task automation to complex enterprise workflows, Zapier makes it easy to connect your apps and automate your work.

[Get started with Zapier →](https://zapier.com)

## API Reference

### Factory Function

#### `createZapierStoreClient(secret: string, options?: ZapierStoreClientOptions): ZapierStoreClient`

Creates a new client instance with immediate secret validation.

- **secret**: Zapier Store secret (**must be valid UUID format**)
- **options**: Optional client configuration
  - **baseUrl**: Custom base URL for API requests (defaults to Zapier Store API)
- **Returns**: Client instance with bound methods
- **Throws**: Error if secret format is invalid

### 🎯 **Dual API Support**

All list and hash operations support **both API styles**:

```typescript
// JavaScript-style (lowercase, developer-friendly)
await client.rpush('list', 'val1', 'val2', 'val3'); // variadic
await client.rpush('list', ['val1', 'val2']); // array

// Redis-style (camelCase, drop-in compatible)
await client.rPush('list', 'val1', 'val2', 'val3'); // variadic
await client.rPush('list', ['val1', 'val2']); // array
```

### String Operations

#### `set(key: string, value: JsonSerializable): Promise<void>`

Sets a key-value pair with JSON value support.

#### `get(key: string): Promise<JsonSerializable | null>`

Gets a value by key. Returns `null` if key doesn't exist.

### List Operations

Both **JavaScript-style** (`rpush`, `lpush`) and **Redis-style** (`rPush`, `lPush`) are supported with flexible arguments:

#### `rpush` / `rPush` - Push to Tail

```typescript
// Variadic arguments
await client.rpush(key, val1, val2, val3);
await client.rPush(key, val1, val2, val3);

// Array argument
await client.rpush(key, [val1, val2, val3]);
await client.rPush(key, [val1, val2, val3]);
```

#### `lpush` / `lPush` - Push to Head

Same flexible argument patterns as `rpush/rPush`.

#### `rpop` / `rPop` - Pop from Tail

```typescript
const value = await client.rpop(key); // JavaScript-style
const value = await client.rPop(key); // Redis-style
```

#### `lpop` / `lPop` - Pop from Head

```typescript
const value = await client.lpop(key); // JavaScript-style
const value = await client.lPop(key); // Redis-style
```

### Hash Operations

Both **JavaScript-style** and **Redis-style** methods available:

#### Set/Get Fields

```typescript
await client.hset(key, field, value); // JavaScript-style
await client.hSet(key, field, value); // Redis-style

const value = await client.hget(key, field); // JavaScript-style
const value = await client.hGet(key, field); // Redis-style
```

#### Get All Fields

```typescript
const hash = await client.hgetall(key); // JavaScript-style
const hash = await client.hGetAll(key); // Redis-style
```

#### Delete Fields

```typescript
await client.hdel(key, field); // JavaScript-style
await client.hDel(key, field); // Redis-style
```

### Counter Operations

#### `incr(key: string): Promise<number>`

Increments a counter by 1. Returns new value.

#### `incrBy(key: string, increment: number): Promise<number>`

Increments a counter by specified amount. Returns new value.

### Utility Operations

#### `del(key: string): Promise<void>`

Deletes a key.

#### `clear(): Promise<void>`

Removes all keys from the store.

## Type Definitions

```typescript
// JSON serializable types (replaces 'any' for type safety)
type JsonPrimitive = string | number | boolean | null;
type JsonObject = { [Key in string]: JsonSerializable };
type JsonArray = JsonSerializable[];
type JsonSerializable = JsonPrimitive | JsonObject | JsonArray;

// Main client interface
interface ZapierStoreClient {
  // String operations
  set(key: string, value: JsonSerializable): Promise<void>;
  get(key: string): Promise<JsonSerializable | null>;

  // List operations
  lpush(key: string, ...values: JsonSerializable[]): Promise<number>;
  lpop(key: string): Promise<JsonSerializable | null>;
  rpush(key: string, ...values: JsonSerializable[]): Promise<number>;
  rpop(key: string): Promise<JsonSerializable | null>;

  // Hash operations
  hset(key: string, field: string, value: JsonSerializable): Promise<void>;
  hget(key: string, field: string): Promise<JsonSerializable | null>;
  hgetall(key: string): Promise<Record<string, JsonSerializable>>;
  hdel(key: string, field: string): Promise<void>;

  // Counter operations
  incr(key: string): Promise<number>;
  incrBy(key: string, increment: number): Promise<number>;

  // Utility operations
  del(key: string): Promise<void>;
  clear(): Promise<void>;
}
```

## Constraints & Validation

The client enforces all Zapier Store API constraints with immediate validation:

- **Secret Format**: 6-36 characters (length-based UUID validation)
- **Key Length**: Maximum 32 characters
- **Value Size**: Under 2500 bytes when JSON serialized
- **Data Types**: Only JSON serializable values
- **Fail-Fast**: Validation errors thrown immediately with descriptive messages

## Error Handling

The client follows a fail-fast, fail-loud approach:

- **Immediate Validation**: All parameters validated before API calls
- **Console Logging**: Constraint violations logged to console.error
- **Descriptive Messages**: Error messages include context and suggested fixes
- **Type Guards**: Runtime validation for data integrity

## Browser Usage

### Via CDN

```html
<!-- unpkg -->
<script src="https://unpkg.com/zapier-store-client@latest/dist/index.min.js"></script>

<!-- jsDelivr -->
<script src="https://cdn.jsdelivr.net/npm/zapier-store-client@latest/dist/index.min.js"></script>

<script>
  const client = ZapierStoreClient.createZapierStoreClient('your-secret');

  // Use the client
  client.set('key', 'value').then(() => {
    console.log('Value set!');
  });
</script>
```

### ES Modules

```html
<script type="module">
  import { createZapierStoreClient } from 'https://unpkg.com/zapier-store-client@latest/dist/index.esm.min.js';

  const client = createZapierStoreClient('your-secret');
  await client.set('key', 'value');
</script>
```

### ⚠️ CORS Limitations

**Important**: The Zapier Store API has CORS (Cross-Origin Resource Sharing) restrictions that may prevent browser usage from certain domains.

#### Common CORS Errors

```
Access to fetch at 'https://store.zapier.com/api/records' from origin 'https://yourdomain.com' has been blocked by CORS policy
```

#### Solutions

**1. Local Development (Recommended)**

```bash
# Use localhost for development - CORS is typically allowed
http://localhost:3000
http://127.0.0.1:8000
```

**2. Server-Side Usage (No CORS Issues)**

```javascript
// Node.js environment - no CORS restrictions
const { createZapierStoreClient } = require('zapier-store-client');
const client = createZapierStoreClient('your-secret');
```

**3. Proxy Server**

```javascript
// Set up a simple proxy to bypass CORS
const client = createZapierStoreClient('your-secret', {
  baseUrl: 'https://your-proxy.com/zapier-store',
});
```

**4. Development Workarounds**

- Use browser extensions that disable CORS (development only)
- Use a local proxy server during development
- Test with server-side rendering (SSR) frameworks

#### Supported Domains

- `localhost` and `127.0.0.1` (development)
- Domains explicitly whitelisted by Zapier
- Server-side environments (Node.js, etc.)

#### Troubleshooting

If you encounter CORS errors:

1. Check if you're running from a supported domain

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests: `npm test`
5. Build: `npm run build`
6. Submit a pull request

## Development

```bash
# Install dependencies
npm install

# Run tests
npm test

# Build all formats
npm run build

# Lint code
npm run lint

# Type check
npm run type-check
```

## License

MIT - see LICENSE file for details.

## Related

- [Zapier Store API Documentation](https://platform.zapier.com/docs/key-value-store)
- [Redis Commands Reference](https://redis.io/commands/)
- [node-redis](https://github.com/redis/node-redis) - Redis compatibility test patterns adapted from this excellent Redis client

---

## ⚠️ **Important Disclaimer**

**This is an unofficial, community-driven project.**

The author is a Zapier enthusiast who built this client as a labor of love to make the Zapier Store API more accessible to developers. This project is **not officially supported by Zapier** and is likely **not recommended by Zapier** for production use.

### **Intended Use Cases**

- **Hobby projects** that need to interact with Storage by Zapier
- **Personal automation** to enhance your Zaps with custom data
- **Learning and experimentation** with Zapier's APIs
- **Development and testing** environments

### **Not Recommended For**

- **Production applications** with critical data requirements
- **Enterprise systems** requiring official support
- **Commercial products** that depend on this client
- **High-traffic applications** without proper error handling

### **Why This Exists**

This client was created to help developers build more powerful Zaps by allowing custom applications to read from and write to Zapier's storage. It's designed for developers who want to extend their Zapier workflows with custom code while maintaining the familiar Redis-like interface.

**Use at your own risk** and consider this a community contribution rather than an official Zapier product.

---

Built with ❤️ for the Zapier developer community.
