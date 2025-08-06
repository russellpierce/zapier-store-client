/**
 * Parameter validation functions
 * Provides immediate validation for all operation parameters
 */

import { JsonSerializable } from '../types';
import {
  validateKey,
  validateField,
  validateValue,
  validateIncrementAmount,
} from './constraints';

/**
 * Validates parameters for SET operation
 *
 * @param key - Key to validate
 * @param value - Value to validate
 */
export function validateSetParams(key: string, value: JsonSerializable): void {
  validateKey(key);
  validateValue(value);
}

/**
 * Validates parameters for GET operation
 *
 * @param key - Key to validate
 */
export function validateGetParams(key: string): void {
  validateKey(key);
}

/**
 * Validates parameters for list push operations (LPUSH/RPUSH)
 *
 * @param key - Key to validate
 * @param values - Values to validate
 */
export function validateListPushParams(
  key: string,
  values: JsonSerializable[]
): void {
  validateKey(key);

  if (!Array.isArray(values) || values.length === 0) {
    console.error(
      'ZapierStoreClient Error: List push requires at least one value'
    );
    throw new Error('List push requires at least one value');
  }

  // Validate each value
  values.forEach((value, index) => {
    try {
      validateValue(value);
    } catch (error) {
      console.error(`ZapierStoreClient Error: Invalid value at index ${index}`);
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Invalid value at index ${index}: ${message}`);
    }
  });
}

/**
 * Validates parameters for list pop operations (LPOP/RPOP)
 *
 * @param key - Key to validate
 */
export function validateListPopParams(key: string): void {
  validateKey(key);
}

/**
 * Validates parameters for hash set operation (HSET)
 *
 * @param key - Key to validate
 * @param field - Field to validate
 * @param value - Value to validate
 */
export function validateHashSetParams(
  key: string,
  field: string,
  value: JsonSerializable
): void {
  validateKey(key);
  validateField(field);
  validateValue(value);
}

/**
 * Validates parameters for hash get operation (HGET)
 *
 * @param key - Key to validate
 * @param field - Field to validate
 */
export function validateHashGetParams(key: string, field: string): void {
  validateKey(key);
  validateField(field);
}

/**
 * Validates parameters for hash get all operation (HGETALL)
 *
 * @param key - Key to validate
 */
export function validateHashGetAllParams(key: string): void {
  validateKey(key);
}

/**
 * Validates parameters for hash delete operation (HDEL)
 *
 * @param key - Key to validate
 * @param field - Field to validate
 */
export function validateHashDeleteParams(key: string, field: string): void {
  validateKey(key);
  validateField(field);
}

/**
 * Validates parameters for increment operation (INCR)
 *
 * @param key - Key to validate
 * @param amount - Amount to validate (optional, defaults to 1)
 */
export function validateIncrementParams(key: string, amount: number = 1): void {
  validateKey(key);
  validateIncrementAmount(amount);
}

/**
 * Validates parameters for delete operation (DEL)
 *
 * @param key - Key to validate
 */
export function validateDeleteParams(key: string): void {
  validateKey(key);
}
