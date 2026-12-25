import { useState, type FC } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import { MailIcon } from 'lucide-react'
import { Button } from '@project/blocks/ui/button'
import { m, useLocale } from '@/i18n/messages'
import { AuthLayout } from '@/components/AuthLayout'
import { FormField } from '@/components/FormField'
import { FormMessage } from '@/components/FormMessage'
import { GoogleIcon } from '@/components/GoogleIcon'
import { TextLink } from '@/components/TextLink'
import { sendSignInLink } from '@/lib/account'
import { onFormSubmit } from '@/lib/form'
import type { SignInOptions } from '@/lib/sign-in-options'
import { INVALID_CREDENTIALS, signInWithGoogle, signInWithPassword } from '@/pikku/auth.gen'

/** Better Auth sends a failed link or Google sign-in back here with the reason in `?error=`. */
const returnedError = (code: string | undefined) => {
  if (!code) return null
  if (/signup|sign_up|not_linked/i.test(code)) return m.auth__login__no_account()
  if (/token/i.test(code)) return m.auth__login__link_expired()
  return m.auth__login__error()
}

/** Shows whatever `src/auth.ts` turns on: password, email link, Google, open sign-up. */
export const LoginPage: FC<{ options: SignInOptions; error?: string }> = ({ options, error }) => {
  useLocale()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [needsEmail, setNeedsEmail] = useState(false)

  const signIn = useMutation({
    mutationFn: (password: string) => signInWithPassword(email, password),
    onSuccess: () => navigate({ to: '/app' }),
  })
  const link = useMutation({ mutationFn: () => sendSignInLink(email) })
  const google = useMutation({ mutationFn: () => signInWithGoogle() })
  const busy = signIn.isPending || link.isPending || google.isPending

  const requestLink = () => {
    signIn.reset()
    setNeedsEmail(!email)
    if (email) link.mutate()
  }

  const failure = needsEmail
    ? m.auth__login__link_needs_email()
    : signIn.error?.message === INVALID_CREDENTIALS
      ? m.auth__login__invalid_credentials()
      : signIn.isError || link.isError || google.isError
        ? m.auth__login__error()
        : signIn.isIdle && link.isIdle && google.isIdle
          ? returnedError(error)
          : null

  const withEmail = options.password || options.emailLink
  return (
    <AuthLayout
      title={m.auth__login__title()}
      description={
        options.signUp ? m.auth__login__description_open() : m.auth__login__description()
      }
    >
      {options.google ? (
        <Button variant="outline" disabled={busy} onClick={() => google.mutate()}>
          <GoogleIcon />
          {m.auth__login__google()}
        </Button>
      ) : null}
      {options.google && withEmail ? (
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          {m.auth__login__or()}
          <span className="h-px flex-1 bg-border" />
        </div>
      ) : null}
      {withEmail ? (
        <form
          className="flex flex-col gap-5"
          onSubmit={onFormSubmit<'password'>(({ password }) => {
            link.reset()
            setNeedsEmail(false)
            if (options.password) signIn.mutate(password)
            else link.mutate()
          })}
        >
          <FormField
            name="email"
            type="email"
            label={m.common__email()}
            autoComplete="email"
            placeholder={m.common__email_placeholder()}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          {options.password ? (
            <FormField
              name="password"
              type="password"
              label={m.common__password()}
              autoComplete="current-password"
              aside={
                <TextLink to="/app/auth/forgot-password">{m.auth__login__forgot_action()}</TextLink>
              }
              required
            />
          ) : null}
          <FormMessage
            error={failure}
            success={link.isSuccess ? m.auth__login__link_sent({ email }) : null}
          />
          <Button type="submit" disabled={busy}>
            {options.password ? m.auth__login__cta() : m.auth__login__link_cta()}
          </Button>
          {options.password && options.emailLink ? (
            <Button type="button" variant="outline" disabled={busy} onClick={requestLink}>
              <MailIcon />
              {m.auth__login__link_instead()}
            </Button>
          ) : null}
        </form>
      ) : (
        <FormMessage error={failure} />
      )}
      {!withEmail && !options.google ? (
        <p className="text-muted-foreground">{m.auth__login__none()}</p>
      ) : null}
      {options.signUp ? (
        <p className="flex items-baseline gap-2 text-sm">
          {m.auth__login__sign_up_prompt()}
          <TextLink to="/app/auth/sign-up">{m.auth__login__sign_up_action()}</TextLink>
        </p>
      ) : null}
    </AuthLayout>
  )
}
