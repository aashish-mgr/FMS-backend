# FMS-backend

Multi-tenant finance management API for the FMS project. The API uses a shared
PostgreSQL schema with row-level `tenantId` isolation, JWT access tokens, and
database-backed refresh tokens stored in an HttpOnly cookie.

## API documentation

- Swagger UI: `http://localhost:3000/api-docs`
- Raw OpenAPI JSON: `http://localhost:3000/api-docs.json`
- Validate the spec and check it against the Express routes:

```bash
npm run docs:validate
```

The static OpenAPI document lives in `src/config/openapi`. It covers every
Express operation, including bearer authentication, the refresh-token cookie,
RBAC permission notes, request bodies, success/error responses, report binary
formats, and attachment upload, list, download, and delete operations.

## Development

```bash
npm install
npx prisma migrate dev
npm run dev
```

`npm run dev` runs the TypeScript entry point with nodemon.

## Production

```bash
npm install
npm run build
npx prisma migrate deploy
npm start
```

`npm run build` regenerates the Prisma client and compiles the server to `dist/`.
`npm start` runs the compiled `dist/server.js`. Use `npx prisma migrate deploy`
in production rather than `prisma migrate dev`. The `prisma` CLI is a runtime
dependency so the migration command works on hosts that install only production
dependencies.

Migrations use `DIRECT_URL`, while the running API uses `DATABASE_URL`. With
Supabase, keep `DATABASE_URL` on the transaction pooler (port 6543) and set
`DIRECT_URL` to the direct/session connection (port 5432); the transaction
pooler can hang migrations.

Health checks are available at `GET /health`. The endpoint returns `200` when
the API can reach PostgreSQL and `503` otherwise; it is registered before the
rate limiter so probes do not consume API quota.

## Cookies, CORS, and email

- `FRONTEND_URL` must be the exact public frontend origin. It is used for CORS
  and for invitation, password reset, and email verification links.
- Refresh-token cookies default to `SameSite=Strict` and `Secure` in production.
  For cross-site frontend/backend deployments set `COOKIE_SAME_SITE=none` and
  `COOKIE_SECURE=true` (HTTPS is required). `COOKIE_DOMAIN` is optional and only
  needed when sharing a parent domain.
- SMTP is optional. When `SMTP_HOST` is unset, invitation creation still
  succeeds and returns the accept link, but password reset, email verification,
  and invitation emails are not delivered. The server logs a warning in
  production when SMTP is missing.

## Attachments and storage

Attachments are stored through a provider selected by `STORAGE_PROVIDER`:

- `cloudinary` (recommended for production): files are uploaded as private
  authenticated assets under `CLOUDINARY_FOLDER/<tenantId>/<entityType>`. The
  API returns a short-lived signed download URL through
  `GET /api/<entityType>/<entityId>/attachments/<attachmentId>/download`.
- `local`: development fallback that writes to `LOCAL_UPLOAD_PATH`.

Cloudinary requires `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and
`CLOUDINARY_API_SECRET` when selected. The API key must have **Create/Upload**
permission; a key that only allows read/management requests will be rejected by
Cloudinary with `Request forbidden due to missing permissions (actions=["create"])`.

Attachment endpoints require the `attachment:read`, `attachment:create`, or
`attachment:delete` permission. Uploaded files are limited to PDF, JPG, JPEG,
and PNG, with a 10 MB default per-file limit and up to 10 files per request.
