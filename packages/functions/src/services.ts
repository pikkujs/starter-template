import { LocalEmailService, createInvocationAudit } from '@pikku/core/services'
import { KyselyScopeService, createAuditedKysely, type KyselyPikkuDB } from '@pikku/kysely'
import { pikkuServices, pikkuWireServices } from '#pikku/setup'
import { TypedSecretService } from '#pikku/secrets/pikku-secrets.gen.js'
import { TypedVariablesService } from '#pikku/variables/pikku-variables.gen.js'
import { resolveVirtualUserSignIn } from '@pikku/better-auth'
import type { Kysely } from 'kysely'
import { reloadingRender } from './lib/built-emails.js'
import { GeneratedTemplateEmailService } from './lib/email-service.js'
import { FirstAccountService } from './services/first-account-service.js'
import { declareFlagsTo } from './lib/declared-flag-source.js'
import type { DB } from '#pikku/db/schema.gen.js'

// A runtime that only logs (`pikku dev`) re-reads the built emails when the watch build rewrote them, so an edit shows
// on the next send without a restart. Anything else, a deployed stage included, renders the static import of the
// built package.
const emailRenderer = (injected: unknown) =>
  injected instanceof LocalEmailService ? reloadingRender() : undefined

export const createSingletonServices = pikkuServices(async (config, existingServices) => {
  const variables = new TypedVariablesService(existingServices.variables)
  const secrets = new TypedSecretService(existingServices.secrets)
  const { logger, schema, audit, featureFlags, virtualUserRunStore, virtualUserScheduleStore } =
    existingServices
  // What a runtime injects is the transport: `pikku dev` passes one that only
  // logs. This service renders the templates and hands it the result.
  const emailService = new GeneratedTemplateEmailService({
    delegate: existingServices?.emailService,
    render: await emailRenderer(existingServices?.emailService),
  })
  // kysely is injected by pikku dev (node:sqlite) or the CF Worker workflow (libsql).
  // The template never constructs its own dialect — dialects are cloud/runtime
  // concerns — so it must always be provided by the runtime.
  if (!existingServices?.kysely) {
    throw new Error('kysely service was not injected by the runtime (pikku dev / cloud)')
  }
  const kysely: Kysely<DB> = existingServices.kysely

  // Per-user credential store (wire.getCredential) — needed by addons imported
  // with --auth per-user/delegated. A deployed stage injects it: credentials are
  // sealed to the stage, and only its secrets Worker holds the key. There is no
  // fallback because there is no key to fall back to — the template used to
  // build a `KyselyCredentialService` from a `CREDENTIALS_KEY` secret, which was
  // the stage's own KEK handed to every unit. Outside a stage the app runs fine
  // and credential-using addon calls fail with a clear error from the addon's
  // wire services; wire your own `credentialService` here if you need one.
  const credentialService = existingServices?.credentialService

  // Who holds which role. `pikku dev` injects this; a standalone build does not, and without it nobody is an admin.
  const scopeService =
    existingServices.scopeService ??
    new KyselyScopeService(kysely as unknown as Kysely<KyselyPikkuDB>)

  if (featureFlags) declareFlagsTo(featureFlags)

  return {
    ...existingServices,
    config,
    variables,
    secrets,
    schema,
    logger,
    emailService,
    firstAccount: new FirstAccountService(
      kysely,
      existingServices.secrets,
      // Better Auth's own reading of "this process is `pikku dev`": never true in production.
      resolveVirtualUserSignIn().mayProvision,
    ),
    audit,
    featureFlags,
    kysely,
    scopeService,
    virtualUserRunStore,
    virtualUserScheduleStore,
    ...(credentialService ? { credentialService } : {}),
  }
})

export const createWireServices = pikkuWireServices(async (singletonServices, wire) => {
  if (!singletonServices.audit) {
    return {}
  }
  const auditLog = createInvocationAudit(singletonServices.audit, wire)
  // auditLog is ALWAYS injected, but `auditLog.write(...)` only PERSISTS when this
  // function set `audit: true` — createInvocationAudit gates on wire.audit, so
  // without it write() is a warn-only no-op (see @pikku/core audit-service.ts).
  // `auditLog.config` is set ONLY when audit: true is on, and when it is, ALSO wrap
  // kysely so every query is captured and the runner flushes the buffer on close.
  // Without audit: true, leave the plain kysely untouched — no per-query overhead.
  if (!auditLog.config) {
    return { auditLog }
  }
  return {
    auditLog,
    kysely: createAuditedKysely(singletonServices.kysely, { audit: auditLog }),
  }
})
