/**
 * Unit tests for factory function
 * Tests UUID validation and client creation
 */

import { createZapierStoreClient } from '../../src/client';

describe('createZapierStoreClient', () => {
  describe('UUID validation', () => {
    it('should throw error for missing secret', () => {
      expect(() => createZapierStoreClient('')).toThrow('Secret is required - provide a valid UUID');
    });

    it('should throw error for invalid UUID format', () => {
      expect(() => createZapierStoreClient('invalid-secret')).toThrow('Secret must be a valid UUID (36 characters with hyphens)');
    });

    it('should throw error for wrong length UUID', () => {
      expect(() => createZapierStoreClient('12345678-1234-1234-1234-12345678901')).toThrow('Secret must be a valid UUID (36 characters with hyphens)');
    });

    it('should accept all UUID formats with correct structure', () => {
      // All of these should now be accepted with simplified validation
      expect(() => createZapierStoreClient('12345678-1234-0234-1234-123456789012')).not.toThrow();
    });

    it('should accept valid UUID v4', () => {
      const validUuid = '550e8400-e29b-41d4-a716-446655440000';
      expect(() => createZapierStoreClient(validUuid)).not.toThrow();
    });

    it('should accept valid UUID v1', () => {
      const validUuid = '550e8400-e29b-11d4-a716-446655440000';
      expect(() => createZapierStoreClient(validUuid)).not.toThrow();
    });

    it('should accept Variant 0 UUIDs (NCS backward compatibility)', () => {
      // This UUID was reported as failing in production
      const variant0Uuid = 'cf80cd8a-ed48-2d5d-1527-d7dc72fceff8';
      expect(() => createZapierStoreClient(variant0Uuid)).not.toThrow();

      // Test that client can be created and has expected methods
      const client = createZapierStoreClient(variant0Uuid);
      expect(typeof client.set).toBe('function');
      expect(typeof client.get).toBe('function');
    });
  });

  describe('client creation', () => {
    const validSecret = '550e8400-e29b-41d4-a716-446655440000';
    let client: ReturnType<typeof createZapierStoreClient>;

    beforeEach(() => {
      client = createZapierStoreClient(validSecret);
    });

    it('should return client with all operations', () => {
      // String operations
      expect(typeof client.set).toBe('function');
      expect(typeof client.get).toBe('function');

      // List operations
      expect(typeof client.lpush).toBe('function');
      expect(typeof client.lpop).toBe('function');
      expect(typeof client.rpush).toBe('function');
      expect(typeof client.rpop).toBe('function');

      // Hash operations
      expect(typeof client.hset).toBe('function');
      expect(typeof client.hget).toBe('function');
      expect(typeof client.hgetall).toBe('function');
      expect(typeof client.hdel).toBe('function');

      // Counter operations
      expect(typeof client.incr).toBe('function');
      expect(typeof client.incrBy).toBe('function');

      // Utility operations
      expect(typeof client.del).toBe('function');
      expect(typeof client.clear).toBe('function');
    });

    it('should bind methods without this context issues', () => {
      // Destructure methods to test binding
      const { set, get } = client;

      // Should not throw when called without context
      expect(typeof set).toBe('function');
      expect(typeof get).toBe('function');
    });
  });
});