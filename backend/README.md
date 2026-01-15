 # Stonica Backend
 
 This folder contains the **NestJS + Prisma** backend for Stonica.
 
 ## What this backend does
 
 - **Multi-tenant API** (tenant = `Company`) with strict company scoping.
 - **Auth** (JWT access + refresh, session rotation/revocation).
 - **User management** (create staff, disable users, manage permissions).
 - **Tiles & inventory** management (tiles, sizes, pricing, stock, batches).
 - **Projects** (rooms, surfaces, openings, selected tiles).
 - **Estimation engine** (creates `EstimateRun` and immutable `Version` snapshots).
 - **Inventory reservations** with conflict/shortage detection.
 - **Quotation PDFs** generated from a version snapshot and uploaded to S3.
 - **SaaS plans & usage limits** (users/projects/AI/PDF/storage).
 - **Owner admin reports** (dashboard + reporting endpoints).
 - **Super Admin (Stonica HQ)** endpoints (company lifecycle + plan assignment).
 
 ---
 
 # Architecture / System design
 
 ## High-level module map
 
 The root `AppModule` wires these modules:
 
 - **Auth**: `src/auth/*`
 - **Security** (global guards): `src/security/security.module.ts`
 - **Billing** (SaaS plans + usage counters): `src/billing/*`
 - **Users**: `src/users/*`
 - **Admin** (owner dashboards/reports): `src/admin/*`
 - **Super Admin** (HQ operations): `src/superadmin/*`
 - **Request Context** (AsyncLocalStorage): `src/request-context/*`
 - **Prisma** (global db access + tenancy enforcement): `src/prisma/*`
 - **Tiles**: `src/tiles/*`
 - **Projects**: `src/projects/*`
 - **Estimates**: `src/estimates/*` (+ engine helpers under `src/estimates/engine/*`)
 - **Engine persistence** (controlled DB writes): `src/engine/*`
 - **Reservations**: `src/reservations/*`
 - **Quotations** (PDF + S3): `src/quotations/*`
 - **Health**: `src/health/*`
 
 ## Request lifecycle (important)
 
 - **`RequestContextMiddleware`** initializes a per-request context via `AsyncLocalStorage`.
 - **JWT auth** (`JwtStrategy`) validates access tokens and populates the request context with:
   - `companyId`, `userId`, `role`, `sessionId`
 - **Company scoping** is enforced by `CompanyScopeGuard`.
 - **Permissions** are enforced by a global `PermissionsGuard` registered in `SecurityModule`.
 - **SaaS limits** are enforced by a global `SaasLimitsGuard` registered in `SecurityModule`.
 - **PrismaService** enforces tenant scoping and blocks unsafe writes.
 
 ## Multi-tenancy model
 
 - Tenant is **`Company`**.
 - Most tables include a `companyId` column and are accessed through compound unique keys.
 - `PrismaService` prevents:
   - **Cross-company reads/writes**
   - **Cross-company `companyId` injection** (writes are forced to the current context `companyId`)
 
 ## Database “write protection” (immutable + engine-only writes)
 
 Some models are treated as **immutable** and/or **engine-write-only**:
 
 - `Version`
 - `EstimateRun`
 - `VersionPdf`
 - `AuditLog`
 
 Normal request handlers should not directly write these records.
 Instead they are written via `EnginePersistenceService`, which temporarily sets:
 
 - `requestContext.allowEngineWrites = true`
 
 This pattern makes it harder to accidentally mutate historical snapshots/audit trails.
 
 ## Estimation engine flow
 
 Endpoint:
 
 - `POST /estimates/run`
 
 Flow (simplified):
 
 - Load project graph (rooms → surfaces → openings → selected tiles)
 - Compute surface intelligence (net areas)
 - Compute wastage (pattern + overrides)
 - Validate inventory availability
 - Compute local costs
 - Apply risk assumptions
 - Compute confidence score
 - Persist outcome using `EnginePersistenceService`:
   - Success: create `Version` snapshot + `EstimateRun` + `AuditLog`
   - Failure: create failed `EstimateRun` + `AuditLog`
 
 Key files:
 
 - `src/estimates/estimates.controller.ts`
 - `src/estimates/estimates.service.ts`
 - `src/engine/engine-persistence.service.ts`
 
 ## Quotation PDF flow
 
 Endpoint:
 
 - `POST /quotations/version`
 
 Flow:
 
 - Load `Version` snapshot + company branding
 - Render PDF (PdfKit) using `PdfRendererService`
 - Upload to S3 using `S3StorageService`
 - Persist `VersionPdf` + `AuditLog` using `EnginePersistenceService`
 
 Key files:
 
 - `src/quotations/quotations.service.ts`
 - `src/quotations/services/pdf-renderer.service.ts`
 - `src/quotations/services/s3-storage.service.ts`
 
 ## Reservations (inventory locking)
 
 Endpoint:
 
 - `POST /reservations`
 
 Behavior:
 
 - Supports reserving by **tile size** and optionally by **tile batch**.
 - Computes effective availability as:
   - `effective = stock - activeReserved`
 - Returns **409 Conflict** with shortage details when stock is insufficient.
 
 Key files:
 
 - `src/reservations/reservations.service.ts`
 
 ---
 
 # API overview
 
 Base URL (local): `http://localhost:3000`
 
 - **Health**
   - `GET /health`
 - **Auth**
   - `POST /auth/register-company`
   - `POST /auth/login`
   - `POST /auth/refresh`
   - `POST /auth/logout`
 - **Users**
   - `GET /users` (requires `USERS_MANAGE`)
   - `POST /users` (requires `USERS_MANAGE`, enforces plan `MAX_USERS`)
   - `POST /users/:userId/disable` (requires `USERS_MANAGE`)
   - `POST /users/:userId/permissions` (requires `PERMISSIONS_MANAGE`)
 - **Tiles**
   - `GET /tiles`
   - `GET /tiles/:tileId`
   - `GET /tiles/:tileId/sizes`
   - `GET /tiles/sizes/:tileSizeId/batches`
   - `POST /tiles`
   - `POST /tiles/:tileId/sizes`
   - `POST /tiles/sizes/:tileSizeId/price`
   - `POST /tiles/sizes/:tileSizeId/stock`
   - `POST /tiles/sizes/:tileSizeId/batches`
   - `POST /tiles/batches/:tileBatchId/stock`
 - **Projects**
   - `GET /projects`
   - `GET /projects/:projectId`
   - `GET /projects/:projectId/versions`
   - `GET /projects/:projectId/versions/:versionCreatedAt`
   - `POST /projects`
   - `POST /projects/:projectId/rooms`
   - `POST /projects/rooms/:roomId/surfaces`
   - `GET /projects/surfaces/:surfaceId/openings`
   - `POST /projects/surfaces/:surfaceId/openings`
   - `POST /projects/surfaces/:surfaceId/tiles`
 - **Estimates**
   - `GET /estimates/project/:projectId`
   - `GET /estimates/:estimateRunId`
   - `POST /estimates/run`
 - **Reservations**
   - `POST /reservations`
   - `POST /reservations/:reservationId/release`
 - **Quotations**
   - `POST /quotations/version`
 - **Admin** (owner-only)
   - `GET /admin/dashboard`
   - `GET /admin/users`
   - `GET /admin/projects`
   - `GET /admin/estimates`
   - `GET /admin/tiles`
   - `GET /admin/stock`
   - `GET /admin/reports/sales?from=&to=`
   - `GET /admin/reports/tile-usage?from=&to=`
   - `GET /admin/reports/stock?from=&to=`
   - `GET /admin/reports/conversion?from=&to=`
 - **Super Admin (HQ)**
   - Requires header: `x-superadmin-key: <SUPERADMIN_API_KEY>`
   - `POST /superadmin/companies`
   - `GET /superadmin/companies`
   - `PATCH /superadmin/companies/:id/status`
   - `POST /superadmin/companies/:id/plan`
   - `GET /superadmin/usage?periodStart=<ISO>`
 
 ---
 
 # Data model (Prisma)
 
 Prisma schema:
 
 - `prisma/schema.prisma`
 
 Key entities:
 
 - **Tenant / identity**: `Company`, `User`, `UserSession`, `UserPermission`
 - **Catalog & inventory**: `Tile`, `TileSize`, `TilePrice`, `Stock`, `TileBatch`, `TileBatchStock`
 - **Projects**: `Project`, `Room`, `Surface`, `SurfaceOpening`, `ProjectTile`, `ProjectCost`
 - **Engine outputs**: `Version`, `EstimateRun`, `VersionPdf`, `AuditLog`
 
 ---
 
 # How to run
 
 ## Option A: Run with Docker (recommended)
 
 From the repository root:
 
 ```bash
 docker compose up --build
 ```
 
 This starts:
 
 - Postgres on `localhost:5433`
 - Backend on `localhost:3000`
 
 The container uses `DATABASE_URL=postgresql://stonica:stonica_password@postgres:5432/stonica?schema=public`.
 
 ## Option B: Run locally (Node + local Postgres)
 
 Prerequisites:
 
 - Node.js (project uses modern NestJS / TS)
 - Postgres 16+ (or use the provided Docker Postgres)
 
 1) Start Postgres (easy way: run only the db container):
 
 ```bash
 docker compose up postgres
 ```
 
 2) Create a local env file:
 
 ```bash
 cp .env.example .env
 ```
 
 3) Install deps:
 
 ```bash
 npm install
 ```
 
 4) Generate Prisma client + run migrations:
 
 ```bash
 npm run prisma:generate
 npm run prisma:migrate:dev
 ```
 
 5) Start the API:
 
 ```bash
 npm run start:dev
 ```
 
 ---
 
 # Environment variables
 
 See `.env.example` for the full list.
 
 Required:
 
 - `PORT`
 - `DATABASE_URL`
 - `JWT_ACCESS_SECRET`
 - `JWT_REFRESH_SECRET`
 - `JWT_ACCESS_TTL_SECONDS`
 - `JWT_REFRESH_TTL_SECONDS`

 Required only if you use Super Admin routes:

 - `SUPERADMIN_API_KEY` (sent as `x-superadmin-key` header)
 
 Optional (needed only for quotation PDF upload to S3):
 
 - `AWS_REGION`
 - `AWS_ACCESS_KEY_ID`
 - `AWS_SECRET_ACCESS_KEY`
 - `S3_BUCKET`
 - `S3_ENDPOINT` (useful for localstack/minio)
 
 ---
 
 # Useful scripts
 
 From `backend/`:
 
 - `npm run start:dev` (watch mode)
 - `npm run build` / `npm run start:prod`
 - `npm run prisma:generate`
 - `npm run prisma:migrate:dev`
 - `npm run prisma:migrate:deploy`
 - `npm run test`, `npm run test:e2e`, `npm run test:cov`
 
 ---
 
 # Troubleshooting
 
 - **JWT secrets too short**
   - Use long random strings (32+ chars). Short secrets can cause weak security and sometimes config validation failures.
 - **Prisma can’t connect**
   - Confirm Postgres is reachable and `DATABASE_URL` matches your port (`5433` locally via docker compose).
 - **403 / company scope mismatch**
   - Ensure you’re sending `Authorization: Bearer <accessToken>` from the correct company/login.
