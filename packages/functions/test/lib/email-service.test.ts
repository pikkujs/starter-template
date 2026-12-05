import assert from 'node:assert'
import { describe, test } from 'node:test'
import type { EmailService, SendEmailInput } from '@pikku/core/services'
import {
  GeneratedTemplateEmailService,
  type ProjectEmailInput,
} from '../../src/lib/email-service.js'

const sent: SendEmailInput[] = []
const delegate: EmailService = {
  send: async (input) => {
    sent.push(input)
    return {}
  },
}
const emailService = new GeneratedTemplateEmailService({ delegate })

type Accepted<Template> = { to: string; template: Template } extends ProjectEmailInput
  ? true
  : false

void describe('GeneratedTemplateEmailService', () => {
  void test('renders a template into a subject, html and text', async () => {
    await emailService.send({
      to: 'someone@example.invalid',
      template: {
        name: 'reset-password',
        data: { email: 'someone@example.invalid', resetUrl: 'https://example.invalid/reset' },
      },
    })
    const message = sent.at(-1)!
    assert.equal(message.template, undefined)
    assert.equal(message.subject, 'Reset your Pikku Starter password')
    assert.equal(message.headers?.['x-pikku-email-template'], 'reset-password')
    assert.match(
      message.html!,
      /href="https:\/\/example\.invalid\/reset"[^>]*style="[^"]*background-color:#/,
    )
    assert.doesNotMatch(message.html!, /class=/)
    assert.match(message.text!, /^Reset your password$/m)
    assert.match(message.text!, /Choose a new password https:\/\/example\.invalid\/reset/)
  })

  const invitationsAndReceipts: ProjectEmailInput[] = [
    {
      to: 'someone@example.invalid',
      template: {
        name: 'invitation',
        data: {
          inviteUrl: 'https://example.invalid/invite',
          organizationName: 'Northwind',
          inviterName: 'Ada',
        },
      },
    },
    {
      to: 'someone@example.invalid',
      template: {
        name: 'receipt',
        data: {
          itemName: 'Pro plan',
          amount: '$29.00',
          date: '5 December',
          receiptUrl: 'https://example.invalid/receipt',
        },
      },
    },
    {
      to: 'someone@example.invalid',
      template: {
        name: 'welcome',
        data: { name: 'Grace', dashboardUrl: 'https://example.invalid/app' },
      },
    },
  ]
  const expected = [
    ['Ada invited you to join Northwind', /Accept invitation https:\/\/example\.invalid\/invite/],
    [
      'Your Pikku Starter receipt',
      /Pro plan +\$29\.00\s+Date +5 December\s+View receipt https:\/\/example\.invalid\/receipt/,
    ],
    [
      'Welcome to Pikku Starter',
      /Welcome, Grace[\s\S]*Open Pikku Starter https:\/\/example\.invalid\/app/,
    ],
  ] as const

  for (const [index, [subject, body]] of expected.entries()) {
    void test(`renders "${subject}"`, async () => {
      await emailService.send(invitationsAndReceipts[index]!)
      const message = sent.at(-1)!
      assert.equal(message.subject, subject)
      assert.match(message.text!, body)
      assert.doesNotMatch(message.html!, /class=|undefined|\{[a-zA-Z]+\}/)
    })
  }

  void test('lets the caller set the subject', async () => {
    await emailService.send({
      to: 'someone@example.invalid',
      subject: 'You are invited',
      template: {
        name: 'magic-link',
        data: { email: 'someone@example.invalid', signInUrl: 'https://example.invalid/in' },
      },
    })
    assert.equal(sent.at(-1)!.subject, 'You are invited')
  })

  void test('refuses a template that does not exist', async () => {
    const wrongName: Accepted<{ name: 'nope'; data: Record<string, never> }> = false
    const wrongData: Accepted<{ name: 'magic-link'; data: { email: string; resetUrl: string } }> =
      false
    const right: Accepted<{ name: 'magic-link'; data: { email: string; signInUrl: string } }> = true
    assert.deepEqual([wrongName, wrongData, right], [false, false, true])
    await assert.rejects(
      emailService.send({
        to: 'someone@example.invalid',
        template: JSON.parse('{"name":"nope","data":{}}'),
      }),
      /Unknown email template: nope/,
    )
  })
})
