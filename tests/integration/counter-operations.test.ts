/**
 * Integration tests for counter operations (INCR) and utility operations (CLEAR)
 * Tests against real Zapier Store API
 */

import { createTestClient, generateTestKey, delay } from '../setup/test-env';

describe('Counter and Utility Operations Integration Tests', () => {
  const client = createTestClient();

  describe('INCR operations', () => {
    it('should increment a non-existent counter starting from 0', async () => {
      const key = generateTestKey('counter_new');
      
      // First increment should start from 0
      const result1 = await client.incr(key);
      expect(result1).toBe(1);
      await delay();
      
      // Verify the value was stored
      const stored = await client.get(key);
      expect(stored).toBe(1);

      await client.del(key);
    });

    it('should increment an existing counter correctly', async () => {
      const key = generateTestKey('counter_existing');
      
      // Set initial value
      await client.set(key, 5);
      await delay();
      
      // Increment it
      const result = await client.incr(key);
      expect(result).toBe(6);
      await delay();
      
      // Verify the stored value
      const stored = await client.get(key);
      expect(stored).toBe(6);

      await client.del(key);
    });

    it('should handle multiple increments correctly', async () => {
      const key = generateTestKey('counter_multiple');
      
      // Multiple increments
      const result1 = await client.incr(key);
      expect(result1).toBe(1);
      await delay();
      
      const result2 = await client.incr(key);
      expect(result2).toBe(2);
      await delay();
      
      const result3 = await client.incr(key);
      expect(result3).toBe(3);
      await delay();
      
      // Verify final value
      const final = await client.get(key);
      expect(final).toBe(3);

      await client.del(key);
    });

    it('should handle negative numbers correctly', async () => {
      const key = generateTestKey('counter_negative');
      
      // Set negative initial value
      await client.set(key, -5);
      await delay();
      
      // Increment from negative
      const result = await client.incr(key);
      expect(result).toBe(-4);
      await delay();
      
      // Continue incrementing
      const result2 = await client.incr(key);
      expect(result2).toBe(-3);

      await client.del(key);
    });

    it('should increment through zero correctly', async () => {
      const key = generateTestKey('counter_zero');
      
      // Set to -1
      await client.set(key, -1);
      await delay();
      
      // Increment to 0
      const result1 = await client.incr(key);
      expect(result1).toBe(0);
      await delay();
      
      // Increment to 1
      const result2 = await client.incr(key);
      expect(result2).toBe(1);

      await client.del(key);
    });

    it('should handle incrementing non-numeric values gracefully', async () => {
      const key = generateTestKey('counter_non_numeric');
      
      // Set non-numeric value
      await client.set(key, 'not-a-number');
      await delay();
      
      // Try to increment - should handle the error
      await expect(client.incr(key)).rejects.toThrow();

      await client.del(key);
    });
  });

  describe('CLEAR operation', () => {
    it('should clear all data from the store', async () => {
      // Set up multiple keys with different data types
      const stringKey = generateTestKey('clear_string');
      const listKey = generateTestKey('clear_list');
      const hashKey = generateTestKey('clear_hash');
      const counterKey = generateTestKey('clear_counter');
      
      // Populate with different types of data
      await client.set(stringKey, 'test-value');
      await delay();
      
      await client.rpush(listKey, 'item1', 'item2', 'item3');
      await delay();
      
      await client.hset(hashKey, 'field1', 'value1');
      await client.hset(hashKey, 'field2', 'value2');
      await delay();
      
      await client.set(counterKey, 42);
      await delay();
      
      // Verify data exists
      expect(await client.get(stringKey)).toBe('test-value');
      expect(await client.get(listKey)).toEqual(['item1', 'item2', 'item3']);
      expect(await client.hgetall(hashKey)).toEqual({ field1: 'value1', field2: 'value2' });
      expect(await client.get(counterKey)).toBe(42);
      
      // Clear all data
      await client.clear();
      await delay();
      
      // Verify all data is gone
      expect(await client.get(stringKey)).toBeNull();
      expect(await client.get(listKey)).toBeNull();
      expect(await client.get(hashKey)).toBeNull();
      expect(await client.get(counterKey)).toBeNull();
    });

    it('should handle clearing empty store gracefully', async () => {
      // Clear when already empty (should not throw)
      await expect(client.clear()).resolves.toBeUndefined();
    });
  });

  describe('Mixed operations workflow', () => {
    it('should handle complex workflow with counters and other operations', async () => {
      const counterKey = generateTestKey('workflow_counter');
      const listKey = generateTestKey('workflow_list');
      const hashKey = generateTestKey('workflow_hash');
      
      // Initialize counter
      await client.incr(counterKey);
      expect(await client.get(counterKey)).toBe(1);
      await delay();
      
      // Use counter value in other operations
      const currentCount = await client.get(counterKey) as number;
      
      // Add to list
      await client.rpush(listKey, `item-${currentCount}`);
      await delay();
      
      // Add to hash
      await client.hset(hashKey, 'count', currentCount);
      await client.hset(hashKey, 'timestamp', Date.now());
      await delay();
      
      // Increment counter again
      await client.incr(counterKey);
      const newCount = await client.get(counterKey);
      expect(newCount).toBe(2);
      
      // Verify other data structures
      const list = await client.get(listKey);
      expect(list).toEqual(['item-1']);
      
      const hash = await client.hgetall(hashKey);
      expect(hash?.count).toBe(1);
      expect(typeof hash?.timestamp).toBe('number');
      
      // Clean up
      await client.del(counterKey);
      await client.del(listKey);
      await client.del(hashKey);
    });
  });
});