import type { Kysely } from 'kysely'
import type { SecretService } from '@pikku/core/services'
import type { DB } from '#pikku/db/schema.gen.js'

/** Short enough to guess is the same as no code, so anything shorter keeps setup closed. */
export const MIN_SETUP_CODE_LENGTH = 16

/**
 * Where the app stands on its first account:
 * - `closed`: someone has an account already.
 * - `open`: nobody does, and this is `pikku dev`, so no code is asked for.
 * - `code`: nobody does, and the form asks for the setup code.
 * - `unconfigured`: nobody does and no usable SETUP_CODE is set, so nobody can claim the app.
 */
export type FirstAccountState = 'closed' | 'open' | 'code' | 'unconfigured'

const digest = async (value: string) =>
  new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value.trim())))

/** Decides who may create the app's first account, which becomes its admin. */
export class FirstAccountService {
  constructor(
    private readonly kysely: Kysely<DB>,
    private readonly secrets: Pick<SecretService, 'hasSecret' | 'getSecret'>,
    private readonly isPikkuDev: boolean,
  ) {}

  async state(): Promise<FirstAccountState> {
    if (await this.hasPeople()) return 'closed'
    if (await this.setupCode()) return 'code'
    return this.isPikkuDev ? 'open' : 'unconfigured'
  }

  /** Compares digests, so the time taken says nothing about how much of the code was right. */
  async acceptsCode(given: string | undefined): Promise<boolean> {
    const expected = await this.setupCode()
    if (!expected || !given) return false
    const [a, b] = await Promise.all([digest(given), digest(expected)])
    return a.reduce((difference, byte, index) => difference | (byte ^ (b[index] ?? 0)), 0) === 0
  }

  /** True for one caller only: the row's primary key decides between two who ask at the same moment. */
  async claim(): Promise<boolean> {
    const claimed = await this.kysely
      .insertInto('firstAccountClaim')
      .values({ id: 1, claimedAt: new Date().toISOString() })
      .onConflict((conflict) => conflict.doNothing())
      .returning('id')
      .executeTakeFirst()
    return claimed !== undefined
  }

  async release(): Promise<void> {
    await this.kysely.deleteFrom('firstAccountClaim').where('id', '=', 1).execute()
  }

  /** Virtual users are the scenarios' test accounts, not people. */
  private async hasPeople(): Promise<boolean> {
    const person = await this.kysely
      .selectFrom('user')
      .select('id')
      .where((eb) => eb.or([eb('virtualUser', 'is', null), eb('virtualUser', '=', 0)]))
      .limit(1)
      .executeTakeFirst()
    return person !== undefined
  }

  private async setupCode(): Promise<string | undefined> {
    if (!(await this.secrets.hasSecret('SETUP_CODE'))) return undefined
    // A secret made only of digits comes back as a number, whatever the type says.
    const code: unknown = (await this.secrets.getSecret('SETUP_CODE')).reveal()
    if (typeof code !== 'string') return undefined
    const trimmed = code.trim()
    return trimmed.length >= MIN_SETUP_CODE_LENGTH ? trimmed : undefined
  }
}
