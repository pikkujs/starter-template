import { useNavigate } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import { m, useLocale } from '@/i18n/messages'
import { AuthLayout } from '@/components/AuthLayout'
import { FormField } from '@/components/FormField'
import { NewAccountForm, type NewAccount } from '@/components/NewAccountForm'
import type { SignInOptions } from '@/lib/sign-in-options'
import { signInWithPassword } from '@/pikku/auth.gen'
import { rpc } from '@/pikku/rpc.gen'

const failure = (error: Error | null) => {
  if (!error) return null
  if (error.message.includes('SETUP_CODE_WRONG')) return m.auth__setup__code_wrong()
  if (error.message.includes('FIRST_ACCOUNT_EXISTS')) return m.auth__setup__exists()
  return m.auth__setup__error()
}

export const SetupPage = ({ options }: { options: SignInOptions }) => {
  useLocale()
  const navigate = useNavigate()
  const create = useMutation({
    mutationFn: async (account: NewAccount) => {
      await rpc().invoke('createFirstAccount', account)
      await signInWithPassword(account.email, account.password)
    },
    onSuccess: () => navigate({ to: '/app' }),
  })

  if (options.firstAccount === 'unconfigured') {
    return (
      <AuthLayout
        title={m.auth__setup__closed_title()}
        description={m.auth__setup__closed_description()}
      />
    )
  }
  return (
    <AuthLayout
      title={m.auth__setup__title()}
      description={
        options.signUp ? m.auth__setup__description_open() : m.auth__setup__description()
      }
    >
      <NewAccountForm
        busy={create.isPending}
        error={failure(create.error)}
        onCreate={(account) => create.mutate(account)}
      >
        {options.firstAccount === 'code' ? (
          <FormField
            name="setupCode"
            type="password"
            label={m.auth__setup__code_label()}
            hint={m.auth__setup__code_hint()}
            autoComplete="off"
            required
          />
        ) : null}
      </NewAccountForm>
    </AuthLayout>
  )
}
