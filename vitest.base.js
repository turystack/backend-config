import { availableParallelism } from 'node:os'
import { env } from 'node:process'

import { coverage, FLOOR } from '@turystack/config/vitest'
import { configDefaults, defineConfig } from 'vitest/config'

/**
 * The default test configuration for a Turystack backend.
 *
 * Two decisions are deliberate and both are gates rather than preferences:
 *
 * - **No `passWithNoTests`.** A suite that passes with zero tests is a gate
 *   that cannot fail, which is worse than no gate at all because it is green.
 * - **Coverage floors.** 85% per business file; the delivery report holds the
 *   higher floor on the lines a task changed, because old code has history and
 *   new code has none. The number lives in `@turystack/config`, so a backend
 *   and a frontend cannot drift to two different floors.
 */
export { FLOOR }

/**
 * How many test files run side by side: `VITEST_MAX_WORKERS` when it is a
 * positive whole number, else every core of the machine but one. Files are
 * isolated — a database case boots on a copy of the run's database of its
 * own (`withDatabase`), an e2e file on tenants of its own — so parallel is
 * the default, as wide as the machine allows.
 */
export function defaultMaxWorkers(
	environment = env,
	cores = availableParallelism(),
) {
	const asked = Number(environment.VITEST_MAX_WORKERS)

	if (Number.isInteger(asked) && asked > 0) {
		return asked
	}

	return Math.max(1, cores - 1)
}

// What the floor measures is the business scope of
// `@turystack/proof-mode-gates`, which `coverage()` reads: the composition
// roots (modules, providers, `main.ts`), controllers and handlers are left
// out there, once, for the gate and the floor alike (TST-13).

/**
 * One run for a package's tests: every `<file>.test.ts` holds its unit cases
 * and, where the file reaches the database, its database cases
 * (`withDatabase` of `@turystack/nestjs-testing/database`). A package with
 * database cases passes the global setup that creates the run's database
 * (`globalSetup: ['./vitest.global.ts']`); the timeouts leave room for a file
 * booting its module on a copy of that database. E2E keeps its own config.
 */
export function backend(overrides = {}) {
	return defineConfig({
		test: {
			coverage: coverage(),
			exclude: [
				...configDefaults.exclude,
				'**/*.e2e.test.ts',
			],
			fileParallelism: true,
			hookTimeout: 60_000,
			maxWorkers: defaultMaxWorkers(),
			passWithNoTests: false,
			testTimeout: 30_000,
			...overrides,
		},
	})
}

/**
 * End-to-end: no mocks, real backing services (ARC-TST-4), in its own config so
 * the default suite never pays for it (ARC-TST-6).
 */
export function backendE2e(overrides = {}) {
	return defineConfig({
		test: {
			fileParallelism: true,
			include: ['**/*.e2e.test.ts'],
			maxWorkers: defaultMaxWorkers(),
			passWithNoTests: false,
			testTimeout: 30_000,
			...overrides,
		},
	})
}
