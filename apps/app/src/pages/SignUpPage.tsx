import { useNavigate } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import { m, useLocale } from '@/i18n/messages'
import { AuthLayout } from '@/components/AuthLayout'
import { NewAccountForm, type NewAccount } from '@/components/NewAccountForm'
import { TextLink } from '@/components/TextLink'
import { EMAIL_IN_USE, registerWithPassword } from '@/pikku/auth.gen'

/** Reachable only while `src/auth.ts` lets anyone sign up. */
export const SignUpPage = () => {
  useLocale()
  const navigate = useNavigate()
  const register = useMutation({
    mutationFn: ({ name, email, password }: NewAccount) =>
      registerWithPassword(email, password, { name }),
    onSuccess: () => navigate({ to: '/app' }),
  })
  const error = register.isError
    ? register.error.message === EMAIL_IN_USE
      ? m.auth__sign_up__email_in_use()
      : m.auth__sign_up__error()
    : null
  return (
    <AuthLayout title={m.auth__sign_up__title()} description={m.auth__sign_up__description()}>
      <NewAccountForm
        busy={register.isPending}
        error={error}
        onCreate={(account) => register.mutate(account)}
      />
      <TextLink to="/app/auth/login">{m.auth__forgot__footer_action()}</TextLink>
    </AuthLayout>
  )
}
