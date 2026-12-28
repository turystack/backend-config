import type { QueryValue } from '@turystack/query-dsl'
import { ListSchema, PaginationSchema } from '@turystack/query-dsl'

const shape = {
  status: ListSchema(['pending', 'paid']),
  pagination: PaginationSchema(),
}

type Orders = {
  findPage: (options: {
    where: { organization_id: string }
    filter: { status: QueryValue<typeof shape>['status'] }
    pagination: QueryValue<typeof shape>['pagination']
  }) => Promise<unknown>
}

export function build(
  orders: Orders,
  organizationId: string,
  query: QueryValue<typeof shape>,
) {
  return orders.findPage({
    where: { organization_id: organizationId },
    filter: { status: query.status },
    pagination: query.pagination,
  })
}

declare const sql: ((strings: TemplateStringsArray, ...values: unknown[]) => unknown) & {
  raw: (text: string) => unknown
}

// the `sql` tag binds `${status}` as a parameter; a constant raw is not input
export function byTaggedStatus(
  qb: { where: (condition: unknown) => unknown },
  status: string,
) {
  return qb.where(sql`status = ${status}`)
}

export const ping = sql.raw('select 1')
