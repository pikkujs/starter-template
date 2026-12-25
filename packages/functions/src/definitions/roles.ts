import { defineSystemRole } from '#pikku/scopes'

/**
 * The roles this app ships with. `admin` goes to whoever creates the first account.
 * Add the app's own roles here, with the scopes its functions check.
 */
defineSystemRole({
  admin: {
    displayName: 'Admin',
    description: 'Manages the app and who can use it',
    scopes: ['admin'],
  },
})
