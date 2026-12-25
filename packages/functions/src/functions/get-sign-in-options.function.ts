import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/function'

export const GetSignInOptionsInput = z.object({})

export const GetSignInOptionsOutput = z.object({
  password: z.boolean(),
  google: z.boolean(),
  emailLink: z.boolean(),
  signUp: z.boolean(),
  firstAccount: z.enum(['closed', 'open', 'code', 'unconfigured']),
})

/**
 * What the sign-in screens offer, read from the live Better Auth config. Turn a method on or off in `src/auth.ts` and
 * the screens follow; nothing in the app repeats it.
 */
export const getSignInOptions = pikkuSessionlessFunc({
  expose: true,
  readonly: true,
  auth: false,
  description: 'Returns the ways to sign in and whether the first account still has to be created.',
  input: GetSignInOptionsInput,
  output: GetSignInOptionsOutput,
  func: async ({ auth, firstAccount }) => {
    const { options } = await auth()
    const { emailAndPassword, socialProviders, plugins } = options as {
      emailAndPassword?: { enabled?: boolean; disableSignUp?: boolean }
      socialProviders?: Record<string, object | undefined>
      plugins?: { id: string }[]
    }
    const password = emailAndPassword?.enabled === true
    return {
      password,
      google: socialProviders?.google !== undefined,
      emailLink: plugins?.some(({ id }) => id === 'magic-link') ?? false,
      signUp: password && emailAndPassword?.disableSignUp !== true,
      firstAccount: await firstAccount.state(),
    }
  },
})
