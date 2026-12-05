import { ActionEmail } from './action-email.js'
import { appName } from './brand.js'
import { m } from './paraglide/messages.js'
import type { EmailLocale, EmailTemplates } from './types.js'

type Props = EmailTemplates['magic-link'] & { locale: EmailLocale }

export const subject = (locale: EmailLocale) => m.magic_link_subject({ appName }, { locale })

export const MagicLink = ({ email, signInUrl, locale }: Props) => (
  <ActionEmail
    locale={locale}
    preview={m.magic_link_preview({}, { locale })}
    heading={m.magic_link_heading({ appName }, { locale })}
    intro={m.magic_link_intro({ email }, { locale })}
    action={m.magic_link_cta({}, { locale })}
    url={signInUrl}
    fallback={m.magic_link_fallback({}, { locale })}
    expiry={m.magic_link_expiry({}, { locale })}
  />
)
