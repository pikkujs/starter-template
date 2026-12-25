# Frontend rules

- UI is Tailwind v4 over shadcn components in `packages/blocks/src/ui`. Use the component for the job;
  add a missing one from `apps/app` with `bunx shadcn@latest add <name>`, then make it lint-clean (strings through `m.*()`, flow-relative classes).
- Every colour, radius and font comes from `packages/theme/theme.css` tokens. Change the look with
  the preset files in `packages/theme/themes` (they name the Google Fonts to load), never by editing `theme.css` or adding literals.
  After editing one by hand run `bun run theme`, which writes `theme.css` again.
- After any UI change run `bun run lint` in `apps/app` and fix every error. `@shadcn/lint` names what to use
  instead; do not add disable comments.
- User-visible strings go through `m.*()` from `@/i18n/messages`; `react/jsx-no-literals` enforces it.
- Layout classes are flow-relative (`ms-*`, `pe-*`, `start-*`, `text-start`) so RTL works.

## Checks before you stop

Run these and fix every failure; they are the rules, there is no other rulebook.

- `pikku all`, then `bun run tsc` in `apps/app`. Fix every error; never say the checks pass while `tsc` fails.
- `bun run lint` in `apps/app` (shadcn rules, and `react/jsx-no-literals` for strings that skipped `m.*()`).
- `pikku i18n list`: no locale is missing a key or has anything left to translate (`pikku i18n sync` adds missing keys).
- `pikku validate`.

## First run

`bun install` (the `bunfig.toml` pins the hoisted linker; the isolated one installs two copies of vite and every
page 404s silently), then `bun run emails:build` (nothing builds the emails on install, so a production install needs no dev tools), `pikku all`, `pikku db generate`, `pikku db migrate`, then `bun run dev`.
The dev server and a standalone build sign content URLs with the `PIKKU_CONTENT_SIGNING_KEY` secret and stop without it.
Studio provides it. Running outside Studio, put your own random value in `.env` (`openssl rand -hex 32`) and keep it.
In your own project, commit the `db/postgres` (or `db/sqlite`) files `db generate` writes. After code starts using a
new service, run it again, since it only writes tables for the services the project reaches.
Dev needs a restart after adding a function.

## Database

Postgres by default. In development it is embedded (`.pikku-runtime/dev-postgres`): nothing to install or start. A
standalone build opens `DATABASE_URL`.

To use SQLite instead, run `bun run db:use sqlite`, then `pikku all`, `pikku db generate` and `pikku db migrate`. No code
changes: it asks the connection which engine it speaks (`databaseType`). Choose at the start. Once there are migrations
the command wants `--start-over`, which deletes them and moves no data, so ask the person first if the app has any.

Hard rules, enforced by `bun run db:check` (part of `bun run lint`, so CI fails on them):

- Tables are declared in `db/tables.ts`, never created in a migration written by hand.
- One engine: `db.engine` in `pikku.config.json` and the only engine folder under `db/` agree.
- The starter template itself commits no migrations. A project made from it commits its own.

## Sign-in options

`packages/functions/src/auth.ts` decides how people sign in. `getSignInOptions` reads it and the screens follow, so do
not edit the login page to add or remove a method. Pick what the app needs:

- **Invitation only** (shipped): people are added from Studio's Users tab. Nothing to change.
- **Anyone can sign up**: set `emailAndPassword.disableSignUp` to `false`. The login page links to `/app/auth/sign-up`.
  Leave `magicLink`'s own `disableSignUp` on, unless a link sent to an unknown address should create an account too.
- **Google**: add the block below, set the `GOOGLE_OAUTH` secret (`{"clientId":"…","clientSecret":"…"}`) and register
  `<app URL>/api/auth/callback/google` with Google. Keep `disableSignUp: true` for an invitation-only app: an invited
  person follows their email link once, which verifies the address, and can use Google from then on. The button stays
  hidden until the secret is set.
- **No email link**: remove `magicLink()`. Invitations then only create the account, and the person sets a password
  through "Forgot your password?".
- **No password**: set `emailAndPassword.enabled` to `false`. The first account is created with a password, so create
  it before you turn passwords off.

```ts
const google = (await secrets.hasSecret('GOOGLE_OAUTH'))
  ? (await secrets.getSecret('GOOGLE_OAUTH'))?.reveal()
  : undefined
// in betterAuth({ … })
socialProviders: google ? { google: { ...google, disableSignUp: true } } : {},
```

Another provider also needs its button on `LoginPage.tsx`, next to Google's, and a field in `getSignInOptions`.

## The first account

