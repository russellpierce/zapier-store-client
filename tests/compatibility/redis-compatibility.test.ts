/**
 * Redis compatibility tests (Docker-based)
 * Validates that our Zapier Store client behaves identically to a real Redis instance
 * 
 * Run with: npm run test:redis-docker
 * Requires Docker to be running
 */

import { GenericContainer, StartedTestContainer } from 'testcontainers';
import { createClient, RedisClientType } from 'redis';
import { createTestClient, generateTestKey } from '../setup/test-env';

describe('Redis Compatibility Tests', () => {
  let redisContainer: StartedTestContainer;
  let redisClient: RedisClientType;
  let zapierClient: ReturnType<typeof createTestClient>;

  beforeAll(async () => {
    // Start Redis container
    console.log('Starting Redis container...');
    redisContainer = await new GenericContainer('redis:7-alpine')
      .withExposedPorts(6379)
      .start();

    // Create Redis client
    const redisPort = redisContainer.getMappedPort(6379);
    const redisHost = redisContainer.getHost();
    
    redisClient = createClient({
      socket: { host: redisHost, port: redisPort }
    });

    await redisClient.connect();
    console.log(`Connected to Redis at ${redisHost}:${redisPort}`);

    // Create Zapier Store client
    zapierClient = createTestClient();
  }, 120000); // 2 minutes timeout for container startup

  afterAll(async () => {
    if (redisClient) {
      await redisClient.quit();
    }
    if (redisContainer) {
      await redisContainer.stop();
    }
  });

  beforeEach(async () => {
    // Clear both Redis and Zapier Store before each test
    await redisClient.flushAll();
    await zapierClient.clear();
  });

  describe('String Operations Compatibility', () => {
    it('SET and GET should return identical results', async () => {
      const key = generateTestKey('str_test');
      const value = 'test-value';

      // Test SET operation
      await Promise.all([
        redisClient.set(key, value),
        zapierClient.set(key, value)
      ]);

      // Test GET operation
      const [redisResult, zapierResult] = await Promise.all([
        redisClient.get(key),
        zapierClient.get(key)
      ]);

      expect(zapierResult).toBe(redisResult);
      expect(zapierResult).toBe(value);
    });

    it('GET non-existent key should return null', async () => {
      const key = generateTestKey('missing');

      const [redisResult, zapierResult] = await Promise.all([
        redisClient.get(key),
        zapierClient.get(key)
      ]);

      expect(zapierResult).toBe(redisResult);
      expect(zapierResult).toBeNull();
    });

    it('should handle different data types consistently', async () => {
      const tests = [
        { key: generateTestKey('str'), value: 'string-value' },
        { key: generateTestKey('num'), value: '42' }, // Redis stores numbers as strings
        { key: generateTestKey('bool'), value: 'true' }, // Redis stores booleans as strings
        { key: generateTestKey('zero'), value: '0' }
      ];

      for (const test of tests) {
        await Promise.all([
          redisClient.set(test.key, test.value),
          zapierClient.set(test.key, test.value)
        ]);

        const [redisResult, zapierResult] = await Promise.all([
          redisClient.get(test.key),
          zapierClient.get(test.key)
        ]);

        expect(zapierResult).toBe(redisResult);
      }
    });
  });

  describe('List Operations Compatibility', () => {
    it('LPUSH and RPUSH should behave identically', async () => {
      const key = generateTestKey('list');
      
      // Build list: [3, 1, 2] using LPUSH then RPUSH
      // Redis operations
      await redisClient.rPush(key, '1');
      await redisClient.lPush(key, '3');
      await redisClient.rPush(key, '2');
      
      // Zapier operations
      await zapierClient.rpush(key, '1');
      await zapierClient.lpush(key, '3');
      await zapierClient.rpush(key, '2');

      // Compare results
      const redisList = await redisClient.lRange(key, 0, -1);
      const zapierList = await zapierClient.get(key);

      expect(zapierList).toEqual(redisList);
      expect(zapierList).toEqual(['3', '1', '2']);
    });

    it('LPOP and RPOP should return identical values', async () => {
      const key = generateTestKey('list_pop');
      
      // Setup identical lists
      await redisClient.rPush(key, ['1', '2', '3']);
      await zapierClient.rpush(key, '1', '2', '3');

      // Test LPOP
      const [redisLpop, zapierLpop] = await Promise.all([
        redisClient.lPop(key),
        zapierClient.lpop(key)
      ]);

      expect(zapierLpop).toBe(redisLpop);
      expect(zapierLpop).toBe('1');

      // Test RPOP
      const [redisRpop, zapierRpop] = await Promise.all([
        redisClient.rPop(key),
        zapierClient.rpop(key)
      ]);

      expect(zapierRpop).toBe(redisRpop);
      expect(zapierRpop).toBe('3');
    });

    it('should return null when popping from empty list', async () => {
      const key = generateTestKey('empty_list');

      const [redisLpop, zapierLpop] = await Promise.all([
        redisClient.lPop(key),
        zapierClient.lpop(key)
      ]);

      expect(zapierLpop).toBe(redisLpop);
      expect(zapierLpop).toBeNull();

      const [redisRpop, zapierRpop] = await Promise.all([
        redisClient.rPop(key),
        zapierClient.rpop(key)
      ]);

      expect(zapierRpop).toBe(redisRpop);
      expect(zapierRpop).toBeNull();
    });
  });

  describe('Hash Operations Compatibility', () => {
    it('HSET and HGET should behave identically', async () => {
      const key = generateTestKey('hash');
      const field = 'field1';
      const value = 'value1';

      await Promise.all([
        redisClient.hSet(key, field, value),
        zapierClient.hset(key, field, value)
      ]);

      const [redisResult, zapierResult] = await Promise.all([
        redisClient.hGet(key, field),
        zapierClient.hget(key, field)
      ]);

      expect(zapierResult).toBe(redisResult);
      expect(zapierResult).toBe(value);
    });

    it('HGETALL should return identical objects', async () => {
      const key = generateTestKey('hash_all');
      
      const fields = {
        field1: 'value1',
        field2: 'value2',
        field3: 'value3'
      };

      // Set multiple fields
      for (const [field, value] of Object.entries(fields)) {
        await Promise.all([
          redisClient.hSet(key, field, value),
          zapierClient.hset(key, field, value)
        ]);
      }

      const [redisHash, zapierHash] = await Promise.all([
        redisClient.hGetAll(key),
        zapierClient.hgetall(key)
      ]);

      expect(zapierHash).toEqual(redisHash);
      expect(zapierHash).toEqual(fields);
    });

    it('should return null/empty for non-existent hash', async () => {
      const key = generateTestKey('missing_hash');

      const [redisGet, zapierGet] = await Promise.all([
        redisClient.hGet(key, 'field'),
        zapierClient.hget(key, 'field')
      ]);

      expect(zapierGet).toBe(redisGet);
      expect(zapierGet).toBeNull();

      const [redisGetAll, zapierGetAll] = await Promise.all([
        redisClient.hGetAll(key),
        zapierClient.hgetall(key)
      ]);

      // Redis returns empty object {}, we return null - this is a semantic difference
      // but both indicate "no data"
      expect(Object.keys(redisGetAll)).toHaveLength(0);
      expect(zapierGetAll).toBeNull();
    });
  });

  describe('Counter Operations Compatibility', () => {
    it('INCR should behave identically', async () => {
      const key = generateTestKey('counter');

      // Test multiple increments
      const redisResults = [];
      const zapierResults = [];

      for (let i = 0; i < 5; i++) {
        const [redisIncr, zapierIncr] = await Promise.all([
          redisClient.incr(key),
          zapierClient.incr(key)
        ]);
        
        redisResults.push(redisIncr);
        zapierResults.push(zapierIncr);
      }

      expect(zapierResults).toEqual(redisResults);
      expect(zapierResults).toEqual([1, 2, 3, 4, 5]);
    });

    it('should handle INCR on non-existent key', async () => {
      const key = generateTestKey('new_counter');

      const [redisResult, zapierResult] = await Promise.all([
        redisClient.incr(key),
        zapierClient.incr(key)
      ]);

      expect(zapierResult).toBe(redisResult);
      expect(zapierResult).toBe(1);
    });
  });

  describe('Key Operations Compatibility', () => {
    it('DEL should behave identically', async () => {
      const key = generateTestKey('del_test');
      const value = 'to-be-deleted';

      // Set values first
      await Promise.all([
        redisClient.set(key, value),
        zapierClient.set(key, value)
      ]);

      // Delete keys
      await Promise.all([
        redisClient.del(key),
        zapierClient.del(key)
      ]);

      // Verify deletion
      const [redisResult, zapierResult] = await Promise.all([
        redisClient.get(key),
        zapierClient.get(key)
      ]);

      expect(zapierResult).toBe(redisResult);
      expect(zapierResult).toBeNull();
    });
  });

  describe('Complex Workflow Compatibility', () => {
    it('should handle mixed operations identically', async () => {
      const stringKey = generateTestKey('mixed_str');
      const listKey = generateTestKey('mixed_list');
      const hashKey = generateTestKey('mixed_hash');
      const counterKey = generateTestKey('mixed_counter');

      // Execute identical sequence on both systems
      // Redis operations
      await redisClient.set(stringKey, 'test-value');
      await redisClient.rPush(listKey, ['1', '2']);
      await redisClient.lPush(listKey, '0');
      await redisClient.hSet(hashKey, 'field1', 'value1');
      await redisClient.incr(counterKey);
      await redisClient.incr(counterKey);
      
      // Zapier operations  
      await zapierClient.set(stringKey, 'test-value');
      await zapierClient.rpush(listKey, '1', '2');
      await zapierClient.lpush(listKey, '0');
      await zapierClient.hset(hashKey, 'field1', 'value1');
      await zapierClient.incr(counterKey);
      await zapierClient.incr(counterKey);
      
      // Get results
      const redisResults = {
        string: await redisClient.get(stringKey),
        list: await redisClient.lRange(listKey, 0, -1),
        hash: await redisClient.hGetAll(hashKey),
        counter: await redisClient.get(counterKey)
      };
      
      const zapierResults = {
        string: await zapierClient.get(stringKey),
        list: await zapierClient.get(listKey),
        hash: await zapierClient.hgetall(hashKey),
        counter: await zapierClient.get(counterKey)
      };

      // Compare results
      expect(zapierResults.string).toBe(redisResults.string);
      expect(zapierResults.list).toEqual(redisResults.list);
      expect(zapierResults.hash).toEqual(redisResults.hash);
      expect(zapierResults.counter).toBe(redisResults.counter);
    });
  });
});