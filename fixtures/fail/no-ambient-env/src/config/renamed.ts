import { cwd, env as environment } from 'process'

export const where = () => [cwd(), environment.HOME]
