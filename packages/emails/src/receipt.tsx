import { Button, Column, Heading, Row, Section, Text } from '@pikku/react-email'
import { appName } from './brand.js'
import { Layout } from './layout.js'
import { m } from './paraglide/messages.js'
import type { EmailLocale, EmailTemplates } from './types.js'

type Props = EmailTemplates['receipt'] & { locale: EmailLocale }

export const subject = (locale: EmailLocale) => m.receipt_subject({ appName }, { locale })

export const Receipt = ({ itemName, amount, date, receiptUrl, locale }: Props) => (
  <Layout locale={locale} preview={m.receipt_preview({}, { locale })}>
    <Heading className="m-0 mb-4 text-[28px] leading-8 text-foreground">
      {m.receipt_heading({}, { locale })}
    </Heading>
    <Text className="m-0 mb-6 text-base leading-7 text-muted-foreground">
      {m.receipt_intro({}, { locale })}
    </Text>
    <Section className="mb-6">
      <Row data-text="columns">
        <Column className="border-0 border-t border-solid border-border py-3 text-[15px] text-foreground">
          {itemName}
        </Column>
        <Column className="border-0 border-t border-solid border-border py-3 text-right text-[15px] font-bold text-foreground">
          {amount}
        </Column>
      </Row>
      <Row data-text="columns">
        <Column className="border-0 border-t border-solid border-border py-3 text-[13px] text-muted-foreground">
          {m.receipt_date_label({}, { locale })}
        </Column>
        <Column className="border-0 border-t border-solid border-border py-3 text-right text-[13px] text-muted-foreground">
          {date}
        </Column>
      </Row>
    </Section>
    <Button
      href={receiptUrl}
      className="rounded-lg bg-primary px-6 py-3 font-bold text-primary-foreground"
    >
      {m.receipt_cta({}, { locale })}
    </Button>
  </Layout>
)
