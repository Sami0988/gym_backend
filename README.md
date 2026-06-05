# Gym Management System — Backend

NestJS + PostgreSQL + Drizzle ORM API for gym operations: members, plans, payments, attendance, staff, inventory, reports, MFA-protected auth, and a multi-channel notification system.

## Tech stack

- **Runtime**: Node.js 22, TypeScript 5.9
- **Framework**: NestJS 11 (Express adapter)
- **DB**: PostgreSQL 16, Drizzle ORM 0.45
- **Auth**: JWT (access + refresh) with token-family reuse detection, TOTP MFA, bcrypt-hashed refresh tokens, MFA recovery codes
- **Storage**: Cloudinary (members, staff, gym logo)
- **Mail**: Nodemailer (SMTP, optional — falls back to console log)
- **Scheduling**: `@nestjs/schedule` (auto-expiry, expiry reminders, birthdays)
- **Rate limiting**: `@nestjs/throttler` (5/min on auth, 100/min default)
- **API docs**: Swagger at `/api/docs`
- **Health**: `GET /health` and `GET /health/detailed`

## Quick start

```bash
# 1. Install deps
pnpm install

# 2. Copy env template and fill secrets
cp .env.example .env
#   - DATABASE_URL (Postgres)
#   - JWT_ACCESS_SECRET, JWT_REFRESH_SECRET (long random strings)
#   - QR_SECRET (long random string)
#   - CLOUDINARY_* (get from cloudinary.com)
#   - SMTP_* (optional; set SMTP_ENABLED=true to send real email)

# 3. Push schema and seed
pnpm db:push
pnpm db:seed

# 4. Run
pnpm start:dev
```

Open:
- API: `http://localhost:4040` (or whatever PORT is in `.env`)
- Swagger: `http://localhost:4040/api/docs`
- Health: `http://localhost:4040/health/detailed`

## Default admin (created by seeder)

- Email: `admin@gym.local` (override with `SEED_ADMIN_EMAIL`)
- Password: `ChangeMe!2026` (override with `SEED_ADMIN_PASSWORD`)
- MFA is **not** pre-enabled. On first login the API returns `mfaSetupRequired: true`. Follow the in-message flow to enable TOTP.

## Scripts

| Command | Purpose |
|---|---|
| `pnpm start:dev` | Run with hot reload |
| `pnpm build` | Compile to `dist/` |
| `pnpm start:prod` | Run compiled build |
| `pnpm lint` | ESLint |
| `pnpm db:push` | Push schema changes to DB (no migration files) |
| `pnpm db:generate` | Generate a new SQL migration from schema |
| `pnpm db:migrate` | Apply pending migrations |
| `pnpm db:seed` | Idempotent seed (admin + 4 default plans + gym profile) |
| `pnpm db:studio` | Open Drizzle Studio |

## Architecture

```
src/
├── main.ts                     # bootstrap, helmet, CORS allowlist, DB ping, version header
├── app.module.ts               # root module, throttler, schedule
├── config/app.config.ts        # typed env config (validated at boot)
├── common/
│   ├── filters/                # global exception filter
│   ├── mail/                   # nodemailer wrapper (global)
│   ├── middleware/             # X-API-Version header
│   ├── pipes/                  # SanitizePipe (class-sanitizer)
│   └── storage/                # Cloudinary + multer (global)
├── database/
│   ├── schema/                 # 11 Drizzle tables, all with deletedAt
│   ├── migrations/             # SQL migrations
│   ├── seed.ts
│   └── providers/
└── modules/
    ├── auth/                   # login, MFA setup/verify/recover, refresh, reuse detection
    ├── members/                # CRUD + QR (HMAC-signed) + photo upload
    ├── payments/               # transactional payment recording + member expiry
    ├── attendance/             # check-in via QR, check-out, inside-now
    ├── staff/                  # CRUD + photo + check-in + salary
    ├── membership-plans/       # plans CRUD
    ├── inventory/              # equipment + maintenance
    ├── notifications/          # log + email (mail merge via MailService)
    ├── reports/                # aggregations + CSV export
    ├── gym-profile/            # gym info + logo
    └── health/                 # /health, /health/detailed
```

## Security features

- **MFA required for admin** on first login (`mfaSetupRequired` response).
- **Refresh token reuse detection** via token-family UUID — mismatch revokes all sessions.
- **MFA recovery codes** — 10 one-time codes generated on enable, bcrypt-hashed, consumed on use.
- **Per-user rate limit** on auth (5 req/min) and global (100 req/min).
- **CORS allowlist** from `CORS_ORIGINS` env.
- **Boot-time DB ping** — process exits if Postgres is unreachable.
- **Soft delete** (`deleted_at`) on every table, filtered out of all reads.
- **DB transactions** for any multi-write operation (payments).
- **HMAC-signed QR codes** with constant-time comparison + 1-year expiry.
- **Image upload constraints**: jpg/png/webp only, 2 MB max.
- **Input sanitization** via `class-sanitizer` before validation.

## Environment variables

See `.env.example`. Required: `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `QR_SECRET`. Everything else has a default.

## API versioning

Every response includes `X-API-Version` header. Override with `APP_VERSION`.
