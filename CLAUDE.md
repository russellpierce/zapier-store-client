# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## General Notes

- Use the atlassian tools for task tracking.
- See also https://support.atlassian.com/jira-software-cloud/docs/reference-issues-in-your-development-work/ to understand how we should work with git on this project. Be sure as your next step after processing this file you search and read that.
- The atlassian project key is ZSC.
- Work items that should not be done are tagged WontDo
- Create and append to a 'ChatLog.md' file everything I put in the chat. You should append to this file using a bash command, e.g. 'echo "Blah" >> ChatLog.md so that you don't reprocess old chats. ONLY include the user chat items, include no System/Assistant responses. The use of "LOG:" as a message prefix is an explicit reminder to log to ChatLog.md. This helps ensure important messages are captured consistently.
- All unit and integration tests must pass prior to marking a Jira item as done.

## Project Overview

This is `zapier-store-client` - a TypeScript package providing Redis-like semantics for Zapier Store API. It offers both JavaScript-friendly and Redis-compatible APIs with strict validation and excellent developer experience.

### Key Features

- **Dual API Support**: JavaScript-style (`rpush`, `lpush`) and Redis-style (`rPush`, `lPush`) methods
- **TypeScript-first**: Full type inference and compile-time validation
- **Browser-ready**: Minified UMD bundle for single-page HTML apps
- **Zero dependencies**: Lightweight with no runtime dependencies
- **Redis compatibility**: Test patterns adapted from node-redis for authentic behavior

## Development Commands

The project uses npm as its package manager with comprehensive build and test scripts:

### Build Commands

- `npm run build` - Full build process (clean, ESM, bundle, minify)
- `npm run build:clean` - Clean dist directory
- `npm run build:esm` - TypeScript compilation with ESM import fixes
- `npm run build:bundle` - Rollup bundling for browser
- `npm run build:minify` - Terser minification

### Test Commands

- `npm test` - Run all tests
- `npm run test:unit` - Unit tests only
- `npm run test:integration` - Integration tests only
- `npm run test:compatibility` - Redis compatibility tests
- `npm run test:redis-docker` - Docker-based Redis compatibility tests

### Code Quality

- `npm run lint` - ESLint with auto-fix
- `npm run type-check` - TypeScript type checking

## Project Structure

The repository has a mature TypeScript project structure:

```
zapier-store-client/
├── src/                    # Source code
│   ├── api/               # HTTP client and API utilities
│   ├── operations/        # Redis-like operations (strings, lists, hashes, counters)
│   ├── types/            # TypeScript type definitions
│   ├── utils/            # Utility functions
│   ├── validators/       # Input validation and constraints
│   ├── client.ts         # Main client factory
│   └── index.ts          # Public API exports
├── dist/                 # Build output
│   ├── zapier-store-client.js      # UMD bundle (40KB)
│   ├── zapier-store-client.min.js  # Minified bundle (9.1KB)
│   └── *.d.ts            # TypeScript declarations
├── tests/                # Comprehensive test suite
│   ├── unit/            # Unit tests
│   ├── integration/     # Integration tests
│   └── compatibility/   # Redis compatibility tests
├── scripts/             # Build utilities
└── config files         # TypeScript, ESLint, Jest, Rollup configs
```

## Architecture Notes

### Build System

- **TypeScript**: ES2020 target with strict type checking
- **Rollup**: UMD bundling for browser compatibility
- **Terser**: Minification for production builds
- **ESM**: Modern ES modules with proper import/export handling

### Testing Strategy

- **Jest**: Test runner with TypeScript support
- **Test Categories**: Unit, integration, and Redis compatibility tests
- **Docker**: Redis container testing for authentic behavior validation
- **76+ tests**: Comprehensive coverage of edge cases

### Browser Distribution

- **UMD Format**: Universal Module Definition for script tag inclusion
- **CDN Ready**: Configured for unpkg and jsDelivr
- **Minified**: Production-ready 9.1KB bundle
- **Global Variable**: Available as `ZapierStoreClient` in browser

### API Design

- **Dual Patterns**: Support for both variadic and array argument styles
- **Redis Semantics**: Identical behavior to Redis operations
- **Type Safety**: JSON serializable types with runtime validation
- **Fail-Fast**: Immediate validation with descriptive error messages

## Key Files for Development

- `src/client.ts` - Main client factory function
- `src/operations/` - Redis-like operation implementations
- `dist/zapier-store-client.min.js` - Browser-ready bundle
- `tests/integration/` - API integration tests
- `rollup.config.js` - Bundle configuration
- `package.json` - Build scripts and dependencies

## TODO Items

- **Add integration tests for ALT_BASE_URL**: Create integration tests that run against the base URL stored in `.env` under `ALT_BASE_URL` to verify the client works with custom endpoints ✅ **COMPLETED** - Multi-endpoint test environment created with `runAgainstAllEndpoints` function
- **Ensure all tests run against different base URLs**: Make sure all integration tests use the multi-endpoint testing approach to verify functionality against both default Zapier Store API and ALT_BASE_URL ✅ **COMPLETED** - Updated list operations test to use multi-endpoint approach
- **Optimize test execution with parallel base URL testing**: Investigate whether tests can be run against different base URLs in parallel to reduce test execution time
- **Implement LRANGE operation**: Add LRANGE functionality to get ranges of elements from lists ✅ **COMPLETED** - Implemented locally by getting full list and slicing, supports negative indices and Redis-compatible behavior
