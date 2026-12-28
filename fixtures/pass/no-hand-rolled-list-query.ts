import { PrefixedIdSchema } from '@turystack/fields'
import { createRequestSchema } from '@turystack/nestjs-server'
import {
  ListSchema,
  PaginationSchema,
  QuerySchema,
  SortSchema,
} from '@turystack/query-dsl'
import { z } from 'zod'

export const listOrdersRequest = createRequestSchema({
  query: QuerySchema({
    status: ListSchema(['pending', 'paid', 'cancelled']),
    sort: SortSchema(['created_at', 'amount']),
    pagination: PaginationSchema({ maxLimit: 50 }),
  }),
})

export const reorderStepsRequest = createRequestSchema({
  body: z.object({
    sort_order: z.number().int(),
    limit: z.number().int(),
  }),
})

// A body field that moves a step up or down is not a list's sort, even beside
// a query that has no sorting of its own.
export const moveStepRequest = createRequestSchema({
  query: z.object({
    workflow_id: PrefixedIdSchema('wfl'),
  }),
  body: z.object({
    direction: z.enum(['asc', 'desc']),
    steps: z.number().int(),
  }),
})

export const moveStepBody = z.object({
  direction: z.enum(['asc', 'desc']),
})
