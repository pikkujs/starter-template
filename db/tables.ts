import { defineTables } from '#pikku/db'

/**
 * Every table of the app is declared here. `pikku db generate` writes the SQL for the project's database engine and
 * `pikku db migrate` applies it: never write a migration that creates a table by hand (`bun run db:check` refuses it).
 * Better Auth's and Pikku's own tables are not declared; `db generate` adds them.
 */
export const tables = defineTables({
  // One row at most: whoever inserts it is creating the app's first account. The primary key is what stops two people
  // who submit the form at the same moment from both becoming its admin.
  firstAccountClaim: {
    columns: {
      id: { type: 'integer', primaryKey: true },
      claimedAt: { type: 'timestamptz', required: true, default: { now: true } },
    },
  },
})