While nobody has an account, every sign-in screen opens `/app/auth/setup`. Whoever completes it becomes the admin, and it
then closes for good. Under `pikku dev` it asks for nothing more. A deployed app asks for the `SETUP_CODE` secret
(`openssl rand -hex 16`) and stays closed until one is set, so a stranger cannot claim it. Tell the app's owner the code.

Build a standalone binary with `bun run build:standalone`: it passes in the role store that `pikku dev` supplies by itself. Without
that store the first account cannot be made an admin, so creating it is refused.

Roles are in `packages/functions/src/definitions/roles.ts`. Adding people and removing their access is done in Studio, so the
app has no screen for it.

## The welcome page

`HomePage.tsx` is a placeholder, shown at `/` and `/app`. It is not a design to follow. Delete it with the app's first
screen, at both addresses, and take no layout, colour or wording from it. The theme is neutral for the same reason: choose the
app's own. The sign-in screens are plain and share `AuthLayout`, so restyling that one file restyles them all. An app without
accounts can delete them.

The app's name is `app__name` in `apps/app/messages/en.json`, the titles in `apps/app/src/app-meta.ts` and `appName` in
`packages/emails/src/brand.ts`.

## Emails

Emails are React components in `packages/emails/src`, using the components `@pikku/react-email` re-exports from `react-email`, and ordinary `className`. Colours and
fonts come from `packages/theme/theme.css`; the build turns classes into inline styles, so a class must be a literal
string or a choice between two (no `cn()`, no `hover:` or `md:`). A component of your own that is given a `className`
must accept `style` and pass it on.

- `magic-link` and `reset-password` are sent by `src/auth.ts`. `invitation` (send it from Better Auth's
  `organization()` `sendInvitationEmail`), `welcome` (from `databaseHooks.user.create.after`) and `receipt` (after a
  successful charge, `amount` preformatted) are ready to send and nothing sends them yet. Delete the ones the app has
  no use for, with their messages.
- A new email is a name and its data in `src/types.ts`, a component with its `subject`, an entry in `src/index.ts`
  and made-up data in `src/samples.ts`, which is what it is previewed with.
  `emailService.send` only accepts those names, with that data.
- Wording lives in `packages/emails/messages/<locale>.json` and is called with the locale: `m.key({}, { locale })`.
  Never call `setLocale`. A new language also goes in `project.inlang/settings.json` and `EmailLocale`.
- The app's name in emails is `src/brand.ts`.
- `services.ts` wraps whatever `emailService` the runtime passes in: that one only delivers. `pikku dev` passes one that
  logs and sends nothing.
- The app always renders the built `packages/emails/dist/index.js`, in dev too, so what is sent is what ships.
  `bun run dev` is `pikku dev`, which builds the emails and builds them again when a component, a message file or the theme
  changes. When the runtime's `emailService` is the logging one,
  `src/lib/built-emails.ts` imports the built file again when it changed, so an edit shows on the next send, without a
  restart. After a change, `bun run emails:build` makes sure the build is current. `bun run emails:build`, `tsc` and
  `build` build it too. The build inlines `@pikku/react-email` and its `react-email` components into `dist`, so only
  `react` and `react-dom` are installed in production, and a deployed app keeps the plain static import: never import
  `node:fs` in the email service.

## Routing

Three fixed slots: `/api` (the API, Better Auth under `/api/auth/*`), `/app` (every signed-in screen,
`app.orders.$orderId.tsx` style files under `apps/app/src/routes`) and `/` (public: a
landing page, or a redirect to `/app` for an app that has none). The `app.tsx` layout gates everything nested under it with `beforeLoad`; auth screens use the
non-nested `app_.auth.login.tsx` form so they stay outside the gate. A route file with children is a layout and must
render `<Outlet />`; put a list in `app.orders.index.tsx`.

## Virtual users

`packages/functions/src/definitions/virtual-users.ts` declares the people. Replace the shipped `visitor` placeholder in four edits:
the `defineVirtualUsers` call, `pikku.config.json` (`scenarios` virtual users), and the two shipped scenarios
(`test/scenarios/every-page-loads`, `signed-in-virtual-user-reaches-the-app`), which name `virtualUsers.visitor` literally
(`sed -i '' 's/virtual-users.visitor/virtual-users.<id>/g' packages/functions/test/scenarios/*.ts`).

## Scenarios

Inline zod schemas on functions must be exported consts (PKU489). Under `pikku dev` a virtual user signs in with
the roles it declares; anywhere else a scoped RPC 403s until the role is granted (see the pikku-scenario skill).
