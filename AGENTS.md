# Frontend rules

- UI is Tailwind v4 over shadcn components in `packages/blocks/src/ui`. Use the component for the job;
  add a missing one from `apps/app` with `bunx shadcn@latest add <name>`, then make it lint-clean (strings through `m.*()`, flow-relative classes).
- Every colour, radius and font comes from `packages/theme/theme.css` tokens. Change the look with
  the preset files in `packages/theme/themes` (they name the Google Fonts to load), never by editing `theme.css` or adding literals.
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
The template ships no migrations: commit the `db/sqlite` files `db generate` writes. After code starts using a new
service, run it again, since it only writes tables for the services the project reaches.
Dev needs a restart after adding a function.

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
  `bun run dev` builds the emails, keeps a watch build of `packages/emails` running (components, message files, theme:
  `bun run emails:watch`) and starts `pikku dev`. When the runtime's `emailService` is the logging one,
  `src/lib/built-emails.ts` imports the built file again when it changed, so an edit shows on the next send, without a
  restart. After a change, `bun run emails:build` makes sure the build is current. `bun run emails:build`, `tsc` and
  `build` build it too. The build inlines `@pikku/react-email` and its `react-email` components into `dist`, so only
  `react` and `react-dom` are installed in production, and a deployed app keeps the plain static import: never import
  `node:fs` in the email service.

## Routing

Three fixed slots: `/api` (the API, Better Auth under `/api/auth/*`), `/app` (every signed-in screen,
`app.orders.$orderId.tsx` style files under `apps/app/src/routes`) and `/` (the marketing page; the starter
redirects to `/app`). The `app.tsx` layout gates everything nested under it with `beforeLoad`; auth screens use the
non-nested `app_.auth.login.tsx` form so they stay outside the gate. A route file with children is a layout and must
render `<Outlet />`; put a list in `app.orders.index.tsx`.

## Navigation and the phone

`useNavItems()` in `src/components/layout/nav.tsx` is the one place navigation is defined; add a screen there and it
shows in the desktop sidebar (`NavList`) and in the phone's bottom bar (`MobileTabBar`), both mounted by `AppShell`.

## Virtual users

`packages/functions/src/definitions/virtual-users.ts` declares the people. Replace the shipped `visitor` placeholder in four edits:
the `defineVirtualUsers` call, `pikku.config.json` (`scenarios` virtual users), and the two shipped scenarios
(`test/scenarios/every-page-loads`, `signed-in-virtual-user-reaches-the-app`), which name `virtualUsers.visitor` literally
(`sed -i '' 's/virtual-users.visitor/virtual-users.<id>/g' packages/functions/test/scenarios/*.ts`).

## Scenarios

Inline zod schemas on functions must be exported consts (PKU489). Local virtual user sign-in grants no virtual user roles; a
scoped RPC 403s until the role row exists (see the pikku-scenario skill).
