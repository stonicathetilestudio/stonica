# Stonica Backend Documentation

This document complements `backend/README.md` with a deeper, “one place to look” overview of the backend.

## API reference

Complete endpoint reference (routes, auth, permissions, DTO shapes): `backend-api.md`.

## Diagrams

### Request flow (auth, guards, Prisma scoping)

```mermaid
flowchart TD
  A["HTTP request"] --> B["RequestContextMiddleware<br/>AsyncLocalStorage init"]
  B --> C["JwtAuthGuard / JwtStrategy<br/>validate access token<br/>set RequestContext: companyId/userId/role/sessionId"]
  C --> D["CompanyScopeGuard<br/>user active<br/>session valid<br/>company ACTIVE<br/>context matches token"]
  D --> E["PermissionsGuard (global)<br/>role rules<br/>UserPermission rows"]
  E --> F["SaasLimitsGuard (global)<br/>plan/usage checks"]
  F --> G[Controller -> Service]
  G --> H["PrismaService middleware<br/>inject companyId on reads<br/>enforce compound where keys<br/>block cross-tenant queries<br/>block engine/history writes"]
  H --> I[(Postgres)]
```

### Module map (high level)

```mermaid
flowchart LR
  App["AppModule"] --> Config["ConfigModule<br/>(validateEnv)"]
  App --> Security["SecurityModule<br/>(APP_GUARD: SaasLimitsGuard, PermissionsGuard)"]
  App --> Context[RequestContextModule]
  App --> Prisma["PrismaModule<br/>(PrismaService)"]
  App --> Auth[AuthModule]
  App --> Users[UsersModule]
  App --> Tiles[TilesModule]
  App --> Projects[ProjectsModule]
  App --> Estimates[EstimatesModule]
  App --> Engine[EnginePersistenceModule]
  App --> Reservations[ReservationsModule]
  App --> Quotations[QuotationsModule]
  App --> Billing[BillingModule]
  App --> Admin[AdminModule]
  App --> SuperAdmin[SuperAdminModule]
  App --> Health[HealthModule]
```

### Data model (high level ERD)

```mermaid
erDiagram
  Company ||--o{ User : has
  Company ||--o{ UserSession : has
  Company ||--o{ UserPermission : grants

  Company ||--o{ Tile : owns
  Tile ||--o{ TileSize : has
  TileSize ||--o{ TilePrice : priced_by
  TileSize ||--|| Stock : stock
  TileSize ||--o{ TileBatch : batches
  TileBatch ||--|| TileBatchStock : batch_stock

  Company ||--o{ Project : owns
  Project ||--o{ Room : contains
  Room ||--o{ Surface : contains
  Surface ||--o{ SurfaceOpening : contains
  Surface ||--o{ ProjectTile : selects
  TileSize ||--o{ ProjectTile : used_by
  TileBatch ||--o{ ProjectTile : optional_batch
  Project ||--|| ProjectCost : costs

  Project ||--o{ Version : snapshots
  Version ||--o{ VersionPdf : pdfs
  Project ||--o{ EstimateRun : runs

  Project ||--o{ InventoryReservation : reserves
  InventoryReservation ||--o{ InventoryReservationItem : items
  TileSize ||--o{ InventoryReservationItem : reserved
  TileBatch ||--o{ InventoryReservationItem : optional_batch

  Company ||--o{ CompanySubscription : subscription
  Plan ||--o{ CompanySubscription : plan
  Company ||--o{ UsageCounter : usage

  Company ||--o{ AuditLog : logs
  User ||--o{ AuditLog : actor
```

## Tech stack

- **Runtime**: Node.js
- **Framework**: NestJS
- **Database ORM**: Prisma
- **Database**: PostgreSQL
- **Auth**: JWT access + refresh tokens (session-based refresh rotation)
- **Storage (optional)**: S3-compatible (AWS S3 / MinIO / Localstack)

## Codebase layout (backend)

- `src/main.ts`
  - NestJS bootstrap
  - global `ValidationPipe`
  - shutdown hooks + Prisma shutdown hooks
- `src/app.module.ts`
  - root module wiring
  - global `ConfigModule` with strict env validation (`validateEnv`)
- `src/config/env.ts`
  - env schema validation via `zod`
- `src/request-context/*`
  - per-request context (AsyncLocalStorage) used for tenancy + access control decisions
- `src/prisma/*`
  - `PrismaService` with **tenant-scoping middleware** and write protections
