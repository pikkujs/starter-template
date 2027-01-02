import { redirect } from '@tanstack/react-router'
import { rpc } from '@/pikku/rpc.gen'

/** What the server's `src/auth.ts` turns on. The screens read it from there, so nothing here has to be kept in step. */
export const fetchSignInOptions = () => rpc().invoke('getSignInOptions', {})

export type SignInOptions = Awaited<ReturnType<typeof fetchSignInOptions>>

/** For the sign-in screens: an app nobody has an account on yet opens on creating the first one. */
export const loadSignInOptions = async (): Promise<SignInOptions> => {
  const options = await fetchSignInOptions()
  if (options.firstAccount !== 'closed') throw redirect({ to: '/app/auth/setup' })
  return options
}
