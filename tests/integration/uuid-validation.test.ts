/**
 * Integration tests for UUID validation
 * Tests that the actual Zapier Storage API accepts various UUID formats
 */

import { createZapierStoreClient } from '../../src';
import { generateTestKey, delay } from '../setup/test-env';

describe('UUID Validation Integration Tests', () => {
    describe('Zapier API UUID acceptance', () => {
        // Test cases for various UUID formats that we now accept
        const testUuids = [
            // The problematic UUID that was reported
            'cf80cd8a-ed48-2d5d-1527-d7dc72fceff8',
            // Variant 0 UUIDs (NCS backward compatibility)
            '00000000-0000-0000-0000-000000000000',
            '12345678-1234-1234-1234-123456789012',
            // Variant 1 UUIDs (RFC 4122) - should still work
            '550e8400-e29b-41d4-a716-446655440000',
            '6ba7b810-9dad-41d4-80b4-00c04fd430c8',
            // Variant 2 UUIDs (Microsoft) - should work
            '12345678-1234-5234-1234-123456789012',
            // Variant 3 UUIDs (Future) - should work
            '12345678-1234-7234-1234-123456789012',
            // Version 0 UUIDs - should work
            '12345678-0234-1234-1234-123456789012',
            // Version 5 UUIDs - should work
            '12345678-5234-1234-1234-123456789012'
        ];

        testUuids.forEach((uuid, index) => {
            it(`should accept UUID ${index + 1}: ${uuid}`, async () => {
                // Create client with the test UUID
                const client = createZapierStoreClient(uuid);
                const key = generateTestKey(`uuid-test-${index}`);
                const testValue = `test-value-for-uuid-${index}`;

                try {
                    // Test basic SET operation
                    await client.set(key, testValue);
                    await delay();

                    // Test basic GET operation
                    const retrieved = await client.get(key);
                    expect(retrieved).toBe(testValue);

                    // Test DELETE operation
                    await client.del(key);
                    await delay();

                    // Verify deletion
                    const afterDelete = await client.get(key);
                    expect(afterDelete).toBeNull();

                } catch (error) {
                    // If the API rejects the UUID, we need to know about it
                    console.error(`UUID ${uuid} was rejected by Zapier API:`, error);
                    throw new Error(`Zapier API rejected UUID ${uuid}: ${error instanceof Error ? error.message : 'Unknown error'}`);
                }
            });
        });

        it('should reject clearly invalid UUID formats', async () => {
            const invalidUuids = [
                'invalid-secret',
                '12345678-1234-1234-1234-12345678901', // too short
                '12345678-1234-1234-1234-1234567890123', // too long
                '12345678-1234-1234-1234-12345678901g', // invalid character
                '12345678-1234-1234-1234-12345678901-', // extra dash
                '12345678-1234-1234-1234-12345678901', // missing character
            ];

            invalidUuids.forEach((invalidUuid) => {
                expect(() => createZapierStoreClient(invalidUuid)).toThrow('Secret must be a valid UUID');
            });
        });

        it('should handle edge case UUIDs that might be problematic', async () => {
            const edgeCaseUuids = [
                'ffffffff-ffff-ffff-ffff-ffffffffffff', // all f's
                'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', // all a's
                '00000000-0000-0000-0000-000000000000', // all zeros
                '11111111-1111-1111-1111-111111111111', // all ones
            ];

            for (const uuid of edgeCaseUuids) {
                const client = createZapierStoreClient(uuid);
                const key = generateTestKey('edge-case');
                const testValue = 'edge-case-test';

                try {
                    await client.set(key, testValue);
                    await delay();

                    const retrieved = await client.get(key);
                    expect(retrieved).toBe(testValue);

                    await client.del(key);
                    await delay();

                } catch (error) {
                    console.error(`Edge case UUID ${uuid} was rejected:`, error);
                    throw new Error(`Edge case UUID ${uuid} failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
                }
            }
        });
    });

    describe('UUID format validation with real API', () => {
        it('should validate that our client accepts the same UUIDs as Zapier API', async () => {
            // This test ensures our client validation matches what Zapier actually accepts
            const testUuid = 'cf80cd8a-ed48-2d5d-1527-d7dc72fceff8'; // The problematic one

            // Our client should accept it
            const client = createZapierStoreClient(testUuid);

            // Zapier API should also accept it
            const key = generateTestKey('validation-test');
            const testValue = 'validation-test-value';

            await client.set(key, testValue);
            await delay();

            const retrieved = await client.get(key);
            expect(retrieved).toBe(testValue);

            await client.del(key);
        });
    });
});