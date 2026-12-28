// fixture: 6 × REP-L1 — one per case below
import { createRequestSchema } from '@turystack/nestjs-server'
import { z } from 'zod'

// 1 coerced page/limit, 2 a hand-written sort/order pair, in a query object
export const listOrdersRequest = createRequestSchema({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().max(50).default(20),
    sort_by: z.enum(['created_at', 'total_cents']),
    sort_order: z.enum(['asc', 'desc']),
  }),
})

declare const BaseQuery: z.ZodObject<z.ZodRawShape>

// 3 `.extend` is an object schema too
export const listInvoicesQuery = BaseQuery.extend({
  page: z.coerce.number().int().min(1),
})

// 4 so is `z.strictObject`
export const listCustomersQuery = z.strictObject({
  limit: z.coerce.number().int(),
})

// 5 a string transformed to a number is the same coercion
export const listRefundsQuery = z.object({
  page: z
    .string()
    .optional()
    .transform(Number),
})

// 6 a sort with no pagination beside it, bound to a query's name
export const listPaymentsQuery = z.object({
  sort_by: z.enum(['created_at', 'amount']),
})
