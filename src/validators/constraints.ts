/**
 * Zapier Store API constraint validators
 * Implements fail-fast validation with descriptive error messages
 */

import { JsonSerializable } from '../types';

/**
 * Validates secret format using UUID validation (specification compliance)
 * Ensures secret is a valid UUID format with proper structure
 *
 * @param secret - The secret to validate (must be valid UUID)
 * @throws Error if secret is invalid
 */
export function validateSecret(secret: string): void {
  if (!secret) {
    console.error('ZapierStoreClient Error: Secret is required');
    throw new Error('Secret is required - provide a valid UUID');
  }

  const secretStr = String(secret);

  // UUID regex pattern: 8-4-4-4-12 format with valid characters
  // Simple validation: hex digits in correct positions with dashes
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuidRegex.test(secretStr)) {
    console.error(
      `ZapierStoreClient Error: Invalid UUID format - received: ${secretStr}`
    );
    throw new Error(
      'Secret must be a valid UUID (36 characters with hyphens). ' +
        'Example: 550e8400-e29b-41d4-a716-446655440000'
    );
  }
}

/**
 * Validates key format and length
 *
 * @param key - The key to validate
 * @throws Error if key is invalid
 */
export function validateKey(key: string): void {
  if (!key || typeof key !== 'string') {
    console.error('ZapierStoreClient Error: Key must be a non-empty string');
    throw new Error('Key must be a non-empty string');
  }

  if (key.length > 32) {
    console.error(
      `ZapierStoreClient Error: Key too long (${key.length} chars), max 32`
    );
    throw new Error('Key must be 32 characters or less');
  }
}

/**
 * Validates field name for hash operations
 *
 * @param field - The field to validate
 * @throws Error if field is invalid
 */
export function validateField(field: string): void {
  if (!field || typeof field !== 'string') {
    console.error('ZapierStoreClient Error: Field must be a non-empty string');
    throw new Error('Field must be a non-empty string');
  }
}

/**
 * Validates value size and JSON serializability
 *
 * @param value - The value to validate
 * @throws Error if value is invalid or too large
 */
export function validateValue(value: JsonSerializable): void {
  let serialized: string;

  try {
    serialized = JSON.stringify(value);
  } catch (error) {
    console.error(
      'ZapierStoreClient Error: Value not JSON serializable',
      error
    );
    throw new Error('Value must be JSON serializable');
  }

  if (serialized.length > 2500) {
    console.error(
      `ZapierStoreClient Error: Value too large (${serialized.length} bytes), max 2500`
    );
    throw new Error('Value must be under 2500 bytes when JSON serialized');
  }
}

/**
 * Validates increment amount
 *
 * @param amount - The amount to validate
 * @throws Error if amount is invalid
 */
export function validateIncrementAmount(amount: number): void {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) {
    console.error(
      'ZapierStoreClient Error: Increment amount must be a finite number'
    );
    throw new Error('Increment amount must be a finite number');
  }
}

/**
 * Type guard to check if value is a plain object (for hash operations)
 * Critical design fix: Add object validation for hash operations
 *
 * @param value - Value to check
 * @returns true if value is a plain object
 */
export function isPlainObject(
  value: any
): value is Record<string, JsonSerializable> {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.prototype.toString.call(value) === '[object Object]'
  );
}

/**
 * Validates that a value is a plain object (for hash operations)
 *
 * @param value - The value to validate
 * @param context - Context for error message
 * @throws Error if value is not a plain object
 */
export function validatePlainObject(value: any, context: string): void {
  if (!isPlainObject(value)) {
    console.error(
      `ZapierStoreClient Error: ${context} - expected plain object, got ${typeof value}`
    );
    throw new Error(`${context} expects a plain object, got ${typeof value}`);
  }
}
