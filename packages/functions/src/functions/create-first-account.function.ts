import { z } from 'zod'
import { createAuthUser, deleteAuthUser } from '@pikku/better-auth'
import { ConflictError, ForbiddenError, MissingServiceError } from '#pikku/error'
import { pikkuSessionlessFunc } from '#pikku/function'
import { syncDeclaredRoles } from '../lib/declared-roles.js'

export const CreateFirstAccountInput = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  setupCode: z.string().max(200).optional(),
})

export const CreateFirstAccountOutput = z.object({ email: z.string() })

/** Creates the app's first account and makes it the admin. Works once: any existing account closes it. */
export const createFirstAccount = pikkuSessionlessFunc({
  expose: true,
  auth: false,
  description: 'Creates the first account of a new app, as its admin.',
  input: CreateFirstAccountInput,
  output: CreateFirstAccountOutput,
  func: async ({ auth, firstAccount, scopeService }, { name, email, password, setupCode }) => {
    if (!scopeService) {
      throw new MissingServiceError('Making the first account an admin needs a scope service')
    }
    const state = await firstAccount.state()
    if (state === 'closed') throw new ConflictError('FIRST_ACCOUNT_EXISTS')
    const codeRefused = state === 'code' && !(await firstAccount.acceptsCode(setupCode))
    if (state === 'unconfigured' || codeRefused) {
      // Not a permission: nobody has a session yet, and without one Pikku refuses or skips a permission, never runs it.
      // oxlint-disable-next-line pikku/no-forbidden-in-function -- the caller is known only by the code in the payload
      throw new ForbiddenError(codeRefused ? 'SETUP_CODE_WRONG' : 'SETUP_CODE_NOT_SET')
    }
    if (!(await firstAccount.claim())) throw new ConflictError('FIRST_ACCOUNT_EXISTS')

    let userId: string | undefined
    try {
      userId = await createAuthUser(auth, { email, password, name })
      await syncDeclaredRoles(scopeService)
      await scopeService.addUserToRole(userId, 'admin')
    } catch (error) {
      // Leave nothing half made, or the app would have an account that is not an admin and no way to make one.
      if (userId) await deleteAuthUser(auth, userId)
      await firstAccount.release()
      throw error
    }
    return { email: email.toLowerCase() }
  },
})
