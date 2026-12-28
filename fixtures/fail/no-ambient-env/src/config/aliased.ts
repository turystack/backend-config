import { env } from 'node:process'

export function baseUrl() {
  return env.API_URL
}
