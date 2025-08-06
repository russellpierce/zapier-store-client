/**
 * Integration tests for string operations (SET/GET)
 * Tests against real Zapier Store API
 */

import { createTestClient, generateTestKey, delay } from '../setup/test-env';

describe('String Operations Integration Tests', () => {
  const client = createTestClient();

  describe('SET and GET operations', () => {
    it('should set and get a string value', async () => {
      const key = generateTestKey('string');
      const value = 'test-string-value';

      // Set the value
      await client.set(key, value);
      await delay();

      // Get the value back
      const retrieved = await client.get(key);
      expect(retrieved).toBe(value);

      // Clean up
      await client.del(key);
    });

    it('should set and get a number value', async () => {
      const key = generateTestKey('number');
      const value = 42;

      await client.set(key, value);
      await delay();

      const retrieved = await client.get(key);
      expect(retrieved).toBe(value);

      await client.del(key);
    });

    it('should set and get a boolean value', async () => {
      const key = generateTestKey('boolean');
      const value = true;

      await client.set(key, value);
      await delay();

      const retrieved = await client.get(key);
      expect(retrieved).toBe(value);

      await client.del(key);
    });

    it('should set and get an object value', async () => {
      const key = generateTestKey('object');
      const value = { name: 'test', count: 123, active: true };

      await client.set(key, value);
      await delay();

      const retrieved = await client.get(key);
      expect(retrieved).toEqual(value);

      await client.del(key);
    });

    it('should set and get an array value', async () => {
      const key = generateTestKey('array');
      const value = [1, 'two', { three: 3 }, [4, 5]];

      await client.set(key, value);
      await delay();

      const retrieved = await client.get(key);
      expect(retrieved).toEqual(value);

      await client.del(key);
    });

    it('should return null for non-existent key', async () => {
      const key = generateTestKey('nonexistent');
      
      const retrieved = await client.get(key);
      expect(retrieved).toBeNull();
    });

    it('should overwrite existing value', async () => {
      const key = generateTestKey('overwrite');
      const value1 = 'first-value';
      const value2 = 'second-value';

      // Set first value
      await client.set(key, value1);
      await delay();
      
      let retrieved = await client.get(key);
      expect(retrieved).toBe(value1);

      // Overwrite with second value
      await client.set(key, value2);
      await delay();
      
      retrieved = await client.get(key);
      expect(retrieved).toBe(value2);

      await client.del(key);
    });
  });

  describe('DEL operation', () => {
    it('should delete a key and return null afterwards', async () => {
      const key = generateTestKey('delete');
      const value = 'to-be-deleted';

      // Set value
      await client.set(key, value);
      await delay();
      
      let retrieved = await client.get(key);
      expect(retrieved).toBe(value);

      // Delete the key
      await client.del(key);
      await delay();

      // Should return null now
      retrieved = await client.get(key);
      expect(retrieved).toBeNull();
    });

    it('should handle deleting non-existent key gracefully', async () => {
      const key = generateTestKey('nonexistent_del');
      
      // Should not throw error
      await expect(client.del(key)).resolves.toBeUndefined();
    });
  });
});