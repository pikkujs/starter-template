import assert from 'node:assert'
import { after, describe, test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'
import { LocalSecretService, LocalVariablesService } from '@pikku/core/services'
import { CamelCasePlugin, Kysely, PGliteDialect, sql } from 'kysely'
import type { DB } from '#pikku/db/schema.gen.js'
import { FirstAccountService } from '../../src/services/first-account-service.js'

const CODE = 'a-code-of-enough-length'

const pglite = new PGlite()
const kysely = new Kysely<DB>({
  dialect: new PGliteDialect({ pglite }),
  plugins: [new CamelCasePlugin()],
})

after(() => kysely.destroy())

// Only the columns the service reads; the real tables are `pikku db generate`'s.
async function setup(env: Record<string, string>, isPikkuDev = false) {
  await sql`drop table if exists "user", first_account_claim`.execute(kysely)
  await sql`create table "user" ("id" text primary key, "virtual_user" boolean)`.execute(kysely)
  await sql`create table first_account_claim ("id" integer primary key, "claimed_at" timestamptz not null default now())`.execute(
    kysely,
  )
  const secrets = new LocalSecretService(new LocalVariablesService(env))
  return { service: new FirstAccountService(kysely, secrets, isPikkuDev) }
}

void describe('FirstAccountService', () => {
  void test('a deployed app without a setup code cannot be claimed', async () => {
    const { service } = await setup({})
    assert.equal(await service.state(), 'unconfigured')
    assert.equal(await service.acceptsCode(''), false)
  })

  void test('a setup code that is too short counts as none', async () => {
    const { service } = await setup({ SETUP_CODE: 'short' })
    assert.equal(await service.state(), 'unconfigured')
    assert.equal(await service.acceptsCode('short'), false)
  })

  void test('a deployed app asks for its setup code', async () => {
    const { service } = await setup({ SETUP_CODE: CODE })
    assert.equal(await service.state(), 'code')
    assert.equal(await service.acceptsCode(CODE), true)
    assert.equal(await service.acceptsCode(`${CODE}x`), false)
    assert.equal(await service.acceptsCode(undefined), false)
  })

  void test('`pikku dev` needs no code, but uses one that is set', async () => {
    assert.equal(await (await setup({}, true)).service.state(), 'open')
    assert.equal(await (await setup({ SETUP_CODE: CODE }, true)).service.state(), 'code')
  })

  void test('a setup code of digits alone is refused rather than rounded', async () => {
    const { service } = await setup({ SETUP_CODE: '12345678901234567890' })
    assert.equal(await service.state(), 'unconfigured')
  })

  void test('a virtual user leaves setup open, a person closes it', async () => {
    const { service } = await setup({ SETUP_CODE: CODE })
    await sql`insert into "user" values ('robot', true)`.execute(kysely)
    assert.equal(await service.state(), 'code')
    await sql`insert into "user" values ('person', null)`.execute(kysely)
    assert.equal(await service.state(), 'closed')
  })

  void test('only one of two simultaneous claims wins, and a release reopens it', async () => {
    const { service } = await setup({ SETUP_CODE: CODE })
    const claims = await Promise.all([service.claim(), service.claim()])
    assert.equal(claims.filter(Boolean).length, 1)
    await service.release()
    assert.equal(await service.claim(), true)
  })
})
