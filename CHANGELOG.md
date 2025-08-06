# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.1] - 2025-01-27

### Fixed

- **UUID Validation**: Simplified UUID validation to accept all hex digits in all positions, removing restrictive version and variant checks
  - Fixes issue where valid UUIDs like `cf80cd8a-ed48-2d5d-1527-d7dc72fceff8` were being rejected
  - Now validates only basic format: 8-4-4-4-12 hex digits with dashes in correct positions
  - Improves compatibility with various UUID formats used by Storage by Zapier

## [0.1.0] - 2025-01-27

### Added

- Initial release of Zapier Store Client
- Redis-like semantics for Zapier Store API
- Dual API support (JavaScript-style and Redis-style methods)
- TypeScript-first design with full type inference
- Comprehensive validation and error handling
- Browser-ready UMD bundle
- Zero runtime dependencies
