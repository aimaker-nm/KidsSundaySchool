# The Growing Disciples

Kids Sunday-school curriculum platform at [thegrowingdisciples.com](https://thegrowingdisciples.com).
A church registers, gets its own subdomain (`https://<slug>.thegrowingdisciples.com`), adds classes,
teachers and students, and parents open their child's weekly lesson (teaching, video, workbook)
through a magic link, no password. Teachers mark attendance and lesson completion; church admins
see reports; super admins (all with equal powers) own the curriculum (weeks and per-age-group lessons).

Brand: "Sunrise Storybook" — see [`design/brand-kit.md`](design/brand-kit.md).

## Architecture

```
                 https://thegrowingdisciples.com          https://<slug>.thegrowingdisciples.com
                 (Pages custom domain)                    https://api.thegrowingdisciples.com
                          │                                          │
                          │                                 kss-wildcard Worker (apps/wildcard)
                          │                                 route *.thegrowingdisciples.com
                          │                                          │
                          │                     api.* ───────────────┼──────────────► kss-api Worker (apps/api)
                          ▼                                          ▼                 Hono, JWT, Brevo email
              Cloudflare Pages "kids-sunday-school"  ◄── everything else                    │
              static export of apps/web (Next 15)                                           ▼
              (kids-sunday-school.pages.dev)                                        D1 "kss-db" (SQLite)
                          │                                                         packages/db/migrations
                          └── browser calls NEXT_PUBLIC_API_URL directly (CORS) ───────────►┘
```

| Path | What it is |
| --- | --- |
| `apps/web` | Next 15 app, `output: "export"` (pure static). Deployed to Cloudflare Pages project **kids-sunday-school**. Talks to the API from the browser using `NEXT_PUBLIC_API_URL` (baked in at build time). `public/_redirects` rewrites `/<slug>/dashboard` and any `/lesson/<week>/<age>` to the prebuilt shells. |
| `apps/api` | Hono app on Cloudflare Workers (`kss-api`). Routes: `/auth`, `/teacher`, `/child`, `/lesson`, `/admin`, `/superadmin`. Binding `DB` → D1 `kss-db`. |
| `apps/wildcard` | Tiny proxy Worker (`kss-wildcard`) bound to `*.thegrowingdisciples.com` (route set in the dashboard). `api.` → `API_HOST`, every other subdomain → `PAGES_HOST` with `X-Forwarded-Host` set; `www.` → 301 to the apex. Hosts are `[vars]` in its `wrangler.toml`. |
| `apps/video` | Remotion pipeline that renders the weekly lesson videos from D1 rows. See [`apps/video/README.md`](apps/video/README.md). |
| `packages/db` | D1 query layer (`src/index.ts`) and the migrations (`migrations/`, applied by wrangler). `baseline/prod_reconcile.sql` and `legacy/` are for the one-time production baseline only. |
| `packages/types` | Shared TypeScript types for the parent/child (`/child`) API surface and workbook JSON. |
| `design/` | Brand kit, brand options and layout mockups (reference only). |

npm workspaces; Node ≥ 20 (`.nvmrc` says 22).

### Subdomain model

* `thegrowingdisciples.com` — landing page + church registration, super admin at `/superadmin`.
* `<slug>.thegrowingdisciples.com` — a church's sign-in page and dashboard. The slug is generated from
  the church name at registration (`packages/db` `slugify`, suffixed if taken). The web app reads the slug
  from `window.location.hostname` (`apps/web/src/lib/subdomain.ts`); `www`, `api` and `admin` are reserved.
* `api.thegrowingdisciples.com` — the API, via the wildcard Worker. CORS allows the apex, any
  `https://<slug>.thegrowingdisciples.com`, and `http://localhost:3000`.
* Links in emails (magic links, password resets) are built from the API's `APP_BASE_URL` var plus the church
  slug, never from the request host.

### Roles

| Role | Where it lives | Can |
| --- | --- | --- |
| `superadmin` | `super_admins` table; created once via `POST /superadmin/setup` (needs `SETUP_SECRET`) | Edit weeks/lessons, list/delete churches, see pending password-reset requests |
| `admin` | `teachers.role = 'admin'`; created by church registration | Manage the church: classes (max 4), teachers, students, attendance, reports |
| `teacher` | `teachers.role = 'teacher'`; created by an admin and linked to one class | Their class roster, attendance, mark lesson completion, change own password |
| parent / child | no account; `students.magic_token` in the emailed link | `GET /child?token=…` and the lesson for the child's own age group only |

Sessions are HS256 JWTs (30 days) signed with `JWT_SECRET`; the browser stores the token in `localStorage`.

## Local development

```sh
npm install                         # once, from the repo root (installs all workspaces)

# API — Worker + local D1
cp apps/api/.dev.vars.example apps/api/.dev.vars     # fill in JWT_SECRET, BREVO_API_KEY, SETUP_SECRET
cd apps/api
npx wrangler d1 migrations apply kss-db --local      # create the local DB (schema + seed weeks/lessons)
npx wrangler dev                                     # http://localhost:8787

# Web — in a second terminal
cd apps/web
NEXT_PUBLIC_API_URL=http://localhost:8787 npx next dev   # http://localhost:3000
```

`apps/api/.dev.vars` is git-ignored and holds the three secrets for `wrangler dev`. `next dev` falls back
to `http://localhost:8787` when `NEXT_PUBLIC_API_URL` is unset (an `apps/web/.env.local` also works);
`next build` refuses to run without it.

First super admin (local): `curl -X POST localhost:8787/superadmin/setup -H 'X-Setup-Secret: <SETUP_SECRET>' -H 'Content-Type: application/json' -d '{"name":"…","email":"…","password":"…"}'`.
The endpoint is disabled once any super admin exists.

## Database (D1 `kss-db`)

Migrations live in `packages/db/migrations` (`0001_init.sql` schema, `0002` seed weeks 1-3 + 12 lessons,
`0003` workbook content). `apps/api/wrangler.toml` points at them via `migrations_dir`, so run from `apps/api`:

```sh
cd apps/api
npx wrangler d1 migrations list  kss-db --local     # or --remote
npx wrangler d1 migrations apply kss-db --local     # fresh local DB
npx wrangler d1 migrations apply kss-db --remote    # a brand-new remote DB, or pending migrations on a baselined one
```

**Production was built by hand before migrations existed.** Do not run `apply --remote` against it until it
has been baselined: follow [`packages/db/migrations/README.md`](packages/db/migrations/README.md) (back up,
check columns, run `baseline/prod_reconcile.sql`, verify `migrations list` reports nothing pending).
Add new migrations as `NNNN_description.sql`; never edit an applied file.

## Tests

```sh
npm test                    # root: runs every workspace's test script (currently apps/api)
cd apps/api && npm test     # vitest run
cd apps/api && npm run test:watch
```

The API tests (`apps/api/test/*.test.ts`) run the real Hono app inside workerd via
`@cloudflare/vitest-pool-workers`, against a real D1 database with `packages/db/migrations` applied
(`vitest.config.mts` + `test/setup.ts`). Each test gets isolated storage, so tests never leak into each
other. Outbound email to Brevo is intercepted with `fetchMock`. Covered: register/login/JWT, expired and
forged tokens, rate limiting, CORS, super-admin setup gating, tenant isolation across every admin route,
church-scoped reports, the parent magic-link surface, and teacher completion/attendance.

## Deploy

All three deploys are manual (`wrangler`); CI (`.github/workflows/ci.yml`) only typechecks, tests and builds.

```sh
# API Worker (kss-api)
cd apps/api && npx wrangler deploy

# Web (Cloudflare Pages project "kids-sunday-school" — thegrowingdisciples.com + kids-sunday-school.pages.dev)
cd apps/web
NEXT_PUBLIC_API_URL=https://api.thegrowingdisciples.com npx next build
npx wrangler pages deploy out --project-name kids-sunday-school

# Wildcard proxy Worker (kss-wildcard)
cd apps/wildcard && npx wrangler deploy
```

The Pages project name and its domains (`kids-sunday-school.pages.dev`, `thegrowingdisciples.com`) are what
`npx wrangler pages project list` reports for this account. The `*.thegrowingdisciples.com` route for the
wildcard Worker and the Pages custom domain are configured in the Cloudflare dashboard, not in the repo.

### Secrets and vars

Set from `apps/api` with `npx wrangler secret put <NAME>`; locally they come from `apps/api/.dev.vars`.

| Name | Used by | Purpose |
| --- | --- | --- |
| `JWT_SECRET` | api (secret) | HMAC key for session tokens |
| `BREVO_API_KEY` | api (secret) | Transactional email (magic links, password resets) via Brevo |
| `SETUP_SECRET` | api (secret) | Required by `POST /superadmin/setup`; the endpoint is refused without it |
| `APP_BASE_URL` | api (`[vars]`) | Base URL for links in emails (`https://thegrowingdisciples.com`) |
| `PAGES_HOST`, `API_HOST` | wildcard (`[vars]`) | Upstreams the proxy forwards to |
| `NEXT_PUBLIC_API_URL` | web (build-time env) | API origin baked into the static export |

The video pipeline has its own env (TTS keys) — see `apps/video/README.md`.

## Useful commands

| Command | Where | Does |
| --- | --- | --- |
| `npx tsc --noEmit -p apps/api` | root | Typecheck API + tests |
| `npx tsc --noEmit` | `apps/web` | Typecheck web |
| `npx wrangler deploy --dry-run` | `apps/api`, `apps/wildcard` | Bundle + validate a Worker without deploying |
| `npm run dev` / `npm run build` | root | Run the script in every workspace that has it |
