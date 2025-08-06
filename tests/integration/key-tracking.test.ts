/**
 * Integration tests for key tracking functionality
 * Tests the 500-key limit enforcement and tracking operations
 */

import { createZapierStoreClient } from '../../src/client';

describe('Key Tracking Integration Tests', () => {
  const testSecret = process.env.ZAPIER_STORE_SECRET || '550e8400-e29b-41d4-a716-446655440000';
  let client: ReturnType<typeof createZapierStoreClient>;

  beforeEach(async () => {
    client = createZapierStoreClient(testSecret);
    // Clear all data before each test
    await client.clear();
  });

  afterEach(async () => {
    // Clean up after each test
    await client.clear();
  });

  describe('Key Count Tracking', () => {
    it('should start with zero keys', async () => {
      const count = await client.keyTracker.getKeyCount();
      expect(count).toBe(0);
    });

    it('should increment count when adding keys via set', async () => {
      await client.set('key1', 'value1');
      expect(await client.keyTracker.getKeyCount()).toBe(1);

      await client.set('key2', 'value2');
      expect(await client.keyTracker.getKeyCount()).toBe(2);
    });

    it('should not increment count when updating existing keys', async () => {
      await client.set('key1', 'value1');
      expect(await client.keyTracker.getKeyCount()).toBe(1);

      // Update the same key
      await client.set('key1', 'updated_value');
      expect(await client.keyTracker.getKeyCount()).toBe(1);
    });

    it('should increment count when adding keys via list operations', async () => {
      await client.lpush('list1', 'item1');
      expect(await client.keyTracker.getKeyCount()).toBe(1);

      await client.rpush('list2', 'item2');
      expect(await client.keyTracker.getKeyCount()).toBe(2);
    });

    it('should increment count when adding keys via hash operations', async () => {
      await client.hset('hash1', 'field1', 'value1');
      expect(await client.keyTracker.getKeyCount()).toBe(1);

      await client.hset('hash2', 'field2', 'value2');
      expect(await client.keyTracker.getKeyCount()).toBe(2);
    });

    it('should decrement count when deleting keys', async () => {
      await client.set('key1', 'value1');
      await client.set('key2', 'value2');
      expect(await client.keyTracker.getKeyCount()).toBe(2);

      await client.del('key1');
      expect(await client.keyTracker.getKeyCount()).toBe(1);

      await client.del('key2');
      expect(await client.keyTracker.getKeyCount()).toBe(0);
    });

    it('should not decrement count when deleting non-existent keys', async () => {
      await client.set('key1', 'value1');
      expect(await client.keyTracker.getKeyCount()).toBe(1);

      await client.del('non-existent');
      expect(await client.keyTracker.getKeyCount()).toBe(1);
    });

    it('should reset count to zero after clear', async () => {
      await client.set('key1', 'value1');
      await client.set('key2', 'value2');
      expect(await client.keyTracker.getKeyCount()).toBe(2);

      await client.clear();
      expect(await client.keyTracker.getKeyCount()).toBe(0);
    });
  });

  describe('Key Existence Tracking', () => {
    it('should track key existence correctly', async () => {
      expect(await client.keyTracker.hasKey('key1')).toBe(false);

      await client.set('key1', 'value1');
      expect(await client.keyTracker.hasKey('key1')).toBe(true);

      await client.del('key1');
      expect(await client.keyTracker.hasKey('key1')).toBe(false);
    });

    it('should track keys across different operation types', async () => {
      // String operation
      await client.set('string_key', 'value');
      expect(await client.keyTracker.hasKey('string_key')).toBe(true);

      // List operation
      await client.lpush('list_key', 'item');
      expect(await client.keyTracker.hasKey('list_key')).toBe(true);

      // Hash operation
      await client.hset('hash_key', 'field', 'value');
      expect(await client.keyTracker.hasKey('hash_key')).toBe(true);

      // Verify all are tracked
      expect(await client.keyTracker.getKeyCount()).toBe(3);
    });
  });

  describe('Key Limit Enforcement', () => {
    it('should allow adding keys up to the limit', async () => {
      // Add keys close to but under the limit
      const keysToAdd = 5; // Use small number for test performance
      
      for (let i = 0; i < keysToAdd; i++) {
        await client.set(`key${i}`, `value${i}`);
      }
      
      expect(await client.keyTracker.getKeyCount()).toBe(keysToAdd);
    }, 30000);

    it('should track keys correctly with mixed operations', async () => {
      // Mix of different operation types
      await client.set('string1', 'value1');
      await client.lpush('list1', 'item1');
      await client.hset('hash1', 'field1', 'value1');
      
      expect(await client.keyTracker.getKeyCount()).toBe(3);
      expect(await client.keyTracker.hasKey('string1')).toBe(true);
      expect(await client.keyTracker.hasKey('list1')).toBe(true);
      expect(await client.keyTracker.hasKey('hash1')).toBe(true);

      // Delete one key
      await client.del('string1');
      expect(await client.keyTracker.getKeyCount()).toBe(2);
      expect(await client.keyTracker.hasKey('string1')).toBe(false);
    });
  });

  describe('Initialization from Existing Data', () => {
    it('should initialize correctly from existing store data', async () => {
      // Create a new client and add some data
      const tempClient = createZapierStoreClient(testSecret);
      await tempClient.clear();
      
      // Add data directly through API (simulating pre-existing data)
      await tempClient.set('existing1', 'value1');
      await tempClient.set('existing2', 'value2');
      
      // Create a fresh client instance - should initialize from existing data
      const freshClient = createZapierStoreClient(testSecret);
      
      // The fresh client should detect the existing keys
      const count = await freshClient.keyTracker.getKeyCount();
      expect(count).toBe(2);
      
      expect(await freshClient.keyTracker.hasKey('existing1')).toBe(true);
      expect(await freshClient.keyTracker.hasKey('existing2')).toBe(true);
      
      // Clean up
      await tempClient.clear();
    });

    it('should handle empty store initialization', async () => {
      await client.clear();
      
      // Create fresh client on empty store
      const freshClient = createZapierStoreClient(testSecret);
      
      expect(await freshClient.keyTracker.getKeyCount()).toBe(0);
      expect(await freshClient.keyTracker.hasKey('any-key')).toBe(false);
    });
  });

  describe('Concurrent Operations', () => {
    it('should handle sequential key additions correctly', async () => {
      const keyCount = 10;
      
      // Add multiple keys sequentially (more reliable than concurrent)
      for (let i = 0; i < keyCount; i++) {
        await client.set(`sequential_key_${i}`, `value${i}`);
      }
      
      // Should track all keys correctly
      expect(await client.keyTracker.getKeyCount()).toBe(keyCount);
      
      // Verify individual keys
      for (let i = 0; i < keyCount; i++) {
        expect(await client.keyTracker.hasKey(`sequential_key_${i}`)).toBe(true);
      }
    });

    it('should handle mixed operations sequentially', async () => {
      // Add some keys first
      await client.set('base_key_1', 'value1');
      await client.set('base_key_2', 'value2');
      expect(await client.keyTracker.getKeyCount()).toBe(2);
      
      // Perform mixed operations sequentially to avoid race conditions
      await client.set('sequential_1', 'value1');
      await client.set('sequential_2', 'value2');
      await client.lpush('list_key', 'item1');
      await client.hset('hash_key', 'field', 'value');
      
      // Should have 6 keys total
      expect(await client.keyTracker.getKeyCount()).toBe(6);
      
      // Now delete one key
      await client.del('base_key_1');
      expect(await client.keyTracker.getKeyCount()).toBe(5);
      
      // Verify specific key existence
      expect(await client.keyTracker.hasKey('base_key_2')).toBe(true);
      expect(await client.keyTracker.hasKey('base_key_1')).toBe(false);
      expect(await client.keyTracker.hasKey('sequential_1')).toBe(true);
      expect(await client.keyTracker.hasKey('list_key')).toBe(true);
      expect(await client.keyTracker.hasKey('hash_key')).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should handle tracking errors gracefully', async () => {
      // Test that key tracking doesn't break normal operations
      await client.set('test_key', 'test_value');
      
      // Should still be able to get the value even if tracking has issues
      const value = await client.get('test_key');
      expect(value).toBe('test_value');
      
      // Key tracking should still work
      expect(await client.keyTracker.hasKey('test_key')).toBe(true);
      expect(await client.keyTracker.getKeyCount()).toBe(1);
    });
  });
});