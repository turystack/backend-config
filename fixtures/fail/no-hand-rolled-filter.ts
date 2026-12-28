// fixture: 4 × REP-L1 — one per case below
declare const sql: { raw: (text: string) => unknown }

type Builder = { where: (condition: unknown) => unknown }

// 1 a string condition
export function byStatus(qb: { where: (c: string) => unknown }, status: string) {
  return qb.where(`status = '${status}'`)
}

// 2 sql.raw interpolated, inside a where — the injection path
export function byRawStatus(qb: Builder, status: string) {
  return qb.where(sql.raw(`status = '${status}'`))
}

// 3 sql.raw concatenated, anywhere
export function purge(id: string) {
  return sql.raw('delete from orders where order_id = ' + id)
}

// 4 any sql.raw handed straight to a where
export function byClause(qb: Builder, clause: string) {
  return qb.where(sql.raw(clause))
}
