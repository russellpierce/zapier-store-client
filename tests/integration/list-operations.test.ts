/**
 * Integration tests for list operations (LPUSH/RPUSH/LPOP/RPOP/LRANGE)
 * Tests against real Zapier Store API and ALT_BASE_URL (if available)
 */

import { runAgainstAllEndpoints, generateTestKey, delay, TestEndpoint } from '../setup/multi-endpoint-test-env';

describe('List Operations Integration Tests', () => {
  describe('LPUSH and RPUSH operations', () => {
    it('should push values to the left of a list', async () => {
      await runAgainstAllEndpoints(async (endpoint: TestEndpoint) => {
        const key = generateTestKey('lpush');

        // Clean up any existing data
        await endpoint.client.del(key);
        await delay();

        const values = ['first', 'second', 'third'];

        // Push values to the left
        await endpoint.client.lpush(key, ...values);
        await delay();

        // Get the list using get (since we don't have lrange yet)
        const list = await endpoint.client.get(key);
        expect(Array.isArray(list)).toBe(true);
        expect(list).toEqual(['third', 'second', 'first']); // LIFO order

        await endpoint.client.del(key);
      }, 'push values to the left of a list');
    });

    it('should push values to the right of a list', async () => {
      await runAgainstAllEndpoints(async (endpoint: TestEndpoint) => {
        const key = generateTestKey('rpush');

        // Clean up any existing data
        await endpoint.client.del(key);
        await delay();

        const values = ['first', 'second', 'third'];

        // Push values to the right
        await endpoint.client.rpush(key, ...values);
        await delay();

        // Get the list using get
        const list = await endpoint.client.get(key);
        expect(Array.isArray(list)).toBe(true);
        expect(list).toEqual(['first', 'second', 'third']); // FIFO order

        await endpoint.client.del(key);
      }, 'push values to the right of a list');
    });

    it('should handle mixed data types in lists', async () => {
      await runAgainstAllEndpoints(async (endpoint: TestEndpoint) => {
        const key = generateTestKey('mixed');

        // Clean up any existing data
        await endpoint.client.del(key);
        await delay();

        const values = [1, 'string', true, { obj: 'value' }, [1, 2, 3]];

        await endpoint.client.rpush(key, ...values);
        await delay();

        const list = await endpoint.client.get(key);
        expect(Array.isArray(list)).toBe(true);
        expect(list).toEqual(values);

        await endpoint.client.del(key);
      }, 'handle mixed data types in lists');
    });
  });

  describe('LPOP and RPOP operations', () => {
    it('should pop values from the left of a list', async () => {
      await runAgainstAllEndpoints(async (endpoint: TestEndpoint) => {
        const key = generateTestKey('lpop');

        // Clean up any existing data
        await endpoint.client.del(key);
        await delay();

        const values = ['first', 'second', 'third'];

        // Set up the list first
        await endpoint.client.rpush(key, ...values);
        await delay();

        // Pop from left (first element)
        const first = await endpoint.client.lpop(key);
        expect(first).toBe('first');

        // Check remaining list
        const remaining = await endpoint.client.get(key);
        expect(Array.isArray(remaining)).toBe(true);
        expect(remaining).toEqual(['second', 'third']);

        await endpoint.client.del(key);
      }, 'pop values from the left of a list');
    });

    it('should pop values from the right of a list', async () => {
      await runAgainstAllEndpoints(async (endpoint: TestEndpoint) => {
        const key = generateTestKey('rpop');

        // Clean up any existing data
        await endpoint.client.del(key);
        await delay();

        const values = ['first', 'second', 'third'];

        // Set up the list first
        await endpoint.client.rpush(key, ...values);
        await delay();

        // Pop from right (last element)
        const last = await endpoint.client.rpop(key);
        expect(last).toBe('third');

        // Check remaining list
        const remaining = await endpoint.client.get(key);
        expect(Array.isArray(remaining)).toBe(true);
        expect(remaining).toEqual(['first', 'second']);

        await endpoint.client.del(key);
      }, 'pop values from the right of a list');
    });

    it('should return null when popping from empty list', async () => {
      await runAgainstAllEndpoints(async (endpoint: TestEndpoint) => {
        const key = generateTestKey('empty');

        // Clean up any existing data
        await endpoint.client.del(key);
        await delay();

        const result = await endpoint.client.lpop(key);
        expect(result).toBeNull();

        const result2 = await endpoint.client.rpop(key);
        expect(result2).toBeNull();
      }, 'return null when popping from empty list');
    });
  });

  describe('LRANGE operation', () => {
    it('should get a range of elements from a list', async () => {
      await runAgainstAllEndpoints(async (endpoint: TestEndpoint) => {
        const key = generateTestKey('lrange');

        // Clean up any existing data
        await endpoint.client.del(key);
        await delay();

        const values = ['a', 'b', 'c', 'd', 'e'];

        // Set up the list first
        await endpoint.client.rpush(key, ...values);
        await delay();

        // Get full range
        const full = await endpoint.client.lrange(key, 0, -1);
        expect(full).toEqual(values);

        // Get partial range
        const partial = await endpoint.client.lrange(key, 1, 3);
        expect(partial).toEqual(['b', 'c', 'd']);

        // Get single element
        const single = await endpoint.client.lrange(key, 2, 2);
        expect(single).toEqual(['c']);

        await endpoint.client.del(key);
      }, 'get a range of elements from a list');
    });

    it('should handle out-of-bounds ranges gracefully', async () => {
      await runAgainstAllEndpoints(async (endpoint: TestEndpoint) => {
        const key = generateTestKey('bounds');

        // Clean up any existing data
        await endpoint.client.del(key);
        await delay();

        const values = ['a', 'b', 'c'];

        // Set up the list first
        await endpoint.client.rpush(key, ...values);
        await delay();

        // Start index beyond list length
        const beyond = await endpoint.client.lrange(key, 10, 15);
        expect(beyond).toEqual([]);

        // End index beyond list length
        const beyondEnd = await endpoint.client.lrange(key, 0, 10);
        expect(beyondEnd).toEqual(values);

        await endpoint.client.del(key);
      }, 'handle out-of-bounds ranges gracefully');
    });

    it('should handle negative indices correctly', async () => {
      await runAgainstAllEndpoints(async (endpoint: TestEndpoint) => {
        const key = generateTestKey('negative');

        // Clean up any existing data
        await endpoint.client.del(key);
        await delay();

        const values = ['a', 'b', 'c', 'd', 'e'];

        // Set up the list first
        await endpoint.client.rpush(key, ...values);
        await delay();

        // Test negative indices
        const lastThree = await endpoint.client.lrange(key, -3, -1);
        expect(lastThree).toEqual(['c', 'd', 'e']);

        const firstThree = await endpoint.client.lrange(key, 0, 2);
        expect(firstThree).toEqual(['a', 'b', 'c']);

        const mixedIndices = await endpoint.client.lrange(key, 1, -2);
        expect(mixedIndices).toEqual(['b', 'c', 'd']);

        await endpoint.client.del(key);
      }, 'handle negative indices correctly');
    });
  });
});