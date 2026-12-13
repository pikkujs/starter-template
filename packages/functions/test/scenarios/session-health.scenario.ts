import { pikkuScenario } from '#pikku/scenarios'

/**
 * Signs the starter's `visitor` virtual user in and reads their own session:
 * virtual user sign-in, session cookie, authed RPC and session mapping in one
 * pass, a ready-made health check for a deployed stage.
 *
 * A scenario graph must name its virtual user literally (`virtualUsers.visitor`),
 * so when you replace the placeholder `visitor` with your own roles, swap the two
 * references here for your primary role.
 */
export const sessionHealthScenario = pikkuScenario<void, { email: string; userId: string }>({
  title: 'Session health (scenario)',
  tags: ['scenario'],
  func: async (_services, _input, { scenario, virtualUsers }) => {
    if (!virtualUsers?.visitor) {
      throw new Error(
        'sessionHealthScenario needs the visitor virtual user — run via `pikku scenario run <environment>`',
      )
    }
    const session = await scenario.do(
      'a virtual user signs in and reads their session',
      'getSession',
      {},
      { virtualUser: virtualUsers.visitor },
    )
    return { email: session.email, userId: session.userId }
  },
})
