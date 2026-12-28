import { env } from 'node:process'

Object.assign(env, { DATABASE_URL: 'postgres://localhost:55499/e2e' })
