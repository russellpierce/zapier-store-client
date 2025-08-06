/**
 * Simple Redis compatibility validation tests
 * Tests Redis-like behavior without requiring Docker containers
 */

import { createTestClient, generateTestKey } from '../setup/test-env';

describe('Redis Compatibility Validation', () => {
  const client = createTestClient();

  beforeEach(async () => {
    await client.clear();
  });

  describe('Redis-like Semantics Validation', () => {
    it('should follow Redis string operation semantics', async () => {
      const key = generateTestKey('redis_str');

      // SET and GET behavior
      await client.set(key, 'test-value');
      const value = await client.get(key);
      expect(value).toBe('test-value');

      // GET non-existent key should return null (Redis behavior)
      const missing = await client.get(generateTestKey('missing'));
      expect(missing).toBeNull();

      // Overwrite existing value
      await client.set(key, 'new-value');
      const updated = await client.get(key);
      expect(updated).toBe('new-value');
    });

    it('should follow Redis list operation semantics', async () => {
      const key = generateTestKey('redis_list');

      // RPUSH creates list and adds to right
      await client.rpush(key, 'a', 'b', 'c');
      let list = await client.get(key);
      expect(list).toEqual(['a', 'b', 'c']);

      // LPUSH adds to left
      await client.lpush(key, 'x', 'y');
      list = await client.get(key);
      expect(list).toEqual(['y', 'x', 'a', 'b', 'c']);

      // LPOP removes and returns from left
      const leftPop = await client.lpop(key);
      expect(leftPop).toBe('y');
      list = await client.get(key);
      expect(list).toEqual(['x', 'a', 'b', 'c']);

      // RPOP removes and returns from right
      const rightPop = await client.rpop(key);
      expect(rightPop).toBe('c');
      list = await client.get(key);
      expect(list).toEqual(['x', 'a', 'b']);

      // Pop from empty list returns null (Redis behavior)
      await client.del(key);
      const emptyPop = await client.lpop(key);
      expect(emptyPop).toBeNull();
    });

    it('should follow Redis hash operation semantics', async () => {
      const key = generateTestKey('redis_hash');

      // HSET creates hash and sets field
      await client.hset(key, 'field1', 'value1');
      let value = await client.hget(key, 'field1');
      expect(value).toBe('value1');

      // Add more fields
      await client.hset(key, 'field2', 'value2');
      await client.hset(key, 'field3', 'value3');

      // HGETALL returns all fields
      const hash = await client.hgetall(key);
      expect(hash).toEqual({
        field1: 'value1',
        field2: 'value2',
        field3: 'value3'
      });

      // HDEL removes field
      await client.hdel(key, 'field2');
      const updatedHash = await client.hgetall(key);
      expect(updatedHash).toEqual({
        field1: 'value1',
        field3: 'value3'
      });

      // HGET non-existent field returns null
      const missing = await client.hget(key, 'missing_field');
      expect(missing).toBeNull();

      // HGETALL non-existent key returns null (our choice vs Redis empty object)
      const missingHash = await client.hgetall(generateTestKey('missing_hash'));
      expect(missingHash).toBeNull();
    });

    it('should follow Redis counter operation semantics', async () => {
      const key = generateTestKey('redis_counter');

      // INCR on non-existent key starts at 0 and increments to 1
      const first = await client.incr(key);
      expect(first).toBe(1);

      // Subsequent INCR operations increment by 1
      const second = await client.incr(key);
      expect(second).toBe(2);

      const third = await client.incr(key);
      expect(third).toBe(3);

      // Value should be stored as number
      const stored = await client.get(key);
      expect(stored).toBe(3);
    });

    it('should follow Redis key operation semantics', async () => {
      const key = generateTestKey('redis_del');

      // Set a value
      await client.set(key, 'to-delete');
      let value = await client.get(key);
      expect(value).toBe('to-delete');

      // DEL removes the key
      await client.del(key);
      value = await client.get(key);
      expect(value).toBeNull();

      // DEL on non-existent key should not error
      await expect(client.del(generateTestKey('missing'))).resolves.not.toThrow();
    });

    it('should handle data type consistency like Redis', async () => {
      // Redis treats all stored values as strings/bytes unless using specific data structure commands
      // Our implementation stores JSON values but should behave consistently

      const stringKey = generateTestKey('type_str');
      const numberKey = generateTestKey('type_num');
      const boolKey = generateTestKey('type_bool');
      const objectKey = generateTestKey('type_obj');

      // Test different data types
      await client.set(stringKey, 'hello');
      await client.set(numberKey, 42);
      await client.set(boolKey, true);
      await client.set(objectKey, { nested: 'value' });

      // All should be retrievable as their original types
      expect(await client.get(stringKey)).toBe('hello');
      expect(await client.get(numberKey)).toBe(42);
      expect(await client.get(boolKey)).toBe(true);
      expect(await client.get(objectKey)).toEqual({ nested: 'value' });
    });

    it('should handle edge cases consistently', async () => {
      // Test falsy values (important for our previous bug fix)
      const zeroKey = generateTestKey('edge_zero');
      const falseKey = generateTestKey('edge_false');
      const emptyKey = generateTestKey('edge_empty');
      const nullKey = generateTestKey('edge_null');

      await client.set(zeroKey, 0);
      await client.set(falseKey, false);
      await client.set(emptyKey, '');
      await client.set(nullKey, null);

      expect(await client.get(zeroKey)).toBe(0);
      expect(await client.get(falseKey)).toBe(false);
      expect(await client.get(emptyKey)).toBe('');
      expect(await client.get(nullKey)).toBe(null);

      // Test list operations with falsy values
      const listKey = generateTestKey('edge_list');
      await client.rpush(listKey, 0, false, '', 'valid');
      
      const list = await client.get(listKey);
      expect(list).toEqual([0, false, '', 'valid']);

      // Pop falsy values should return the actual values, not null
      const popped = await client.lpop(listKey);
      expect(popped).toBe(0); // This was our bug - was returning null instead of 0
    });
  });

  describe('Redis Command Behavior Consistency', () => {
    it('should maintain list ordering like Redis LPUSH/RPUSH', async () => {
      const key = generateTestKey('order_test');

      // Build list step by step like Redis would
      await client.rpush(key, '1'); // [1]
      await client.rpush(key, '2'); // [1, 2]
      await client.lpush(key, '0'); // [0, 1, 2]
      await client.rpush(key, '3'); // [0, 1, 2, 3]
      await client.lpush(key, '-1'); // [-1, 0, 1, 2, 3]

      const final = await client.get(key);
      expect(final).toEqual(['-1', '0', '1', '2', '3']);
    });

    it('should handle hash field operations like Redis', async () => {
      const key = generateTestKey('hash_ops');

      // Set initial fields
      await client.hset(key, 'a', '1');
      await client.hset(key, 'b', '2');
      await client.hset(key, 'c', '3');

      // Update existing field
      await client.hset(key, 'b', 'updated');

      // Verify state
      expect(await client.hget(key, 'a')).toBe('1');
      expect(await client.hget(key, 'b')).toBe('updated');
      expect(await client.hget(key, 'c')).toBe('3');

      // Delete field
      await client.hdel(key, 'a');
      expect(await client.hget(key, 'a')).toBeNull();

      // Remaining fields should be intact
      const remaining = await client.hgetall(key);
      expect(remaining).toEqual({
        b: 'updated',
        c: '3'
      });
    });

    it('should handle counter operations like Redis INCR', async () => {
      const key = generateTestKey('incr_test');

      // Multiple increments
      const results = [];
      for (let i = 0; i < 10; i++) {
        results.push(await client.incr(key));
      }

      expect(results).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

      // Final value should match last increment
      const final = await client.get(key);
      expect(final).toBe(10);
    });
  });
});