import { ActionEmail } from './action-email.js'
import { appName } from './brand.js'
import { m } from './paraglide/messages.js'
import type { EmailLocale, EmailTemplates } from './types.js'

type Data = EmailTemplates['invitation']
type Props = Data & { locale: EmailLocale }

export const subject = (locale: EmailLocale, { inviterName, organizationName }: Data) =>
  m.invitation_subject({ inviterName, organizationName }, { locale })

export const Invitation = ({ inviteUrl, organizationName, inviterName, locale }: Props) => (
  <ActionEmail
    locale={locale}
    preview={m.invitation_preview({ organizationName, appName }, { locale })}
    heading={m.invitation_heading({}, { locale })}
    intro={m.invitation_intro({ inviterName, organizationName, appName }, { locale })}
    action={m.invitation_cta({}, { locale })}
    url={inviteUrl}
    fallback={m.invitation_fallback({}, { locale })}
    expiry={m.invitation_expiry({}, { locale })}
  />
)
