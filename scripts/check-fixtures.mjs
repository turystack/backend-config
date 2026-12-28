#!/usr/bin/env node

/**
 * The fixture gate.
 *
 * A GritQL pattern matches a syntactic shape that is not obvious from reading
 * it — `Date.now()` does not match a literal `Date.now()`, because an empty
 * argument list binds through a metavariable. A rule written from one example
 * catches that example and degrades silently when the code around it changes.
 *
 * So every rule ships a pair, named after it:
 *
 *   fixtures/fail/<rule>.ts   must produce that rule's diagnostic
 *   fixtures/pass/<rule>.ts   must produce none
 *
 * Both sides are derived from the plugins directory, so adding a rule is
 * adding three files and nothing else.
 *
 * A fail fixture that holds several cases says how many diagnostics of its law
 * it must produce, on its first line:
 *
 *   // fixture: 4 × REP-L1
 *
 * Without the count, "caught" means "at least one ×", so a rule that stopped
 * catching three of four cases would still pass. The law is named because a
 * neighbouring rule may fire on the same file and must not be counted.
 *
 * A rule whose verdict depends on where the file sits (`no-ambient-env` spares
 * the e2e harness under `src/e2e/`) uses a folder instead —
 * `fixtures/{fail,pass}/<rule>/` — and every file in it is judged on its own.
 * An empty folder, or a folder beside a file of the same rule, is a problem.
 */

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import process from 'node:process'

const ROOT = resolve(import.meta.dirname, '..')
const FIXTURES = resolve(ROOT, 'fixtures')
// Biome is spawned with `cwd` set to the fixtures directory, so a relative
// override — which is what CI passes — resolves one level too deep and fails
// as ENOENT even though the binary installed fine. Anchor a path-shaped value
// to the package root; a bare name still goes through PATH.
const configuredBiome = process.env.BIOME ?? 'biome'
const BIOME = configuredBiome.includes('/')
  ? resolve(ROOT, configuredBiome)
  : configuredBiome

// The pairs are proved against the Biome this package declares, and no other.
// The plugin engine changes between releases — `$filename`, which
// `no-ambient-env` spares the e2e harness by, matches nothing under 2.2.2 —
// so a stale install fails the pass fixtures of a rule that is right, and the
// red sends you to read the plugin. Say which Biome ran instead.
const declaredBiome = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8'))
  .devDependencies['@biomejs/biome']
const version = spawnSync(BIOME, ['--version'], { cwd: ROOT, encoding: 'utf8' })
const runningBiome = /(\d+\.\d+\.\d+)/.exec(`${version.stdout ?? ''}`)?.[1]

if (runningBiome !== declaredBiome) {
  console.error(
    `✖ '${BIOME}' is Biome ${runningBiome ?? `unknown (${version.error?.message ?? 'no version'})`}; package.json declares ${declaredBiome}. Install the declared one — the fixtures prove the plugins against it.`,
  )
  process.exit(1)
}

const rules = readdirSync(resolve(ROOT, 'plugins'))
  .filter((file) => file.endsWith('.grit'))
  .map((file) => file.replace('.grit', ''))
  .sort()

// The fixture config is generated from the plugins directory rather than
// maintained beside it. Keeping a second list is what silently stopped new
// rules from being loaded at all: the harness saw them, Biome did not.
writeFileSync(
  resolve(FIXTURES, 'biome.json'),
  `${JSON.stringify(
    {
      $schema: 'https://biomejs.dev/schemas/2.5.4/schema.json',
      javascript: { parser: { unsafeParameterDecoratorsEnabled: true } },
      linter: { enabled: true, rules: { recommended: false } },
      plugins: rules.map((rule) => `../plugins/${rule}.grit`),
    },
    null,
    '\t',
  )}\n`,
  'utf8',
)

// Both streams, whatever the exit code: Biome prints diagnostics to stderr, and
// a plugin that errors on a file says so there while exiting 0.
function lint(target) {
  // Every diagnostic: Biome prints 20 by default, and a fixture that declares
  // more would be judged on a truncated count.
  const run = spawnSync(BIOME, ['lint', '--max-diagnostics=none', target], {
    cwd: FIXTURES,
    encoding: 'utf8',
  })
  const output = `${run.stdout ?? ''}${run.stderr ?? ''}`

  if (run.error || output.trim() === '') {
    throw new Error(`could not run '${BIOME}': ${run.error?.message ?? 'no output'}`)
  }

  return output
}