- Feature modules
  - `src/auth/*`
  - `src/users/*`
  - `src/tiles/*`
  - `src/projects/*`
  - `src/estimates/*`
  - `src/engine/*`
  - `src/reservations/*`
  - `src/quotations/*`
  - `src/admin/*`
  - `src/superadmin/*`
  - `src/billing/*`
  - `src/security/*`
  - `src/health/*`

## Application startup

Entry point is `src/main.ts`:

- `NestFactory.create(AppModule)`
- `ValidationPipe` is global with:
  - `whitelist: true`
  - `forbidNonWhitelisted: true`
  - `transform: true`
- Shutdown hooks are enabled for graceful termination.

## Configuration & environment variables

Config is loaded via `@nestjs/config` and validated via `validateEnv` (`src/config/env.ts`).

### Required

- `DATABASE_URL`
- `JWT_ACCESS_SECRET` (min 32 chars)
- `JWT_REFRESH_SECRET` (min 32 chars)
- `PORT` (defaults to 3000)
- `JWT_ACCESS_TTL_SECONDS` (defaults to 900)
- `JWT_REFRESH_TTL_SECONDS` (defaults to 30 days)

### Optional

- `SUPERADMIN_API_KEY` (required only for superadmin endpoints)
- `AWS_REGION`
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`
- `S3_BUCKET`
- `S3_ENDPOINT` (useful for MinIO/localstack)

## High-level architecture

The backend is a **multi-tenant SaaS API**.

- **Tenant = `Company`**
- Most domain tables are tenant-owned and include `companyId`.
- Authorization is layered:
  - authentication (JWT)
  - tenancy scoping (company)
  - roles/permissions
  - SaaS limits (plans/usage)
- Prisma adds a second layer of defense by enforcing scoping at the ORM level.

### Module wiring

`AppModule` imports (major ones):

- `ConfigModule` (global)
- `SecurityModule` (global guards)
- `RequestContextModule`
- `PrismaModule` (global)
- `AuthModule`
- Domain modules: `UsersModule`, `TilesModule`, `ProjectsModule`, `EstimatesModule`, `ReservationsModule`, `QuotationsModule`
- Admin modules: `AdminModule`, `SuperAdminModule`
- `BillingModule` (global)

## Request lifecycle & context propagation

A typical request flows like:

1. **Request context is initialized** (AsyncLocalStorage)
2. **JWT is validated** and identity info is made available (company/user/session)
3. **Guards run** (company scope, permissions, SaaS limits)
4. **Service layer executes** and uses Prisma
5. **Prisma middleware enforces tenancy/write rules**

The main idea is: **every Prisma query runs with a company context**.

## Authentication

Endpoints live under `src/auth/*` and are served from `AuthController` under `/auth`.

Common endpoints:

- `POST /auth/register-company`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`

Behavior highlights:

- A refresh token is stored as a **hashed** value in `UserSession.refreshTokenHash`.
- Sessions can be revoked/rotated.
- Logout revokes the current session when a `sessionId` is present in the request context.

## Authorization model

### Roles

Defined in Prisma enum `Role`:

- `OWNER`
- `MANAGER`
- `SALES`
- `VIEWER`
- `STAFF`

### Permissions

Defined in Prisma enum `Permission`:

- `TILES_WRITE`
- `STOCK_WRITE`
- `ESTIMATES_RUN`
- `PDF_GENERATE`
- `USERS_MANAGE`
- `PERMISSIONS_MANAGE`

Users may be granted permissions through `UserPermission` rows.

## Multi-tenancy enforcement (important)

Tenancy is enforced in multiple layers, with Prisma being the strictest.

### Prisma tenant scoping

`PrismaService` implements a middleware that:

- Requires `requestContext.companyId` for tenant models.
- For read operations (`findMany`, `findFirst`, `count`, etc.), it:
  - blocks cross-company queries
  - injects `companyId` into `where` clauses
- For unique operations, it requires compound unique inputs that include `companyId`.

This is reinforced via mappings like `TENANT_COMPOUND_WHERE_KEYS` and `TENANT_ID_TO_COMPOUND_KEY`.

### CompanyId injection for writes

For create/update payloads, Prisma middleware applies `injectCompanyIdDeep(...)`:

- If payload contains a `companyId` different from context → **Forbidden**
- Otherwise `companyId` is forced to the current tenant

This prevents “companyId spoofing”.

## Write-protection for history (immutable/engine-only)

Some models are treated as immutable and/or engine-only:

- `Version`
- `EstimateRun`
- `VersionPdf`
- `AuditLog`

Rules enforced in Prisma middleware:

- Immutable models block mutation actions (`update`, `delete`, `upsert`, etc.).
- Engine-write models block writes unless `requestContext.allowEngineWrites === true`.

The intent is to:

- keep historical snapshots/audit logs append-only
- ensure only the “engine persistence” path can create history

## Database schema (Prisma)

Authoritative schema: `backend/prisma/schema.prisma`.

### Core tenancy

#### `Company`

Tenant root. Stores branding and defaults:

- `slug` is unique
- defaults such as `defaultWastage`, `labourRate`, `currency`

#### `User`

- belongs to a company (`companyId`)
- unique within company by email (`@@unique([companyId, email])`)

#### `UserSession`

Refresh session store:

- composite primary key `@@id([companyId, id])`
- references the user via `@relation(fields: [companyId, userId], references: [companyId, id])`

#### `UserPermission`

- composite primary key `@@id([companyId, userId, permission])`

### SaaS billing/limits

#### `Plan`

Defines plan limits and feature flags.

#### `CompanySubscription`

Connects a company to a plan.

- indexed by `companyId`, `planId`

#### `UsageCounter`

Usage per period:

- composite primary key `@@id([companyId, periodStart])`

### Catalog & inventory

#### `Tile`

- tile product record (type TILE/SLAB)

#### `TileSize`

- a tile variant (dimensions, coverage)
- may have box-related fields (`unitsPerBox`, `coveragePerBox`, `minOrderBoxes`)

#### `TilePrice`

- pricing records per size
- `pricingUnit`: `PER_UNIT` or `PER_BOX`

#### `Stock`

Stock per tile size:

- composite primary key `@@id([companyId, tileSizeId])`

#### `TileBatch` / `TileBatchStock`

Optional batch tracking:

- `TileBatch` is unique by `(companyId, tileSizeId, batchCode)`
- `TileBatchStock` is 1:1 with batch (`@@id([companyId, tileBatchId])`)

### Projects & geometry graph

#### `Project`

Customer project container.

#### `Room` → `Surface` → `SurfaceOpening`

Project structure:

- rooms belong to projects
- surfaces belong to rooms
- openings belong to surfaces

#### `ProjectTile`

Tile selection per surface:

- composite primary key `@@id([companyId, surfaceId, tileSizeId])`
- optional `tileBatchId` for shade/batch matching

#### `ProjectCost`

Aggregate cost totals for a project:

- composite primary key `@@id([companyId, projectId])`

### Engine outputs & audit

#### `EstimateRun`

Stores:

- `inputJson`, `outputJson`, `auditJson`
- `status`, `confidenceScore`
- optional link to `Version` via `(companyId, projectId, versionCreatedAt)`

#### `Version`

Immutable project snapshot:

- composite primary key `@@id([companyId, projectId, createdAt])`

#### `VersionPdf`

PDF artifacts stored in S3:

- includes `s3Bucket`, `s3Key`, `s3Etag`, `sizeBytes`
- unique by `(companyId, s3Bucket, s3Key)`

#### `AuditLog`

Append-only audit:

- indexed by `(companyId, entityType, entityId)`

### Reservations

#### `InventoryReservation`

- status: `ACTIVE`, `RELEASED`, `CONVERTED`, `EXPIRED`
- indexed by `(companyId, status, expiresAt)` to support expiry scanning

#### `InventoryReservationItem`

Lines for each reserved tile size / batch.

## Operational workflows

### Migrations & Prisma client

From `backend/`:

- `npm run prisma:generate`
- `npm run prisma:migrate:dev`
- `npm run prisma:migrate:deploy`

### Running locally

- `npm run start:dev`

### Running via Docker

From repo root:

- `docker compose up --build`

## Error handling & validation

- Request DTO validation is enforced globally via `ValidationPipe`.
- Tenancy/permissions/limits violations are generally surfaced as **403 Forbidden**.
- Stock/reservation conflicts typically return **409 Conflict** (domain-level conflict).

## Notes / extension points

- To add a new tenant-scoped model: ensure it includes `companyId` and consider adding its compound unique key to Prisma enforcement lists.
- To add new permissions: update the Prisma enum `Permission` and the enforcement logic/guard decorators used by endpoints.

