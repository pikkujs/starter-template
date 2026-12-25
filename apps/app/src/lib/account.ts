import { apiUrl, appHref } from '@/pikku/env.gen'

/** The Better Auth routes `auth.gen.ts` has no function for. A refusal throws its code, or the HTTP status. */
async function postAuth(path: string, body: Record<string, string>): Promise<void> {
  const response = await fetch(`${apiUrl()}/auth${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (response.ok) return
  const refusal = (await response.json().catch(() => ({}))) as { code?: string }
  throw new Error(refusal.code ?? String(response.status))
}

/**
 * Emails a sign-in link, which only signs in an email that already has an account. This
 * resolves for an unknown address too, so that nobody can use it to find out who has an account.
 */
export const sendSignInLink = (email: string) =>
  postAuth('/sign-in/magic-link', {
    email,
    callbackURL: appHref('/app'),
    errorCallbackURL: appHref('/app/auth/login'),
  })
