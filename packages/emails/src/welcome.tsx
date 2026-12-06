import { Button, Heading, Text } from '@pikku/react-email'
import { appName } from './brand.js'
import { Layout } from './layout.js'
import { m } from './paraglide/messages.js'
import type { EmailLocale, EmailTemplates } from './types.js'

type Props = EmailTemplates['welcome'] & { locale: EmailLocale }

export const subject = (locale: EmailLocale) => m.welcome_subject({ appName }, { locale })

export const Welcome = ({ name, dashboardUrl, locale }: Props) => (
  <Layout locale={locale} preview={m.welcome_preview({}, { locale })}>
    <Heading className="m-0 mb-4 text-[28px] leading-8 text-foreground">
      {m.welcome_heading({ name }, { locale })}
    </Heading>
    <Text className="m-0 mb-6 text-base leading-7 text-muted-foreground">
      {m.welcome_intro({ appName }, { locale })}
    </Text>
    <Button
      href={dashboardUrl}
      className="rounded-lg bg-primary px-6 py-3 font-bold text-primary-foreground"
    >
      {m.welcome_cta({ appName }, { locale })}
    </Button>
    <Text className="m-0 mt-6 text-sm leading-6 text-muted-foreground">
      {m.welcome_outro({}, { locale })}
    </Text>
  </Layout>
)
