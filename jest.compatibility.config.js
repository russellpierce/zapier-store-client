/** @type {import('jest').Config} */
export default {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests/compatibility'],
  testMatch: ['**/compatibility/**/simple-redis-compat.test.ts'],
  transform: {
    '^.+\\.ts$': 'ts-jest',
  },
  setupFilesAfterEnv: ['<rootDir>/tests/setup/test-env.ts'],
  testTimeout: 120000, // 2 minutes for Docker container startup
  maxWorkers: 1, // Run tests sequentially
};
