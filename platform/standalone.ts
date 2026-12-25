import type { ScopeService } from '@pikku/core/services'
import { KyselyScopeService, type KyselyPikkuDB } from '@pikku/kysely'
import type { Kysely } from 'kysely'

type HostServices = { kysely?: Kysely<KyselyPikkuDB>; scopeService?: ScopeService }

/**
 * What `pikku dev` hands the app and a standalone build does not: the store of who holds which role. Without it nobody
 * can be an admin. Host code, not part of the app: the build takes it with `--platformServices` (see `build:standalone`).
 */
export async function createPlatformServices(
  _env: Record<string, string | undefined>,
  { kysely, scopeService }: HostServices,
): Promise<Pick<HostServices, 'scopeService'>> {
  if (scopeService || !kysely) return {}
  return { scopeService: new KyselyScopeService(kysely) }
}
