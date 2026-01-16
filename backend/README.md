 # Stonica Backend
 
NestJS + Prisma backend for Stonica.
 
## Quick links
 
- Deep architecture + database schema: `../docs/backend.md`
- Prisma schema: `prisma/schema.prisma`
 
## What this backend does
 
- Multi-tenant API (tenant = `Company`) with strict scoping
- JWT auth (access + refresh) with session rotation/revocation
- Tiles, inventory, projects, estimation runs, reservations
- Quotation PDF generation + upload to S3-compatible storage (optional)
- SaaS plans + usage counters + admin/superadmin endpoints
 
## Requirements
 
- Node.js
- Postgres (or use Docker Compose)
 
## Run (Docker)
 
From the repo root:
 
```bash
docker compose up --build
```
 
Services:
 
- Postgres: `localhost:5433`
- Backend API: `localhost:3000`
 
## Run (local)
 
From `backend/`:
 
1) Create env file:
 
```bash
cp .env.example .env
```
 
2) Install deps:
 
```bash
npm install
```
 
3) Generate Prisma client + run migrations:
 
```bash
npm run prisma:generate
npm run prisma:migrate:dev
```
 
4) Start dev server:
 
```bash
npm run start:dev
```
 
## Environment variables
 
See `.env.example` for the full list. Validation rules live in `src/config/env.ts`.
 
Required:
 
- `DATABASE_URL`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
 
Common:
 
- `PORT` (default 3000)
- `JWT_ACCESS_TTL_SECONDS`
- `JWT_REFRESH_TTL_SECONDS`
 
Optional:
 
- `SUPERADMIN_API_KEY` (only for superadmin endpoints)
- `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `S3_BUCKET`, `S3_ENDPOINT` (only if using S3 uploads)
 
## Useful scripts
 
- `npm run start:dev`
- `npm run build` / `npm run start:prod`
- `npm run prisma:generate`
- `npm run prisma:migrate:dev`
- `npm run prisma:migrate:deploy`
- `npm run test` / `npm run test:e2e`
 
## Troubleshooting
 
- **JWT secrets too short**
  - Use 32+ char secrets.
- **Prisma can’t connect**
  - Verify Postgres is reachable and `DATABASE_URL` is correct.
- **403 due to company scoping**
  - Ensure the request is authenticated and the tenant context matches the data being accessed.