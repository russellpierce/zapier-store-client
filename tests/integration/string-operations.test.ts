/**
 * Integration tests for string operations (SET/GET)
 * Tests against real Zapier Store API and ALT_BASE_URL (if available)
 */

import { runAgainstAllEndpoints, generateTestKey, delay, TestEndpoint } from '../setup/multi-endpoint-test-env';

describe('String Operations Integration Tests', () => {
  describe('SET and GET operations', () => {
    it('should set and get a string value', async () => {
      await runAgainstAllEndpoints(async (endpoint: TestEndpoint) => {
        const key = generateTestKey('string');
        const value = 'test-string-value';

        // Set the value
        await endpoint.client.set(key, value);
        await delay();

        // Get the value back
        const retrieved = await endpoint.client.get(key);
        expect(retrieved).toBe(value);

        // Clean up
        await endpoint.client.del(key);
      }, 'set and get string value');
    });

    it('should set and get a number value', async () => {
      await runAgainstAllEndpoints(async (endpoint: TestEndpoint) => {
        const key = generateTestKey('number');
        const value = 42;

        await endpoint.client.set(key, value);
        await delay();

        const retrieved = await endpoint.client.get(key);
        expect(retrieved).toBe(value);

        await endpoint.client.del(key);
      }, 'set and get number value');
    });

    it('should set and get a boolean value', async () => {
      await runAgainstAllEndpoints(async (endpoint: TestEndpoint) => {
        const key = generateTestKey('boolean');
        const value = true;

        await endpoint.client.set(key, value);
        await delay();

        const retrieved = await endpoint.client.get(key);
        expect(retrieved).toBe(value);

        await endpoint.client.del(key);
      }, 'set and get boolean value');
    });

    it('should set and get an object value', async () => {
      await runAgainstAllEndpoints(async (endpoint: TestEndpoint) => {
        const key = generateTestKey('object');
        const value = { name: 'test', count: 123, active: true };

        await endpoint.client.set(key, value);
        await delay();

        const retrieved = await endpoint.client.get(key);
        expect(retrieved).toEqual(value);

        await endpoint.client.del(key);
      }, 'set and get object value');
    });

    it('should set and get an array value', async () => {
      await runAgainstAllEndpoints(async (endpoint: TestEndpoint) => {
        const key = generateTestKey('array');
        const value = [1, 'two', { three: 3 }, [4, 5]];

        await endpoint.client.set(key, value);
        await delay();

        const retrieved = await endpoint.client.get(key);
        expect(retrieved).toEqual(value);

        await endpoint.client.del(key);
      }, 'set and get array value');
    });

    it('should return null for non-existent key', async () => {
      await runAgainstAllEndpoints(async (endpoint: TestEndpoint) => {
        const key = generateTestKey('nonexistent');

        const retrieved = await endpoint.client.get(key);
        expect(retrieved).toBeNull();
      }, 'return null for non-existent key');
    });

    it('should overwrite existing value', async () => {
      await runAgainstAllEndpoints(async (endpoint: TestEndpoint) => {
        const key = generateTestKey('overwrite');
        const value1 = 'first-value';
        const value2 = 'second-value';

        // Set first value
        await endpoint.client.set(key, value1);
        await delay();

        let retrieved = await endpoint.client.get(key);
        expect(retrieved).toBe(value1);

        // Overwrite with second value
        await endpoint.client.set(key, value2);
        await delay();

        retrieved = await endpoint.client.get(key);
        expect(retrieved).toBe(value2);

        await endpoint.client.del(key);
      }, 'overwrite existing value');
    });
  });

  describe('DEL operation', () => {
    it('should delete a key and return null afterwards', async () => {
      await runAgainstAllEndpoints(async (endpoint: TestEndpoint) => {
        const key = generateTestKey('delete');
        const value = 'to-be-deleted';

        // Set value
        await endpoint.client.set(key, value);
        await delay();

        let retrieved = await endpoint.client.get(key);
        expect(retrieved).toBe(value);

        // Delete the key
        await endpoint.client.del(key);
        await delay();

        // Should return null now
        retrieved = await endpoint.client.get(key);
        expect(retrieved).toBeNull();
      }, 'delete key and return null afterwards');
    });

    it('should handle deleting non-existent key gracefully', async () => {
      await runAgainstAllEndpoints(async (endpoint: TestEndpoint) => {
        const key = generateTestKey('nonexistent_del');

        // Should not throw error
        await expect(endpoint.client.del(key)).resolves.toBeUndefined();
      }, 'handle deleting non-existent key gracefully');
    });
  });
});