/**
 * Integration tests for hash operations (HSET/HGET/HGETALL/HDEL)
 * Tests against real Zapier Store API
 */

import { createTestClient, generateTestKey, delay } from '../setup/test-env';

describe('Hash Operations Integration Tests', () => {
  const client = createTestClient();

  describe('HSET and HGET operations', () => {
    it('should set and get hash fields correctly', async () => {
      const key = generateTestKey('hash');
      
      // Set individual fields
      await client.hset(key, 'name', 'John Doe');
      await delay();
      
      await client.hset(key, 'age', 30);
      await delay();
      
      await client.hset(key, 'active', true);
      await delay();
      
      // Get individual fields
      const name = await client.hget(key, 'name');
      expect(name).toBe('John Doe');
      
      const age = await client.hget(key, 'age');
      expect(age).toBe(30);
      
      const active = await client.hget(key, 'active');
      expect(active).toBe(true);

      await client.del(key);
    });

    it('should return null for non-existent hash fields', async () => {
      const key = generateTestKey('hash_missing');
      
      // Set one field
      await client.hset(key, 'exists', 'value');
      await delay();
      
      // Get existing field
      const exists = await client.hget(key, 'exists');
      expect(exists).toBe('value');
      
      // Get non-existent field
      const missing = await client.hget(key, 'missing');
      expect(missing).toBeNull();

      await client.del(key);
    });

    it('should return null for hash operations on non-existent key', async () => {
      const key = generateTestKey('nonexistent_hash');
      
      const value = await client.hget(key, 'field');
      expect(value).toBeNull();
      
      const all = await client.hgetall(key);
      expect(all).toBeNull();
    });
  });

  describe('HGETALL operation', () => {
    it('should retrieve all hash fields and values', async () => {
      const key = generateTestKey('hash_all');
      
      // Set multiple fields
      await client.hset(key, 'field1', 'value1');
      await delay();
      
      await client.hset(key, 'field2', 42);
      await delay();
      
      await client.hset(key, 'field3', { nested: 'object' });
      await delay();
      
      // Get all fields
      const all = await client.hgetall(key);
      expect(all).toEqual({
        field1: 'value1',
        field2: 42,
        field3: { nested: 'object' }
      });

      await client.del(key);
    });

    it('should return empty object for empty hash', async () => {
      const key = generateTestKey('empty_hash');
      
      // Create empty hash by setting then deleting a field
      await client.hset(key, 'temp', 'value');
      await delay();
      
      await client.hdel(key, 'temp');
      await delay();
      
      const all = await client.hgetall(key);
      expect(all).toEqual({});

      await client.del(key);
    });
  });

  describe('HDEL operation', () => {
    it('should delete hash fields correctly', async () => {
      const key = generateTestKey('hash_del');
      
      // Set multiple fields
      await client.hset(key, 'keep1', 'value1');
      await delay();
      
      await client.hset(key, 'delete1', 'value2');
      await delay();
      
      await client.hset(key, 'keep2', 'value3');
      await delay();
      
      await client.hset(key, 'delete2', 'value4');
      await delay();
      
      // Verify all fields exist
      let all = await client.hgetall(key);
      expect(all).toEqual({
        keep1: 'value1',
        delete1: 'value2',
        keep2: 'value3',
        delete2: 'value4'
      });
      
      // Delete specific fields
      await client.hdel(key, 'delete1');
      await delay();
      
      await client.hdel(key, 'delete2');
      await delay();
      
      // Verify remaining fields
      all = await client.hgetall(key);
      expect(all).toEqual({
        keep1: 'value1',
        keep2: 'value3'
      });
      
      // Verify individual gets
      const keep1 = await client.hget(key, 'keep1');
      expect(keep1).toBe('value1');
      
      const deleted = await client.hget(key, 'delete1');
      expect(deleted).toBeNull();

      await client.del(key);
    });

    it('should handle deleting non-existent hash fields gracefully', async () => {
      const key = generateTestKey('hash_del_missing');
      
      // Set one field
      await client.hset(key, 'exists', 'value');
      await delay();
      
      // Delete non-existent field (should not throw)
      await expect(client.hdel(key, 'missing')).resolves.toBeUndefined();
      
      // Verify existing field is still there
      const value = await client.hget(key, 'exists');
      expect(value).toBe('value');

      await client.del(key);
    });
  });

  describe('Hash operations progression workflow', () => {
    it('should handle the complete hash lifecycle correctly - HSET → HSET → HGETALL → HGET → HDEL → HGETALL', async () => {
      const key = generateTestKey('hash_progression');
      
      // Step 1: HSET first field
      await client.hset(key, 'user', 'alice');
      await delay();
      
      // Step 2: HSET second field  
      await client.hset(key, 'score', 100);
      await delay();
      
      // Step 3: HGETALL - should have both fields
      let all = await client.hgetall(key);
      expect(all).toEqual({
        user: 'alice',
        score: 100
      });
      
      // Step 4: HGET individual field
      const user = await client.hget(key, 'user');
      expect(user).toBe('alice');
      
      const score = await client.hget(key, 'score');
      expect(score).toBe(100);
      
      // Step 5: HDEL one field
      await client.hdel(key, 'score');
      await delay();
      
      // Step 6: HGETALL - should only have user field
      all = await client.hgetall(key);
      expect(all).toEqual({
        user: 'alice'
      });
      
      // Verify the deleted field returns null
      const deletedScore = await client.hget(key, 'score');
      expect(deletedScore).toBeNull();
      
      // Verify remaining field still works
      const remainingUser = await client.hget(key, 'user');
      expect(remainingUser).toBe('alice');

      await client.del(key);
    });

    it('should handle overwriting hash field values', async () => {
      const key = generateTestKey('hash_overwrite');
      
      // Set initial value
      await client.hset(key, 'counter', 1);
      await delay();
      
      let value = await client.hget(key, 'counter');
      expect(value).toBe(1);
      
      // Overwrite with new value
      await client.hset(key, 'counter', 42);
      await delay();
      
      value = await client.hget(key, 'counter');
      expect(value).toBe(42);
      
      // Verify hgetall shows updated value
      const all = await client.hgetall(key);
      expect(all).toEqual({ counter: 42 });

      await client.del(key);
    });
  });

  describe('Hash operations with complex data types', () => {
    it('should handle nested objects and arrays in hash fields', async () => {
      const key = generateTestKey('hash_complex');
      
      const complexValue = {
        nested: {
          array: [1, 2, { deep: 'value' }],
          boolean: true
        },
        list: ['a', 'b', 'c']
      };
      
      await client.hset(key, 'complex', complexValue);
      await delay();
      
      const retrieved = await client.hget(key, 'complex');
      expect(retrieved).toEqual(complexValue);
      
      const all = await client.hgetall(key);
      expect(all).toEqual({ complex: complexValue });

      await client.del(key);
    });
  });
});