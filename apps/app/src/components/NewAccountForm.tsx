import type { ReactNode } from 'react'
import type { I18nString } from '@pikku/react'
import { Button } from '@project/blocks/ui/button'
import { m } from '@/i18n/messages'
import { onFormSubmit } from '@/lib/form'
import { FormField } from './FormField'
import { FormMessage } from './FormMessage'

export type NewAccount = { name: string; email: string; password: string; setupCode?: string }

/** Name, email and password, for the first account and for open sign-up. `children` adds fields. */
export const NewAccountForm = ({
  busy,
  error,
  onCreate,
  children,
}: {
  busy: boolean
  error: I18nString | null
  onCreate: (account: NewAccount) => void
  children?: ReactNode
}) => {
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={onFormSubmit<keyof NewAccount>((values) => onCreate(values))}
    >
      <FormField name="name" label={m.common__name()} autoComplete="name" required />
      <FormField
        name="email"
        type="email"
        label={m.common__email()}
        autoComplete="email"
        placeholder={m.common__email_placeholder()}
        required
      />
      <FormField
        name="password"
        type="password"
        label={m.common__password()}
        hint={m.common__password_hint()}
        autoComplete="new-password"
        minLength={8}
        required
      />
      {children}
      <FormMessage error={error} />
      <Button type="submit" disabled={busy}>
        {m.auth__sign_up__cta()}
      </Button>
    </form>
  )
}
