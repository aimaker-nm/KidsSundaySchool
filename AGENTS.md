# AGENTS.md

Instructions for AI coding agents working in this repo. Human-facing docs are in [README.md](README.md).

## What this is

**The Growing Disciples** (thegrowingdisciples.com): a kids' Sunday-school curriculum platform for churches.
"Little Disciples" is only the name of the curriculum book; never use it as the brand name.

Roles: super admins (own the curriculum, all have equal powers), church admins, teachers, and parents
(no account; a per-student magic link). Each church has a subdomain `https://<slug>.thegrowingdisciples.com`.

## Layout

| Path | What | Runs on |
|---|---|---|
| `apps/api` | Hono API (`src/routes/*`, `src/middleware/auth.ts`, `src/lib/*`) | Cloudflare Worker `kss-api` |
| `apps/web` | Next.js 15 app router, `output: "export"` (static) | Cloudflare Pages `kids-sunday-school` |
| `apps/wildcard` | Proxy for `*.thegrowingdisciples.com` → Pages / API | Cloudflare Worker |
| `apps/video` | Remotion weekly lesson videos (see its README) | local only |
| `packages/db` | D1 SQL helpers (`src/index.ts`) and migrations | — |
| `packages/types` | Shared types for the child/parent endpoints | — |
| `design/` | Brand kit, option boards, layout mockups | — |

Database: Cloudflare **D1** `kss-db`. R2 bucket `kss-videos` (binding `VIDEOS`) holds uploaded lesson videos only.
A lesson has one video in `lessons.youtube_url`: a YouTube link or `upload:<key>`. Always read it through `videoFields` (`apps/api/src/lib/video.ts`).

## Commands

```sh
npm test                                   # all workspaces; API tests run real workerd + D1 with migrations
npx tsc --noEmit -p apps/api               # API typecheck (includes tests)
cd apps/web && npx tsc --noEmit            # web typecheck
cd apps/web && npx next build              # needs NEXT_PUBLIC_API_URL (apps/web/.env.local); fails loudly without it
cd apps/api && npx wrangler deploy --dry-run
cd apps/api && npx wrangler d1 migrations apply kss-db --local
```

Before calling work done: API typecheck, `npm test`, web typecheck, and `next build` must all pass.

## Rules

- **Tenant isolation lives in the DB helpers.** Every query on church data takes `churchId` (or a class/teacher scope)
  in `packages/db/src/index.ts`. Never scope only in the route. Cross-church access returns 404.
- **Deletes must clear dependents** (completions, attendance, password_reset_tokens, `students.teacher_id`) in one `db.batch`.
  Production has a legacy schema with `students.teacher_id NOT NULL REFERENCES teachers` and no cascades; see
  `packages/db/migrations/README.md` → prod-vs-fresh differences. Don't rely on `ON DELETE` behaviour.
- **Schema changes = a new numbered migration** in `packages/db/migrations/`. Never edit an applied migration.
  Make data migrations idempotent. Production baseline: `packages/db/baseline/prod_reconcile.sql`.
- **Emailed links** are built with `appUrl(env, slug)` from `APP_BASE_URL`. Never from `Origin`/`Host`.
- **Passwords:** `apps/api/src/lib/password.ts` only (PBKDF2, min 8 chars). Don't add another hasher.
- **Auth:** JWTs are checked for signature, expiry, and that the account still exists with the same role.
  401 `{"error":"Session expired"}` makes the web app log out.
- **Child endpoints** (`routes/magic-link.ts`) return only the student's own whitelisted fields, camelCase.
  Never expose parent email, ids, or magic tokens to the child or teacher views.
- **Web is a static export.** No server components that fetch, no API routes, no `useSearchParams` without Suspense.
  Lesson pages read week/age from `window.location`; `public/_redirects` rewrites unknown weeks to the week-1 shell.
- **Styling:** use the brand tokens (`ld-*` Tailwind colours, `font-display`/`font-body`, `rounded-ld`, `shadow-ld`)
  and components in `apps/web/src/components`. Rules in [design/brand-kit.md](design/brand-kit.md).
  Age tints: 0-4 orange, 5-9 green, 10-12 blue, 13-19 pink.
- **Tests:** add a regression test in `apps/api/test` for every API bug fix or new route
  (helpers in `test/helpers.ts` build fixtures through the public API).

## Deploys and production

- Never deploy, apply remote migrations, run `wrangler d1 ... --remote`, set secrets, or push to git
  without the owner's explicit go-ahead for that specific action.
- Deploy from a clean export of a commit, not the working tree:
  `git archive <sha> | tar -x -C <tmp>`, symlink `node_modules`, then
  `wrangler deploy` (apps/api) and
  `NEXT_PUBLIC_API_URL=https://api.thegrowingdisciples.com npx next build && npx wrangler pages deploy out --project-name kids-sunday-school --branch main` (apps/web).
- Secrets (`wrangler secret put`): `JWT_SECRET`, `BREVO_API_KEY`, `SETUP_SECRET`. Local: `apps/api/.dev.vars` (see `.dev.vars.example`).
- Super admin password reset: `cd apps/api && node scripts/reset-superadmin-password.mjs <email>` (run by the owner).
- Use only `@example.com` addresses when testing against production.

## Content

Lesson text is curriculum. Don't invent or rewrite Bible teaching without the owner asking.
Weeks 1 and 3 workbook sections (`0003_workbook_content.sql`) were AI-drafted and are pending the owner's review.
