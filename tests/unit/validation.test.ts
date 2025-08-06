/**
 * Unit tests for validation functions
 * Tests constraint validation and input validation
 */

import {
  validateSecret,
  validateKey,
  validateValue,
  validateSetParams,
  validateListPushParams,
  isPlainObject
} from '../../src/validators';

describe('Constraint Validation', () => {
  describe('validateSecret', () => {
    it('should throw for empty secret', () => {
      expect(() => validateSecret('')).toThrow('Secret is required - provide a valid UUID');
    });

    it('should throw for null/undefined secret', () => {
      expect(() => validateSecret(null as any)).toThrow('Secret is required - provide a valid UUID');
      expect(() => validateSecret(undefined as any)).toThrow('Secret is required - provide a valid UUID');
    });

    it('should throw for non-UUID format secrets', () => {
      expect(() => validateSecret('invalid-secret')).toThrow('Secret must be a valid UUID (36 characters with hyphens)');
      expect(() => validateSecret('12345678-1234-1234-1234-12345678901')).toThrow('Secret must be a valid UUID (36 characters with hyphens)');
      // These are now valid with simplified validation
      expect(() => validateSecret('12345678-1234-1234-1234-123456789012')).not.toThrow();
    });

    it('should accept all UUID formats with correct structure', () => {
      // All of these should now be accepted with simplified validation
      expect(() => validateSecret('12345678-1234-0234-1234-123456789012')).not.toThrow();
      expect(() => validateSecret('12345678-1234-1234-0234-123456789012')).not.toThrow();
      expect(() => validateSecret('12345678-1234-1234-1234-123456789012')).not.toThrow();
      expect(() => validateSecret('12345678-1234-1234-f234-123456789012')).not.toThrow();
    });

    it('should pass for valid UUID v1', () => {
      expect(() => validateSecret('550e8400-e29b-11d4-a716-446655440000')).not.toThrow();
    });

    it('should pass for valid UUID v4', () => {
      expect(() => validateSecret('550e8400-e29b-41d4-a716-446655440000')).not.toThrow();
      expect(() => validateSecret('6ba7b810-9dad-41d4-80b4-00c04fd430c8')).not.toThrow();
      expect(() => validateSecret('6ba7b811-9dad-41d4-90b4-00c04fd430c8')).not.toThrow();
    });

    it('should pass for valid UUID v5', () => {
      expect(() => validateSecret('550e8400-e29b-51d4-a716-446655440000')).not.toThrow();
    });

    it('should pass for Variant 0 UUIDs (NCS backward compatibility)', () => {
      // This UUID was reported as failing in production
      expect(() => validateSecret('cf80cd8a-ed48-2d5d-1527-d7dc72fceff8')).not.toThrow();
      // Additional Variant 0 UUIDs for testing
      expect(() => validateSecret('00000000-0000-0000-0000-000000000000')).not.toThrow();
      expect(() => validateSecret('12345678-1234-1234-1234-123456789012')).not.toThrow();
    });

    it('should be case insensitive', () => {
      expect(() => validateSecret('550E8400-E29B-41D4-A716-446655440000')).not.toThrow();
      expect(() => validateSecret('550e8400-E29B-41d4-A716-446655440000')).not.toThrow();
    });

    it('should handle string conversion', () => {
      const uuidObject = {
        toString: () => '550e8400-e29b-41d4-a716-446655440000'
      };
      expect(() => validateSecret(uuidObject as any)).not.toThrow();
    });
  });

  describe('validateKey', () => {
    it('should throw for empty key', () => {
      expect(() => validateKey('')).toThrow('Key must be a non-empty string');
    });

    it('should throw for non-string key', () => {
      expect(() => validateKey(123 as any)).toThrow('Key must be a non-empty string');
    });

    it('should throw for long key', () => {
      const longKey = 'a'.repeat(33);
      expect(() => validateKey(longKey)).toThrow('Key must be 32 characters or less');
    });

    it('should pass for valid key', () => {
      expect(() => validateKey('valid-key')).not.toThrow();
    });
  });

  describe('validateValue', () => {
    it('should pass for valid JSON values', () => {
      expect(() => validateValue('string')).not.toThrow();
      expect(() => validateValue(123)).not.toThrow();
      expect(() => validateValue(true)).not.toThrow();
      expect(() => validateValue(null)).not.toThrow();
      expect(() => validateValue([])).not.toThrow();
      expect(() => validateValue({})).not.toThrow();
    });

    it('should throw for large values', () => {
      const largeValue = 'a'.repeat(2501);
      expect(() => validateValue(largeValue)).toThrow('Value must be under 2500 bytes when JSON serialized');
    });
  });
});

describe('Input Validation', () => {
  describe('validateSetParams', () => {
    it('should validate both key and value', () => {
      expect(() => validateSetParams('', 'value')).toThrow('Key must be a non-empty string');

      const longKey = 'a'.repeat(33);
      expect(() => validateSetParams(longKey, 'value')).toThrow('Key must be 32 characters or less');

      const largeValue = 'a'.repeat(2501);
      expect(() => validateSetParams('key', largeValue)).toThrow('Value must be under 2500 bytes when JSON serialized');

      expect(() => validateSetParams('key', 'value')).not.toThrow();
    });
  });

  describe('validateListPushParams', () => {
    it('should require at least one value', () => {
      expect(() => validateListPushParams('key', [])).toThrow('List push requires at least one value');
    });

    it('should validate all values', () => {
      const largeValue = 'a'.repeat(2501);
      expect(() => validateListPushParams('key', ['valid', largeValue])).toThrow('Invalid value at index 1');
    });

    it('should pass for valid params', () => {
      expect(() => validateListPushParams('key', ['value1', 'value2'])).not.toThrow();
    });
  });
});

describe('Type Guards', () => {
  describe('isPlainObject', () => {
    it('should return true for plain objects', () => {
      expect(isPlainObject({})).toBe(true);
      expect(isPlainObject({ key: 'value' })).toBe(true);
    });

    it('should return false for non-plain objects', () => {
      expect(isPlainObject(null)).toBe(false);
      expect(isPlainObject([])).toBe(false);
      expect(isPlainObject('string')).toBe(false);
      expect(isPlainObject(123)).toBe(false);
      expect(isPlainObject(new Date())).toBe(false);
    });
  });
});