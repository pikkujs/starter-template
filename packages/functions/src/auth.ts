import { betterAuth } from 'better-auth'
import { magicLink } from 'better-auth/plugins'
import { VIRTUAL_USER_SIGN_IN_OPT_IN_ENV, pikkuVirtualUser, pikkuBan } from '@pikku/better-auth'
import { pikkuBetterAuth } from '#pikku/auth'
import { databaseType } from './lib/database-type.js'
import { sessionCookieCacheMaxAge } from './lib/session-cookie.js'
import { virtualUserList } from '#pikku/scenarios/pikku-virtual-users.gen.js'

/**
 * Better Auth configuration — email + password sign-in.
 *
 * `pikkuBetterAuth` has no side effects: the pikku CLI statically inspects this single
 * exported `auth` const and generates the catch-all `/api/auth/**` HTTP wiring,
 * the session-bridge middleware, and a `defineSecret` for `BETTER_AUTH_SECRET` (and
 * one per social provider, if you add any) — so the auth routes and secret
 * requirements flow through normal inspection into the deploy manifest.
 *
 * The factory runs once when singleton services are built, pulling the secret
 * (and the database) off the injected `services`; the resolved instance is then
 * available to every function as `services.auth`. Better Auth is given the app's
 * own kysely: the CamelCasePlugin maps Better Auth's camelCase field names onto
 * the snake_case columns `pikku db generate` writes for it, keeping the whole DB
 * on one naming convention. The sign-in screens read this config through
 * `getSignInOptions`, so turning a method on or off here is the whole change: AGENTS.md, "Sign-in options".
 */
