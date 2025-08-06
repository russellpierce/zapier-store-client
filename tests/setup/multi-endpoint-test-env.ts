/**
 * Multi-endpoint test environment setup for integration tests
 * Runs tests against both default Zapier Store API and ALT_BASE_URL (if available)
 */

import { createZapierStoreClient, ZapierStoreClient } from '../../src';

// Load test environment variables
require('dotenv').config();

const TEST_SECRET = process.env.ZAPIER_STORE_TEST_SECRET;
// const ALT_BASE_URL = process.env.ALT_BASE_URL; // Temporarily disabled until Lambda proxy is restored

if (!TEST_SECRET) {
    throw new Error(
        'ZAPIER_STORE_TEST_SECRET environment variable is required for testing. ' +
        'Please copy .env.example to .env and set your test UUID.'
    );
}

export interface TestEndpoint {
    name: string;
    client: ZapierStoreClient;
    baseUrl?: string;
}

/**
 * Get all available test endpoints
 */
export function getTestEndpoints(): TestEndpoint[] {
    const endpoints: TestEndpoint[] = [
        {
            name: 'Default Zapier Store API',
            client: createZapierStoreClient(TEST_SECRET!)
        }
    ];

    // Temporarily disable ALT_BASE_URL until Lambda proxy is restored
    // Add ALT_BASE_URL endpoint if available
    // if (ALT_BASE_URL) {
    //   endpoints.push({
    //     name: 'ALT_BASE_URL',
    //     client: createZapierStoreClient(TEST_SECRET!, { baseUrl: ALT_BASE_URL }),
    //     baseUrl: ALT_BASE_URL
    //   });
    // }

    return endpoints;
}

/**
 * Run a test function against all available endpoints
 */
export async function runAgainstAllEndpoints(
    testFn: (endpoint: TestEndpoint) => Promise<void>,
    description?: string
): Promise<void> {
    const endpoints = getTestEndpoints();

    for (const endpoint of endpoints) {
        const testName = description ? `${endpoint.name} - ${description}` : endpoint.name;

        try {
            await testFn(endpoint);
        } catch (error) {
            throw new Error(`Test failed for ${testName}: ${error}`);
        }
    }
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
 * Clean up test data by clearing all records for all endpoints
 * Use with caution - this clears ALL data for the test secret
 */
export async function cleanupTestData() {
    const endpoints = getTestEndpoints();

    for (const endpoint of endpoints) {
        try {
            await endpoint.client.clear();
        } catch (error) {
            console.warn(`Failed to cleanup data for ${endpoint.name}:`, error);
        }
    }
}

/**
 * Wait for a short delay to handle API rate limiting
 */
export function delay(ms: number = 100): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}