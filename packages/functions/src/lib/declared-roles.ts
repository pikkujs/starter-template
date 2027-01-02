import type { ScopeService } from '@pikku/core/services'
import { SYSTEM_ROLES } from '#pikku/scopes/pikku-roles.gen.js'
import { SCOPES } from '#pikku/scopes/pikku-scopes.gen.js'

/**
 * Writes the scopes and roles declared in code to the database, where grants point at them. `pikku dev` does this on
 * boot; other runtimes leave it to the app. Safe to repeat.
 */
export const syncDeclaredRoles = async (scopeService: ScopeService): Promise<void> => {
  await scopeService.syncScopes(SCOPES)
  await scopeService.syncSystemRoles(SYSTEM_ROLES)
}
