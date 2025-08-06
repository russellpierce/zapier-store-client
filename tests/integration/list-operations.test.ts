/**
 * Integration tests for list operations (LPUSH/RPUSH/LPOP/RPOP)
 * Tests against real Zapier Store API
 */

import { createTestClient, generateTestKey, delay } from '../setup/test-env';

describe('List Operations Integration Tests', () => {
  const client = createTestClient();

  describe('LPUSH and RPUSH operations', () => {
    it('should push values to both ends and maintain correct order', async () => {
      const key = generateTestKey('list_push');
      
      // Start with empty list, push to right (tail)
      await client.rpush(key, 'first');
      await delay();
      
      // Push to right again  
      await client.rpush(key, 'second');
      await delay();
      
      // Push to left (head)
      await client.lpush(key, 'zero');
      await delay();
      
      // Get the list to verify order
      const list = await client.get(key);
      expect(Array.isArray(list)).toBe(true);
      expect(list).toEqual(['zero', 'first', 'second']);

      await client.del(key);
    });

    it('should handle multiple values in single push operations', async () => {
      const key = generateTestKey('list_multi_push');
      
      // Push multiple values to right
      await client.rpush(key, 'a', 'b', 'c');
      await delay();
      
      // Push multiple values to left  
      await client.lpush(key, 'z', 'y', 'x');
      await delay();
      
      const list = await client.get(key);
      // lpush adds in reverse order: z,y,x + existing a,b,c
      expect(list).toEqual(['x', 'y', 'z', 'a', 'b', 'c']);

      await client.del(key);
    });
  });

  describe('LPOP and RPOP operations', () => {
    it('should pop values from both ends in correct order', async () => {
      const key = generateTestKey('list_pop');
      
      // Set up a list with known values
      await client.rpush(key, 'first', 'second', 'third', 'fourth');
      await delay();
      
      // Verify initial state
      let list = await client.get(key);
      expect(list).toEqual(['first', 'second', 'third', 'fourth']);
      
      // Pop from left (head)
      const leftPop1 = await client.lpop(key);
      expect(leftPop1).toBe('first');
      await delay();
      
      // Pop from right (tail)
      const rightPop1 = await client.rpop(key);
      expect(rightPop1).toBe('fourth');
      await delay();
      
      // Verify remaining list
      list = await client.get(key);
      expect(list).toEqual(['second', 'third']);
      
      // Pop remaining values
      const leftPop2 = await client.lpop(key);
      expect(leftPop2).toBe('second');
      await delay();
      
      const rightPop2 = await client.rpop(key);
      expect(rightPop2).toBe('third');
      await delay();
      
      // List should be empty now
      list = await client.get(key);
      expect(list).toEqual([]);

      await client.del(key);
    });

    it('should return null when popping from empty list', async () => {
      const key = generateTestKey('empty_list_pop');
      
      // Try to pop from non-existent list
      const leftPop = await client.lpop(key);
      expect(leftPop).toBeNull();
      
      const rightPop = await client.rpop(key);
      expect(rightPop).toBeNull();
    });

    it('should handle single-item list correctly', async () => {
      const key = generateTestKey('single_item_list');
      
      await client.rpush(key, 'only-item');
      await delay();
      
      const item = await client.lpop(key);
      expect(item).toBe('only-item');
      await delay();
      
      // List should be empty now
      const list = await client.get(key);
      expect(list).toEqual([]);

      await client.del(key);
    });
  });

  describe('Complex list operations workflow', () => {
    it('should handle complex push/pop sequence correctly', async () => {
      const key = generateTestKey('complex_list');
      
      // Build list: [1, 2, 3]
      await client.rpush(key, 1, 2, 3);
      await delay();
      
      // Add to front: [0, 1, 2, 3]
      await client.lpush(key, 0);
      await delay();
      
      // Add to back: [0, 1, 2, 3, 4]
      await client.rpush(key, 4);
      await delay();
      
      // Verify full list
      let list = await client.get(key);
      expect(list).toEqual([0, 1, 2, 3, 4]);
      
      // Pop from both ends: [1, 2, 3]
      const left = await client.lpop(key);
      expect(left).toBe(0);
      await delay();
      
      const right = await client.rpop(key);
      expect(right).toBe(4);
      await delay();
      
      // Verify remaining
      list = await client.get(key);
      expect(list).toEqual([1, 2, 3]);

      await client.del(key);
    });
  });
});