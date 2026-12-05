import { convert } from 'html-to-text'
import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as invitation from './invitation.js'
import * as magicLink from './magic-link.js'
import { locales } from './paraglide/runtime.js'
import * as receipt from './receipt.js'
import * as resetPassword from './reset-password.js'
import type {
  EmailLocale,
  EmailName,
  EmailTemplateRef,
  EmailTemplates,
  RenderedEmail,
} from './types.js'
import * as welcome from './welcome.js'

export { samples } from './samples.js'
export type * from './types.js'

type Entry<N extends EmailName> = {
  body: (data: EmailTemplates[N], locale: EmailLocale) => ReactElement
  subject: (locale: EmailLocale, data: EmailTemplates[N]) => string
}

const templates: { [N in EmailName]: Entry<N> } = {
  'magic-link': {
    body: (data, locale) => createElement(magicLink.MagicLink, { ...data, locale }),
    subject: magicLink.subject,
  },
  'reset-password': {
    body: (data, locale) => createElement(resetPassword.ResetPassword, { ...data, locale }),
    subject: resetPassword.subject,
  },
  invitation: {
    body: (data, locale) => createElement(invitation.Invitation, { ...data, locale }),
    subject: invitation.subject,
  },
  receipt: {
    body: (data, locale) => createElement(receipt.Receipt, { ...data, locale }),
    subject: receipt.subject,
  },
  welcome: {
    body: (data, locale) => createElement(welcome.Welcome, { ...data, locale }),
    subject: welcome.subject,
  },
}

const DOCTYPE =
  '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">'

const toText = (html: string): string =>
  convert(html, {
    wordwrap: false,
    selectors: [
      ...['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map((selector) => ({
        selector,
        options: { uppercase: false },
      })),
      // keeps a row's cells apart in the plain text
      { selector: 'table[data-text=columns]', format: 'dataTable' },
      { selector: 'img', format: 'skip' },
      { selector: '[data-skip-in-text=true]', format: 'skip' },
      { selector: 'a', options: { linkBrackets: false } },
    ],
  })

export const renderEmail = <N extends EmailName>({
  name,
  locale = 'en',
  data,
}: EmailTemplateRef<N>): RenderedEmail => {
  if (!Object.hasOwn(templates, name)) {
    throw new Error(`Unknown email template: ${name}`)
  }
  if (!(locales satisfies readonly EmailLocale[]).includes(locale)) {
    throw new Error(`Unknown email locale: ${locale}`)
  }
  const { body, subject }: Entry<N> = templates[name]
  const html = DOCTYPE + renderToStaticMarkup(body(data, locale))
  return { subject: subject(locale, data), html, text: toText(html) }
}
