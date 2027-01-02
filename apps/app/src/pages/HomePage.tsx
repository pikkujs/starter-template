import { Link } from '@tanstack/react-router'
import { Button } from '@project/blocks/ui/button'
import { asI18n, m, useLocale } from '@/i18n/messages'
import { appHref } from '@/pikku/env.gen'
import { signOut } from '@/pikku/auth.gen'
import greetings from './home-greetings.json'
import logo from './home-logo.svg'

/**
 * PLACEHOLDER, shown until the app has a screen of its own. It is not a design to follow: delete all of it, with
 * `home-greetings.json` and `home-logo.svg`, and take no layout, colour or wording from it.
 */
export const HomePage = ({ signedIn = false }: { signedIn?: boolean }) => {
  useLocale()
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-8 p-6 text-center">
      <img src={logo} alt="" className="size-16" />
      <h1 className="text-3xl font-semibold text-balance">{m.home__title()}</h1>
      <ul className="flex flex-col gap-2 text-muted-foreground">
        {greetings.map(({ lang, dir, text }) => (
          <li key={lang} lang={lang} dir={dir}>
            {asI18n(text)}
          </li>
        ))}
      </ul>
      {signedIn ? (
        <Button
          variant="outline"
          onClick={() => {
            void signOut().finally(() => {
              window.location.href = appHref('/')
            })
          }}
        >
          {m.home__sign_out()}
        </Button>
      ) : (
        <Button asChild variant="outline">
          <Link to="/app/auth/login">{m.auth__login__cta()}</Link>
        </Button>
      )}
    </main>
  )
}
