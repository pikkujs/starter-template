import assert from 'node:assert'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import { LocalSecretService, LocalVariablesService } from '@pikku/core/services'
import { createBunSqliteKysely } from '@pikku/kysely-bun-sqlite'
import { sql } from 'kysely'
import type { DB } from '#pikku/db/schema.gen.js'
import { FirstAccountService } from '../../src/services/first-account-service.js'

const CODE = 'a-code-of-enough-length'

const migration = readFileSync(
  new URL('../../../../db/sqlite/0011-first-account.sql', import.meta.url),
  'utf8',
)

async function setup(env: Record<string, string>, isPikkuDev = false) {
  const kysely = createBunSqliteKysely<DB>({ filename: ':memory:' })
  await sql`create table "user" ("id" text primary key, "virtual_user" integer)`.execute(kysely)
  await sql.raw(migration).execute(kysely)
  const secrets = new LocalSecretService(new LocalVariablesService(env))
  return {
    kysely,
    service: new FirstAccountService(kysely, secrets, isPikkuDev),
  }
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
    const { kysely, service } = await setup({ SETUP_CODE: CODE })
    await sql`insert into "user" values ('robot', 1)`.execute(kysely)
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
