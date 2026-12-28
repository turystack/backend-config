import type { ViteUserConfig } from 'vitest/config'

/**
 * The coverage floor a Turystack backend is held to.
 */
export declare const FLOOR: number

/**
 * How many test files run side by side: `VITEST_MAX_WORKERS` when it is a
 * positive whole number, else every core of the machine but one.
 */
export declare function defaultMaxWorkers(
	environment?: Record<string, string | undefined>,
	cores?: number,
): number

/**
 * The default test configuration for a Turystack backend: one run for every
 * `<file>.test.ts`, unit and database cases together, the floor per file.
 *
 * `overrides` is merged into Vitest's `test` block, which is why it is typed as
 * that block rather than as a whole Vite config.
 */
export declare function backend(
	overrides?: ViteUserConfig['test'],
): ViteUserConfig

/**
 * End-to-end: no mocks, real backing services, in its own config so the default
 * suite never pays for it.
 */
export declare function backendE2e(
	overrides?: ViteUserConfig['test'],
): ViteUserConfig