// The factory receives the FULL singleton services (emailService, logger, …) —
// destructure whatever you need, e.g. `{ kysely, secrets, emailService }` to wire
// sendResetPassword/verification emails. It runs lazily after all services exist,
// so never re-construct a service here or reach for a dynamic import.
export const auth = pikkuBetterAuth(
  async ({ kysely, secrets, variables, emailService, logger, scopeService }) => {
    // `.reveal()` at the sink, not earlier: getSecret hands back a nominal
    // SecretValue that no concretely-typed parameter accepts, so every disclosure
    // is one greppable call. Better Auth wants the raw string, and this is where
    // it stops being a secret in the type system.
    const BETTER_AUTH_SECRET = (await secrets.getSecret('BETTER_AUTH_SECRET')).reveal()
    // Optional: the public half of the virtual user key pair. Unset refuses sign-in
    // from outside the app; the gate below still decides whether the route is open.
    const VIRTUAL_USER_VERIFY_KEY = await variables.get('VIRTUAL_USER_VERIFY_KEY')
    // The scenario opt-in, read through `variables` rather than left to
    // process.env: the host pushes it as a binding on every non-production stage,
    // and a Worker has no populated environment for the plugin to find it in.
    const ALLOW_VIRTUAL_USER_SIGN_IN = await variables.get(VIRTUAL_USER_SIGN_IN_OPT_IN_ENV)

    // How long the signed session cookie is trusted, in seconds. Declared (with its
    // default and the reasoning) in lib/session-cookie.ts, because the number is a
    // policy decision an operator may want to change per stage.
    const SESSION_COOKIE_CACHE_MAX_AGE = await sessionCookieCacheMaxAge(variables, logger)

    // Named before it is returned: returned directly, TypeScript 7.1 loses the types of the callbacks and plugin endpoints.
    const instance = betterAuth({
      secret: BETTER_AUTH_SECRET,
      database: { db: kysely, type: databaseType(kysely) },
      emailAndPassword: {
        enabled: true,
        // Invite-only: closes /api/auth/sign-up/email so nobody can self-register.
        // Accounts come from admin:createUser (which writes through the internal
        // adapter, so it is unaffected) and the magic-link invite below. Password
        // sign-in and reset for existing users are unchanged.
        disableSignUp: true,
        // Without this, `requestPasswordReset` succeeds on the client and silently
        // sends nothing — the "Forgot password?" flow looks wired and dead-ends.
        // Better Auth builds `url` from its baseURL + the client's redirectTo, so
        // the app only supplies the message. Errors are logged, never swallowed:
        // a reset the user never receives must be visible in the logs.
        sendResetPassword: async ({ user, url }) => {
          await emailService.send({
            to: user.email,
            subject: 'Reset your password',
            text: `Choose a new password for ${user.email}:\n\n${url}\n\nThis link expires in 1 hour. If you did not ask for a reset, you can safely ignore this email.`,
          })
        },
      },
      // Stateless session: CLI splits out betterAuthStatelessSession so non-auth
      // units verify the signed cookie instead of bundling better-auth. pikku #737.
      //
      // `maxAge` is NOT optional here, whatever better-auth's own docs imply. In a
      // normal better-auth app session_data is a cache in front of the database,
      // rewritten on every /api/auth/get-session, so its 300s default never shows.
      // Under the stateless middleware that cookie is the ONLY thing that
      // authenticates a request — no database behind it — and the app calls no
      // /api/auth/* route in normal use, so nothing rewrote it. The default
      // therefore signed everyone out five minutes after they logged in, while
      // their session_token was still good for a week.
      //
      // The value, its default of one day, and what it costs to change are all in
      // lib/session-cookie.ts. It is not how long a user stays signed in:
      // @pikku/better-auth/client (session-refresh) re-mints the cookie while the app is
      // open and heals an expired one, so someone using the app is never signed
      // out, and each refresh is the moment a ban lands.
      session: {
        cookieCache: { enabled: true, maxAge: SESSION_COOKIE_CACHE_MAX_AGE },
      },
      advanced: { database: { generateId: 'uuid' } },
      // Scenario virtual users: synthetic users (user.virtualUser = true) signed in by pikkuScenario via
      // POST /api/auth/sign-in/virtual-user { email, secret }. Never signs in real users.
      //
      // ban(): the enforcement half of better-auth's admin() plugin — the
      // banned/banReason/banExpires columns and the
      // session hook that refuses a banned user a session. It makes no
      // authorization decision: who may ban is decided by the `admin:users:ban`
      // scope on the RPC. Listing, banning and "view as" are @pikku/addon-admin's
      // scoped RPCs (src/addons/admin.addon.ts), which is what the console's Users
      // tab calls — administering an app is ordinary application behaviour and
      // must not depend on better-auth's `role` column.
      //
      plugins: [
        // Email sign-in links, and — with `disableSignUp: true` — the invite
        // flow. THE FLAG IS THE WHOLE SEMANTIC:
        //
        //   disableSignUp: true  (shipped)  a link only ever signs in an email
        //                                   that ALREADY has a user row, so
        //                                   sending one IS the invitation:
        //                                   create the user with no password
        //                                   (admin:createUser takes none), grant
        //                                   their roles, mail them a link. An
        //                                   unknown address is refused with
        //                                   `new_user_signup_disabled`.
        //
        //   disableSignUp: false            a link to an unknown address CREATES
        //                                   the user and signs them in. That is
        //                                   passwordless public sign-up, not an
        //                                   invite — flip it only if anyone may
        //                                   join, and reword the magic-link email
        //                                   accordingly.
        //
        // Either way the click sets emailVerified, so acceptance doubles as
        // verification. Seven days because an invite sits in an inbox until
        // someone gets round to it; the plugin's own default is five minutes,
        // which is right for a sign-in link and useless for an invitation.
        magicLink({
          disableSignUp: true,
          expiresIn: 60 * 60 * 24 * 7,
          storeToken: 'hashed',
          sendMagicLink: async ({ email, url }) => {
            await emailService.send({
              to: email,
              subject: 'Your sign-in link',
              text: `Use this link to sign in as ${email}. No password needed:\n\n${url}\n\nThis link expires in 7 days and can only be used once. If you were not expecting it, you can safely ignore this email.`,
            })
          },
        }),
        pikkuVirtualUser({
          verifyKey: VIRTUAL_USER_VERIFY_KEY,
          allowSignIn: ALLOW_VIRTUAL_USER_SIGN_IN,
          // Under `pikku dev` each virtual user sign-in also grants the roles it declares; without it they sign in with none.
          scopeService,
          virtualUserSignIn: {
            virtualUsers: virtualUserList,
          },
        }),
        pikkuBan(),
      ],
    })
    return instance
  },
)
