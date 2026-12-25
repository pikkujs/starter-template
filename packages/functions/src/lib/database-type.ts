import type { Kysely } from 'kysely'

/**
 * Which engine this connection speaks, in Better Auth's words. Asked of the connection rather than configured a second
 * time, so it cannot disagree with the database the app was given.
 */
export const databaseType = <DB>(kysely: Kysely<DB>): 'postgres' | 'sqlite' =>
  kysely.getExecutor().adapter.supportsTransactionalDdl ? 'postgres' : 'sqlite'
