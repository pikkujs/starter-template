import { pikkuConfig } from '#pikku/setup'

// The config is built before any service exists, so the port and host cannot
// come from the `variables` service here.
export const createConfig = pikkuConfig(async () => ({
  // oxlint-disable-next-line no-restricted-properties
  port: parseInt(process.env.API_PORT || '4003', 10),
  // oxlint-disable-next-line no-restricted-properties
  hostname: process.env.HOST || '0.0.0.0',
  // Read by `pikku db` too. Without it, both use the development database Pikku keeps for the project.
  // oxlint-disable-next-line no-restricted-properties
  postgresUrl: process.env.DATABASE_URL,
}))
