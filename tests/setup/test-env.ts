/**
 * Test environment setup for real Zapier Store API testing
 */

import { createZapierStoreClient } from '../../src';

// Load test environment variables
require('dotenv').config();

const TEST_SECRET = process.env.ZAPIER_STORE_TEST_SECRET;

if (!TEST_SECRET) {
  throw new Error(
    'ZAPIER_STORE_TEST_SECRET environment variable is required for testing. ' +
    'Please copy .env.example to .env and set your test UUID.'
  );
}

/**
 * Create a test client instance for integration tests
 */
export function createTestClient() {
  return createZapierStoreClient(TEST_SECRET!);
}

/**
 * Generate unique test keys to avoid conflicts between test runs
 * Ensures keys stay under 32 character limit
 */
export function generateTestKey(prefix: string = 'test'): string {
  const timestamp = Date.now().toString().slice(-6); // Last 6 digits
  const random = Math.random().toString(36).substring(2, 5); // 3 random chars
  
  // Calculate available space for prefix (32 - timestamp - random - 2 underscores)
  const maxPrefixLength = 32 - 6 - 3 - 2; // 21 characters max for prefix
  const truncatedPrefix = prefix.length > maxPrefixLength ? 
    prefix.substring(0, maxPrefixLength) : prefix;
  
  const key = `${truncatedPrefix}_${timestamp}_${random}`;
  
  // Double check we're under limit
  if (key.length > 32) {
    // Emergency fallback - use minimal prefix
    return `t_${timestamp}_${random}`;
  }
  
  return key;
}

/**
 * Clean up test data by clearing all records
 * Use with caution - this clears ALL data for the test secret
 */
export async function cleanupTestData() {
  const client = createTestClient();
  await client.clear();
}

/**
 * Wait for a short delay to handle API rate limiting
 */
export function delay(ms: number = 100): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}