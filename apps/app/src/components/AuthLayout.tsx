import type { ReactNode } from 'react'
import type { I18nString } from '@pikku/react'
import { useLocale } from '@/i18n/messages'

type AuthLayoutProps = { title: I18nString; description?: I18nString; children?: ReactNode }

/** What every signed-out screen sits in. Plain on purpose: restyle it here once the app has a look. */
export const AuthLayout = ({ title, description, children }: AuthLayoutProps) => {
  useLocale()
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-sm flex-col justify-center gap-6 p-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {description ? <p className="text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </main>
  )
}
