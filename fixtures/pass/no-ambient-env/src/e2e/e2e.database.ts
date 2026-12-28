import { env } from 'node:process'

export function e2eDatabase() {
  return env.E2E_DATABASE_URL ?? process.env.E2E_DATABASE_URL
}
