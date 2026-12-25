import { defineSecret } from '#pikku/secrets'
import { z } from 'zod'

export const SetupCodeSchema = z.string()

defineSecret({
  name: 'setupCode',
  displayName: 'Setup code',
  description:
    'Typed once by the person who creates the first account of a deployed app, which makes them its admin. At least 16 characters, with a letter in it: `openssl rand -hex 16`. Not used under `pikku dev`, and not needed once an account exists.',
  secretId: 'SETUP_CODE',
  schema: SetupCodeSchema,
  optional: true,
})