const problems = []

/** A plugin that stopped on a file (`<rule> errored: …`) proved nothing on it. */
function erroredOn(output, rule, file) {
  const errored = new RegExp(`${rule} errored: ([^\\n]*)`).exec(output)

  if (errored) {
    problems.push(`${rule}: the plugin errored on fixtures/${file} — ${errored[1].trim()}`)
  }
}

/** A fixture file, or every .ts/.tsx file under a fixture folder. */
function filesOf(target, rule) {
  if (!statSync(resolve(FIXTURES, target)).isDirectory()) {
    return [target]
  }

  const walk = (folder) =>
    readdirSync(resolve(FIXTURES, folder), { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory()
        ? walk(`${folder}/${entry.name}`)
        : /\.tsx?$/.test(entry.name)
          ? [`${folder}/${entry.name}`]
          : [],
    )
  const files = walk(target).sort()

  if (files.length === 0) {
    problems.push(`${rule}: fixtures/${target}/ holds no .ts or .tsx file — an empty pair proves nothing`)
  }

  return files
}

for (const rule of rules) {
  // A rule about JSX needs a `.tsx` fixture, or the parser rejects the file
  // before any plugin sees it — and the failure reads as the rule misfiring.
  const candidates = (kind) =>
    [`${kind}/${rule}`, ...['ts', 'tsx'].map((extension) => `${kind}/${rule}.${extension}`)]
      .filter((file) => existsSync(resolve(FIXTURES, file)))
  const find = (kind) => candidates(kind)[0]

  for (const kind of ['fail', 'pass']) {
    if (candidates(kind).length > 1) {
      problems.push(`${rule}: fixtures/${kind} holds both a folder and a file for it — keep one`)
    }
  }

  const failing = find('fail')
  const passing = find('pass')

  for (const [kind, file] of [['fail', failing], ['pass', passing]]) {
    if (!file) {
      problems.push(`${rule}: missing fixtures/${kind}/${rule}.ts (or .tsx)`)
    }
  }

  if (problems.some((problem) => problem.startsWith(`${rule}:`))) {
    continue
  }

  let compiles = true

  for (const file of filesOf(failing, rule)) {
    const caught = lint(file)

    if (caught.includes('Compile Error')) {
      problems.push(`${rule}: the plugin does not compile`)
      compiles = false
      break
    }

    if (!/×/.test(caught)) {
      problems.push(`${rule}: did not catch fixtures/${file}`)
    }

    erroredOn(caught, rule, file)

    const expected = /^\/\/ fixture: (\d+) × ([A-Z]{2,4}-[\w-]+)/.exec(
      readFileSync(resolve(FIXTURES, file), 'utf8'),
    )

    if (expected) {
      const law = expected[2].replace(/[-]/g, '\\-')
      const count = [...caught.matchAll(new RegExp(`×\\s+${law}:`, 'g'))].length

      if (count !== Number(expected[1])) {
        problems.push(
          `${rule}: fixtures/${file} declares ${expected[1]} × ${expected[2]} and produced ${count}`,
        )
      }
    }
  }

  if (!compiles) {
    continue
  }

  for (const file of filesOf(passing, rule)) {
    const leaked = lint(file)

    // A plugin that errors on a file reports nothing there and Biome exits 0,
    // so a pass fixture would read as clean for the wrong reason.
    erroredOn(leaked, rule, file)

    if (/×/.test(leaked)) {
      // Naming the law that fired matters: the culprit is often a *different*
      // rule that is too loose, and "fired on the pass fixture" sends you to
      // read the wrong plugin.
      const laws = [...new Set([...leaked.matchAll(/×\s+([A-Z]{3}-[\w-]+):/g)].map((m) => m[1]))]

      problems.push(
        `${rule}: fixtures/${file} is not clean — ${laws.join(', ') || 'a rule'} fired on it`,
      )
    }
  }
}

if (problems.length > 0) {
  process.stdout.write(`\n✖ ${problems.length} fixture problem(s):\n`)
  for (const problem of problems) {
    process.stdout.write(`  ${problem}\n`)
  }
  process.stdout.write('\n')
  process.exitCode = 1
} else {
  process.stdout.write(
    `\n✓ ${rules.length} rule(s): each caught its own negative fixture, none fired on its positive one\n\n`,
  )
}
