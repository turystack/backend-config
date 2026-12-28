<div align="center">
  <a href="https://tury.dev"><img src="https://tury.dev/logo.svg" alt="Turystack" width="88" height="88" /></a>
  <h1>@turystack/backend-config</h1>
  <p>Biome, TypeScript and Vitest presets for Turystack APIs and handlers.</p>
  <p>
    <a href="https://www.npmjs.com/package/@turystack/backend-config"><img src="https://img.shields.io/npm/v/@turystack/backend-config" alt="npm version" /></a>
    <a href="https://github.com/turystack/backend-config/actions/workflows/validate.yml"><img src="https://github.com/turystack/backend-config/actions/workflows/validate.yml/badge.svg?branch=main" alt="Validate" /></a>
    <a href="https://github.com/turystack/backend-config/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" /></a>
  </p>
  <p>
    <a href="https://tury.dev/libs/backend-config">Documentation</a> ·
    <a href="https://www.npmjs.com/package/@turystack/backend-config">npm</a> ·
    <a href="https://github.com/turystack/backend-config/issues">Issues</a>
  </p>
</div>

## What it solves

Shared biome + TypeScript config for turystack APIs and handlers.

- **Two TypeScript presets:** one for APIs, one for handlers.
- **Biome rules of its own**, written in GritQL, each proved by a pair of fixtures.
- **Two Vitest presets:** `backend()` for a file and its database cases, `backendE2e()` for the whole app.

## Installation

```bash
pnpm add -D @turystack/backend-config
```

## Presets

```json
{
  "extends": ["@turystack/backend-config/biome"]
}
```

Available: `@turystack/backend-config/biome`, `@turystack/backend-config/tsconfig.api`, `@turystack/backend-config/tsconfig.handler`

Vitest, from `@turystack/backend-config/vitest`:

| Run | Preset | Files |
|---|---|---|
| Tests | `backend()` | `*.test.ts` — one per business file, its unit cases and its database cases (`withDatabase` of `@turystack/nestjs-testing/database`, each case rolled back) |
| E2E | `backendE2e()` | `*.e2e.test.ts` — the whole app, no mocks |

A package with database cases passes the global setup that creates the run's
database on `TEST_DATABASE_URL`'s server:

```ts
export default backend({
  globalSetup: ['./vitest.global.ts'],
  setupFiles: ['./vitest.setup.ts'],
})
```

### Coverage

What the floor measures is not listed here: `coverage()` of
`@turystack/config/vitest` reads it from the business scope of
`@turystack/proof-mode-gates`, the list `gate:business-file-tested` reads — so
modules, providers, `main.ts`, controllers and handlers are out of both, once.

One run, one report: `vitest run --coverage` (`test:coverage`) holds the 85%
floor per file on the unit and database cases together. E2E does not count.
Keep `coverage` out of git.

## Documentation

**https://tury.dev/libs/backend-config**

## Development

```bash
pnpm install
pnpm check:baseline
pnpm check:fixtures
```

## License

[MIT](https://github.com/turystack/backend-config/blob/main/LICENSE) © Turystack
