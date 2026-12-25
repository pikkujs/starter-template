import {
  VIRTUAL_USER_SIGN_IN_OPT_IN_ENV,
  provisionVirtualUsers,
  resolveVirtualUserSignIn,
} from '@pikku/better-auth'
import { pikkuServerLifecycle } from '#pikku/setup'
import { syncDeclaredRoles } from './lib/declared-roles.js'
import {
  virtualUserConfigs,
  virtualUserEnvironments,
} from '#pikku/scenarios/pikku-virtual-users.gen.js'

export const lifecycle = pikkuServerLifecycle({
  afterStart: async ({ auth, scopeService, logger, variables }) => {
    if (scopeService) await syncDeclaredRoles(scopeService)
    const gate = resolveVirtualUserSignIn(await variables.get(VIRTUAL_USER_SIGN_IN_OPT_IN_ENV))
    if (gate.reason !== 'allow-outside-dev-env') {
      return
    }
    if (!auth) {
      throw new Error('Provisioning virtual users needs auth')
    }
    const { created, skipped } = await provisionVirtualUsers(
      {
        auth,
        scopeService,
        logger,
      },
      {
        virtualUsers: virtualUserConfigs,
        environments: virtualUserEnvironments,
        environment: await variables.get('PIKKU_ENV'),
      },
    )
    logger.info(`virtual users: created ${created}`)
    for (const reason of skipped) {
      logger.warn(reason)
    }
  },
})
