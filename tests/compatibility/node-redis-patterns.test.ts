/**
 * Test cases borrowed from node-redis doctests
 * Ensures our implementation matches node-redis behavior patterns
 * 
 * Credit: Test patterns adapted from the node-redis project
 * https://github.com/redis/node-redis
 * Licensed under MIT License
 */

import { createTestClient, generateTestKey } from '../setup/test-env';

describe('Node-Redis Compatibility Patterns', () => {
  const client = createTestClient();

  beforeEach(async () => {
    await client.clear();
  });

  describe('String Operations - Following node-redis patterns', () => {
    it('should handle numeric string increment like node-redis', async () => {
      const key = generateTestKey('counter');
      
      // Set initial string value
      await client.set(key, '10');
      const initial = await client.get(key);
      expect(initial).toBe('10'); // Should be string initially (Redis-like)
      
      // Increment should work on numeric strings
      const incremented = await client.incr(key);
      expect(incremented).toBe(11); // Returns number
      
      // Verify stored value
      const final = await client.get(key);
      expect(final).toBe(11); // Our implementation stores as number
    });

    it('should handle INCR on non-existent key like node-redis', async () => {
      const key = generateTestKey('new_counter');
      
      // INCR on non-existent key should start at 0 and increment to 1
      const result = await client.incr(key);
      expect(result).toBe(1);
      
      const stored = await client.get(key);
      expect(stored).toBe(1);
    });

    it('should handle multiple string values', async () => {
      const key1 = generateTestKey('str1');
      const key2 = generateTestKey('str2');
      const key3 = generateTestKey('str3');
      
      // Set multiple values
      await client.set(key1, 'Deimos');
      await client.set(key2, 'bike');
      await client.set(key3, 'total_crashes');
      
      // Verify all values
      expect(await client.get(key1)).toBe('Deimos');
      expect(await client.get(key2)).toBe('bike');
      expect(await client.get(key3)).toBe('total_crashes');
    });
  });

  describe('List Operations - Following node-redis patterns', () => {
    it('should match node-redis push/pop behavior exactly', async () => {
      const key = generateTestKey('redis_list');
      
      // Following node-redis doctest pattern
      await client.rPush(key, ['value1', 'value2']);
      await client.lPush(key, ['value0']);
      
      const list = await client.get(key);
      expect(list).toEqual(['value0', 'value1', 'value2']);
      
      // Test pops
      const leftPop = await client.lPop(key);
      expect(leftPop).toBe('value0');
      
      const rightPop = await client.rPop(key);
      expect(rightPop).toBe('value2');
      
      const remaining = await client.get(key);
      expect(remaining).toEqual(['value1']);
    });

    it('should handle empty list pops like node-redis', async () => {
      const key = generateTestKey('empty_list');
      
      // Pop from non-existent list should return null
      const emptyPop = await client.lPop(key);
      expect(emptyPop).toBeNull();
      
      const emptyRpop = await client.rPop(key);
      expect(emptyRpop).toBeNull();
    });

    it('should handle multiple element push like node-redis', async () => {
      const key = generateTestKey('multi_push');
      
      // Push multiple elements at once
      await client.rPush(key, ['a', 'b', 'c', 'd', 'e']);
      const length = await client.get(key);
      expect(length).toEqual(['a', 'b', 'c', 'd', 'e']);
      
      // Pop multiple would require LPOP COUNT, but we can simulate
      const first = await client.lPop(key);
      const second = await client.lPop(key);
      expect(first).toBe('a');
      expect(second).toBe('b');
    });
  });

  describe('Hash Operations - Following node-redis patterns', () => {
    it('should match node-redis hash field operations', async () => {
      const key = generateTestKey('redis_hash');
      
      // Set single field
      await client.hSet(key, 'field1', 'value1');
      const value1 = await client.hGet(key, 'field1');
      expect(value1).toBe('value1');
      
      // Get non-existent field should return null
      const missing = await client.hGet(key, 'missing_field');
      expect(missing).toBeNull();
      
      // Set multiple fields
      await client.hSet(key, 'field2', 'value2');
      await client.hSet(key, 'field3', 'value3');
      
      // Get all fields
      const allFields = await client.hGetAll(key);
      expect(allFields).toEqual({
        field1: 'value1',
        field2: 'value2',
        field3: 'value3'
      });
    });

    it('should handle hash field deletion like node-redis', async () => {
      const key = generateTestKey('hash_del');
      
      await client.hSet(key, 'keep', 'this');
      await client.hSet(key, 'delete', 'this');
      
      // Delete field
      await client.hDel(key, 'delete');
      
      // Verify deletion
      const deleted = await client.hGet(key, 'delete');
      expect(deleted).toBeNull();
      
      const kept = await client.hGet(key, 'keep');
      expect(kept).toBe('this');
      
      const remaining = await client.hGetAll(key);
      expect(remaining).toEqual({ keep: 'this' });
    });

    it('should handle non-existent hash like node-redis', async () => {
      const key = generateTestKey('missing_hash');
      
      // Get from non-existent hash
      const missing = await client.hGet(key, 'field');
      expect(missing).toBeNull();
      
      // Get all from non-existent hash - Redis returns empty object, we return null
      // This is a semantic choice we made
      const missingAll = await client.hGetAll(key);
      expect(missingAll).toBeNull(); // Our implementation choice
    });
  });

  describe('RESP Type Compatibility', () => {
    it('should handle Redis-like type representations', async () => {
      const tests = [
        { key: 'string', value: 'hello', type: 'string' },
        { key: 'number', value: 42, type: 'number' },
        { key: 'boolean', value: true, type: 'boolean' },
        { key: 'null_val', value: null, type: 'object' }, // typeof null is 'object'
        { key: 'array', value: [1, 2, 3], type: 'object' },
        { key: 'object', value: { nested: 'value' }, type: 'object' }
      ];
      
      // Set all values
      for (const test of tests) {
        await client.set(test.key, test.value);
      }
      
      // Verify types are preserved
      for (const test of tests) {
        const retrieved = await client.get(test.key);
        expect(retrieved).toEqual(test.value);
        expect(typeof retrieved).toBe(test.type);
      }
    });

    it('should handle Redis numeric string behavior', async () => {
      const key = generateTestKey('numeric_str');
      
      // Redis stores everything as strings internally, but we store JSON types
      await client.set(key, '123');
      const stringVal = await client.get(key);
      expect(stringVal).toBe('123');
      expect(typeof stringVal).toBe('string');
      
      // After INCR, should become number
      await client.incr(key);
      const numVal = await client.get(key);
      expect(numVal).toBe(124);
      expect(typeof numVal).toBe('number');
    });

    it('should handle edge case values like node-redis', async () => {
      const tests = [
        { key: 'zero', value: 0 },
        { key: 'false', value: false },
        { key: 'empty_str', value: '' },
        { key: 'empty_array', value: [] },
        { key: 'empty_obj', value: {} }
      ];
      
      for (const test of tests) {
        await client.set(test.key, test.value);
        const retrieved = await client.get(test.key);
        expect(retrieved).toEqual(test.value);
      }
    });
  });

  describe('Error Behavior Matching', () => {
    it('should handle INCR on non-numeric string like Redis would', async () => {
      const key = generateTestKey('non_numeric');
      
      await client.set(key, 'not_a_number');
      
      // Redis would return an error for INCR on non-numeric string
      // Our implementation should also error
      await expect(client.incr(key)).rejects.toThrow();
    });

    it('should handle operations on wrong data types appropriately', async () => {
      const key = generateTestKey('wrong_type');
      
      // Set as string
      await client.set(key, 'string_value');
      
      // Try list operation on string - should handle gracefully or error
      // Redis would return a type error
      await expect(client.lPop(key)).rejects.toThrow();
    });
  });

  describe('Consistency with Redis Semantics', () => {
    it('should maintain consistent ordering in lists', async () => {
      const key = generateTestKey('order_test');
      
      // Build list with specific order
      await client.rPush(key, ['1', '2', '3']);
      await client.lPush(key, ['0']);
      await client.rPush(key, ['4']);
      await client.lPush(key, ['-1']);
      
      const list = await client.get(key);
      expect(list).toEqual(['-1', '0', '1', '2', '3', '4']);
      
      // Pop from both ends
      expect(await client.lPop(key)).toBe('-1');
      expect(await client.rPop(key)).toBe('4');
      
      const final = await client.get(key);
      expect(final).toEqual(['0', '1', '2', '3']);
    });
  });
});