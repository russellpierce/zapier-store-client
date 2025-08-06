/**
 * Strict overloads validation tests
 * Tests both compile-time and runtime validation of method signatures
 */

import { createTestClient } from '../setup/test-env';

describe('Strict Overloads Validation', () => {
  const client = createTestClient();

  beforeEach(async () => {
    await client.clear();
  });

  describe('List Operations - Variadic vs Array Arguments', () => {
    it('should accept variadic arguments for lpush', async () => {
      const key = 'test_lpush_variadic';
      
      // Should work with multiple arguments
      await expect(client.lpush(key, 'a', 'b', 'c')).resolves.toBe(3);
      
      // Should work with single argument
      await expect(client.lpush(key, 'single')).resolves.toBe(1);
      
      const result = await client.get(key);
      expect(result).toEqual(['single', 'c', 'b', 'a']);
    });

    it('should accept array argument for lpush', async () => {
      const key = 'test_lpush_array';
      
      // Should work with array
      await expect(client.lpush(key, ['a', 'b', 'c'])).resolves.toBe(3);
      
      // Should work with empty array (edge case) - but this should actually fail
      // because Redis doesn't allow pushing empty lists
      await expect(client.lpush(key, [])).rejects.toThrow('List push requires at least one value');
      
      const result = await client.get(key);
      expect(result).toEqual(['c', 'b', 'a']);
    });

    it('should accept variadic arguments for rpush', async () => {
      const key = 'test_rpush_variadic';
      
      await expect(client.rpush(key, 'a', 'b', 'c')).resolves.toBe(3);
      
      const result = await client.get(key);
      expect(result).toEqual(['a', 'b', 'c']);
    });

    it('should accept array argument for rpush', async () => {
      const key = 'test_rpush_array';
      
      await expect(client.rpush(key, ['a', 'b', 'c'])).resolves.toBe(3);
      
      const result = await client.get(key);
      expect(result).toEqual(['a', 'b', 'c']);
    });

    it('should reject invalid argument patterns', async () => {
      const key = 'test_invalid';
      
      // Should reject no arguments
      await expect(client.lpush(key)).rejects.toThrow('lpush requires at least one value');
      await expect(client.rpush(key)).rejects.toThrow('rpush requires at least one value');
      
      // These would be caught at compile time, but we can test runtime behavior
      // by casting to any to bypass TypeScript checking
      const clientAny = client as any;
      
      // Should reject mixed patterns: array followed by additional arguments
      await expect(clientAny.lpush(key, ['a', 'b'], 'c')).rejects.toThrow(
        'Invalid lpush arguments: use either lpush(key, ...values) or lpush(key, [values])'
      );
      
      await expect(clientAny.rpush(key, ['a', 'b'], 'c')).rejects.toThrow(
        'Invalid rpush arguments: use either rpush(key, ...values) or rpush(key, [values])'
      );
    });

    it('should handle edge cases correctly', async () => {
      const key = 'test_edges';
      
      // Should handle falsy values in variadic form
      await client.lpush(key, 0, false, '', null);
      let result = await client.get(key);
      expect(result).toEqual([null, '', false, 0]);
      
      // Should handle falsy values in array form
      await client.rpush(key, [0, false, '', null]);
      result = await client.get(key);
      expect(result).toEqual([null, '', false, 0, 0, false, '', null]);
    });
  });

  describe('Redis-style Aliases', () => {
    it('should support Redis-style list method names', async () => {
      const key = 'test_redis_style';
      
      // Test camelCase Redis-style methods
      await client.lPush(key, 'a', 'b');
      await client.rPush(key, 'c', 'd');
      
      const result = await client.get(key);
      expect(result).toEqual(['b', 'a', 'c', 'd']);
      
      // Test pop operations
      const leftPop = await client.lPop(key);
      expect(leftPop).toBe('b');
      
      const rightPop = await client.rPop(key);
      expect(rightPop).toBe('d');
      
      const finalResult = await client.get(key);
      expect(finalResult).toEqual(['a', 'c']);
    });

    it('should support Redis-style hash method names', async () => {
      const key = 'test_redis_hash';
      
      // Test camelCase Redis-style methods
      await client.hSet(key, 'field1', 'value1');
      await client.hSet(key, 'field2', 'value2');
      
      const value = await client.hGet(key, 'field1');
      expect(value).toBe('value1');
      
      const all = await client.hGetAll(key);
      expect(all).toEqual({
        field1: 'value1',
        field2: 'value2'
      });
      
      await client.hDel(key, 'field1');
      const afterDelete = await client.hGetAll(key);
      expect(afterDelete).toEqual({
        field2: 'value2'
      });
    });

    it('should ensure both styles work identically', async () => {
      const key1 = 'test_js_style';
      const key2 = 'test_redis_style';
      
      // Perform identical operations with both styles
      await client.lpush(key1, 'a', 'b', 'c');
      await client.lPush(key2, 'a', 'b', 'c');
      
      const result1 = await client.get(key1);
      const result2 = await client.get(key2);
      
      expect(result1).toEqual(result2);
      expect(result1).toEqual(['c', 'b', 'a']);
      
      // Test pops
      const pop1 = await client.lpop(key1);
      const pop2 = await client.lPop(key2);
      
      expect(pop1).toBe(pop2);
      expect(pop1).toBe('c');
    });
  });

  describe('Behavioral Consistency', () => {
    it('should maintain consistency between variadic and array patterns', async () => {
      const key1 = 'test_variadic';
      const key2 = 'test_array';
      
      const values = ['x', 'y', 'z'];
      
      // Same operation, different argument patterns
      await client.rpush(key1, ...values);  // Variadic
      await client.rpush(key2, values);     // Array
      
      const result1 = await client.get(key1);
      const result2 = await client.get(key2);
      
      expect(result1).toEqual(result2);
      expect(result1).toEqual(values);
    });

    it('should handle complex mixed operations', async () => {
      const key = 'test_complex';
      
      // Mix variadic and array patterns
      await client.rpush(key, 'a', 'b');           // Variadic
      await client.lpush(key, ['x', 'y']);         // Array
      await client.rPush(key, 'c');                // Redis-style variadic
      await client.lPush(key, ['z']);              // Redis-style array
      
      const result = await client.get(key);
      expect(result).toEqual(['z', 'y', 'x', 'a', 'b', 'c']);
    });
  });

  describe('Type Safety Validation', () => {
    it('should handle various JSON-serializable types', async () => {
      const key = 'test_types';
      
      const values = [
        'string',
        42,
        true,
        null,
        { nested: 'object' },
        [1, 2, 3],
        0,        // Falsy number
        false,    // Falsy boolean
        ''        // Falsy string
      ];
      
      // Test with variadic pattern
      await client.rpush(key, ...values);
      let result = await client.get(key);
      expect(result).toEqual(values);
      
      // Clear and test with array pattern
      await client.del(key);
      await client.rpush(key, values);
      result = await client.get(key);
      expect(result).toEqual(values);
    });

    it('should preserve exact values including falsy ones', async () => {
      const key = 'test_falsy';
      
      await client.lpush(key, 0, false, '', null);
      
      // Pop each value and verify it's exactly what we pushed
      expect(await client.lpop(key)).toBe(null);
      expect(await client.lpop(key)).toBe('');
      expect(await client.lpop(key)).toBe(false);
      expect(await client.lpop(key)).toBe(0);
      
      // List should be empty now
      expect(await client.lpop(key)).toBeNull();
    });
  });
});