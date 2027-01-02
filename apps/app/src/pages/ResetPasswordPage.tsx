import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import { Button } from '@project/blocks/ui/button'
import { m, useLocale } from '@/i18n/messages'
import { AuthLayout } from '@/components/AuthLayout'
import { FormField } from '@/components/FormField'
import { FormMessage } from '@/components/FormMessage'
import { onFormSubmit } from '@/lib/form'
import { RESET_TOKEN_INVALID, resetPassword } from '@/pikku/auth.gen'

/** Where the link in the reset email lands, with `?token=`, or `?error=` when the link is no longer good. */
export const ResetPasswordPage = ({ token, error }: { token?: string; error?: string }) => {
  useLocale()
  const [mismatch, setMismatch] = useState(false)
  const reset = useMutation({
    mutationFn: (password: string) => resetPassword(password, token ?? ''),
  })

  if (reset.isSuccess) {
    return (
      <AuthLayout title={m.auth__reset__success()}>
        <Button asChild>
          <Link to="/app/auth/login">{m.auth__login__cta()}</Link>
        </Button>
      </AuthLayout>
    )
  }
  const expired = Boolean(error) || reset.error?.message === RESET_TOKEN_INVALID
  if (!token || expired) {
    return (
      <AuthLayout
        title={m.auth__reset__title()}
        description={expired ? m.auth__reset__invalid_token() : m.auth__reset__missing_token()}
      >
        <Button asChild>
          <Link to="/app/auth/forgot-password">{m.auth__reset__request_cta()}</Link>
        </Button>
      </AuthLayout>
    )
  }
  return (
    <AuthLayout
      title={m.auth__reset__title()}
      description={m.auth__reset__description({ name: m.app__name() })}
    >
      <form
        className="flex flex-col gap-5"
        onSubmit={onFormSubmit<'password' | 'confirm'>(({ password, confirm }) => {
          setMismatch(password !== confirm)
          if (password === confirm) reset.mutate(password)
        })}
      >
        <FormField
          name="password"
          type="password"
          label={m.auth__reset__password_label()}
          hint={m.common__password_hint()}
          autoComplete="new-password"
          minLength={8}
          required
        />
        <FormField
          name="confirm"
          type="password"
          label={m.auth__reset__confirm_label()}
          autoComplete="new-password"
          required
        />
        <FormMessage
          error={
            mismatch ? m.auth__reset__mismatch() : reset.isError ? m.auth__reset__error() : null
          }
        />
        <Button type="submit" disabled={reset.isPending}>
          {m.auth__reset__cta()}
        </Button>
      </form>
    </AuthLayout>
  )
}
