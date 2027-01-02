import { useMutation } from '@tanstack/react-query'
import { Button } from '@project/blocks/ui/button'
import { m, useLocale } from '@/i18n/messages'
import { AuthLayout } from '@/components/AuthLayout'
import { FormField } from '@/components/FormField'
import { FormMessage } from '@/components/FormMessage'
import { TextLink } from '@/components/TextLink'
import { onFormSubmit } from '@/lib/form'
import { requestPasswordReset } from '@/pikku/auth.gen'

export const ForgotPasswordPage = () => {
  useLocale()
  const request = useMutation({ mutationFn: requestPasswordReset })
  const back = <TextLink to="/app/auth/login">{m.auth__forgot__footer_action()}</TextLink>

  if (request.isSuccess) {
    return (
      <AuthLayout
        title={m.auth__forgot__sent_title()}
        description={m.auth__forgot__sent_description({ email: request.variables })}
      >
        {back}
      </AuthLayout>
    )
  }
  return (
    <AuthLayout title={m.auth__forgot__title()} description={m.auth__forgot__description()}>
      <form
        className="flex flex-col gap-5"
        onSubmit={onFormSubmit<'email'>(({ email }) => request.mutate(email))}
      >
        <FormField
          name="email"
          type="email"
          label={m.common__email()}
          autoComplete="email"
          placeholder={m.common__email_placeholder()}
          required
        />
        <FormMessage error={request.isError ? m.auth__forgot__error() : null} />
        <Button type="submit" disabled={request.isPending}>
          {m.auth__forgot__cta()}
        </Button>
      </form>
      {back}
    </AuthLayout>
  )
}
