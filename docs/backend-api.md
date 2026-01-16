# Stonica Backend API Reference

This document lists the backend HTTP endpoints implemented by the NestJS controllers.

Base URL (local): `http://localhost:3000`

## Authentication & enforcement overview

- Requests that use `JwtAuthGuard` require header:

```http
Authorization: Bearer <access_token>
```

- Multi-tenancy is enforced via:
  - `CompanyScopeGuard` (session/user/company checks)
  - Prisma middleware (injects `companyId`, blocks cross-tenant queries)

- Permissions are enforced via the `@Permissions(...)` decorator + global `PermissionsGuard`.

- SaaS usage limits are enforced via the `@SaasLimits(...)` decorator + global `SaasLimitsGuard`.

- Superadmin routes require header:

```http
x-superadmin-key: <SUPERADMIN_API_KEY>
```

## Conventions used in this doc

- **Auth**
  - `Public` = no auth guard
  - `JWT` = `JwtAuthGuard`
- **Scope**
  - `Company` = `CompanyScopeGuard`
- **Permissions**
  - values are from the Prisma enum `Permission`
- **SaaS limits**
  - values are from `@SaasLimits({ type: ... })`

---

## Health

Controller: `HealthController` (`src/health/health.controller.ts`)

| Method | Path | Auth | Scope | Permissions | SaaS limits | Body |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/health` | Public | - | - | - | - |

Response example:

```json
{ "ok": true }
```

---

## Root

Controller: `AppController` (`src/app.controller.ts`)

| Method | Path | Auth | Scope | Permissions | SaaS limits | Body |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/` | Public | - | - | - | - |

---

## Auth

Controller: `AuthController` (`src/auth/auth.controller.ts`)

| Method | Path | Auth | Scope | Permissions | SaaS limits | Body |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/auth/register-company` | Public | - | - | - | `RegisterCompanyDto` |
| POST | `/auth/login` | Public | - | - | - | `LoginDto` |
| POST | `/auth/refresh` | Public | - | - | - | `RefreshDto` |
| POST | `/auth/logout` | JWT | - | - | - | - |

### POST `/auth/register-company`

Body (`RegisterCompanyDto`):

```json
{
  "companyName": "Acme Tiles",
  "companySlug": "acme-tiles",
  "ownerEmail": "owner@acme.com",
  "ownerPassword": "a_very_strong_password"
}
```

### POST `/auth/login`

Body (`LoginDto`):

```json
{
  "companySlug": "acme-tiles",
  "email": "owner@acme.com",
  "password": "a_very_strong_password"
}
```

### POST `/auth/refresh`

Body (`RefreshDto`):

```json
{
  "refreshToken": "<refresh_token>"
}
```

### POST `/auth/logout`

Requires `Authorization: Bearer <access_token>`.

---

## Users

Controller: `UsersController` (`src/users/users.controller.ts`)

Guards:

- `JwtAuthGuard` + `CompanyScopeGuard` on the controller

| Method | Path | Auth | Scope | Permissions | SaaS limits | Body |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/users` | JWT | Company | `USERS_MANAGE` | - | - |
| POST | `/users` | JWT | Company | `USERS_MANAGE` | `MAX_USERS` | `CreateStaffUserDto` |
| POST | `/users/:userId/disable` | JWT | Company | `USERS_MANAGE` | - | - |
| POST | `/users/:userId/permissions` | JWT | Company | `PERMISSIONS_MANAGE` | - | `SetUserPermissionsDto` |

### POST `/users`

Body (`CreateStaffUserDto`):

```json
{
  "email": "staff@acme.com",
  "password": "strong_password",
  "name": "Staff User"
}
```

### POST `/users/:userId/permissions`

Body (`SetUserPermissionsDto`):

```json
{
  "permissions": ["TILES_WRITE", "STOCK_WRITE"]
}
```

---

## Tiles

Controller: `TilesController` (`src/tiles/tiles.controller.ts`)

Guards:

- `JwtAuthGuard` + `CompanyScopeGuard` on the controller

| Method | Path | Auth | Scope | Permissions | SaaS limits | Body |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/tiles` | JWT | Company | - | - | - |
| GET | `/tiles/sizes/:tileSizeId/batches` | JWT | Company | - | - | - |
| GET | `/tiles/:tileId/sizes` | JWT | Company | - | - | - |
| GET | `/tiles/:tileId` | JWT | Company | - | - | - |
| POST | `/tiles` | JWT | Company | `TILES_WRITE` | - | `CreateTileDto` |
| POST | `/tiles/:tileId/sizes` | JWT | Company | `TILES_WRITE` | - | `CreateTileSizeDto` |
| POST | `/tiles/sizes/:tileSizeId/price` | JWT | Company | `STOCK_WRITE` | - | `SetTilePriceDto` |
| POST | `/tiles/sizes/:tileSizeId/stock` | JWT | Company | `STOCK_WRITE` | - | `SetStockDto` |
| POST | `/tiles/sizes/:tileSizeId/batches` | JWT | Company | `TILES_WRITE` | - | `CreateTileBatchDto` |
| POST | `/tiles/batches/:tileBatchId/stock` | JWT | Company | `STOCK_WRITE` | - | `SetBatchStockDto` |

### POST `/tiles`

Body (`CreateTileDto`):

```json
{
  "name": "Calacatta Gold",
  "type": "TILE",
  "brand": "Acme",
  "collection": "Luxury",
  "finish": "Gloss"
}
```

### POST `/tiles/:tileId/sizes`

Body (`CreateTileSizeDto`):

```json
{
  "width": 600,
  "height": 600,
  "coverage": 0.36
}
```

### POST `/tiles/sizes/:tileSizeId/price`

Body (`SetTilePriceDto`):

```json
{ "pricePerUnit": 120 }
```

### POST `/tiles/sizes/:tileSizeId/stock`

Body (`SetStockDto`):

```json
{ "availableUnits": 500 }
```

### POST `/tiles/sizes/:tileSizeId/batches`

Body (`CreateTileBatchDto`):

```json
{ "batchCode": "BATCH-001", "shadeCode": "S1" }
```

### POST `/tiles/batches/:tileBatchId/stock`

Body (`SetBatchStockDto`):

```json
{ "availableUnits": 200 }
```

---

## Projects

Controller: `ProjectsController` (`src/projects/projects.controller.ts`)

Guards:

- `JwtAuthGuard` + `CompanyScopeGuard` on the controller

| Method | Path | Auth | Scope | Permissions | SaaS limits | Body |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/projects` | JWT | Company | - | - | - |
| GET | `/projects/:projectId/versions` | JWT | Company | - | - | - |
| GET | `/projects/:projectId/versions/:versionCreatedAt` | JWT | Company | - | - | - |
| GET | `/projects/:projectId` | JWT | Company | - | - | - |
| POST | `/projects` | JWT | Company | `ESTIMATES_RUN` | `MAX_PROJECTS` | `CreateProjectDto` |
| POST | `/projects/:projectId/rooms` | JWT | Company | `ESTIMATES_RUN` | - | `CreateRoomDto` |
| POST | `/projects/rooms/:roomId/surfaces` | JWT | Company | `ESTIMATES_RUN` | - | `CreateSurfaceDto` |
| POST | `/projects/surfaces/:surfaceId/tiles` | JWT | Company | `ESTIMATES_RUN` | - | `SelectTileDto` |
| GET | `/projects/surfaces/:surfaceId/openings` | JWT | Company | - | - | - |
| POST | `/projects/surfaces/:surfaceId/openings` | JWT | Company | `ESTIMATES_RUN` | - | `CreateSurfaceOpeningDto` |

### POST `/projects`

Body (`CreateProjectDto`):

```json
{ "clientName": "John Doe", "status": "new" }
```

### POST `/projects/:projectId/rooms`

Body (`CreateRoomDto`):

```json
{ "name": "Living Room" }
```

### POST `/projects/rooms/:roomId/surfaces`

Body (`CreateSurfaceDto`):

```json
{
  "type": "WALL",
  "area": 25.5,
  "width": 5,
  "height": 3,
  "patternOverride": "NORMAL",
  "orientationDeg": 90
}
```

### POST `/projects/surfaces/:surfaceId/tiles`

Body (`SelectTileDto`):

```json
{
  "tileSizeId": "<uuid>",
  "tileBatchId": "<uuid>",
  "wastagePercent": 8
}
```

### POST `/projects/surfaces/:surfaceId/openings`

Body (`CreateSurfaceOpeningDto`):

```json
{ "type": "WINDOW", "area": 1.2, "width": 1, "height": 1.2 }
```

---

## Estimates

Controller: `EstimatesController` (`src/estimates/estimates.controller.ts`)

| Method | Path | Auth | Scope | Permissions | SaaS limits | Body |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/estimates/project/:projectId` | JWT | Company | - | - | - |
| GET | `/estimates/:estimateRunId` | JWT | Company | - | - | - |
| POST | `/estimates/run` | JWT | Company | `ESTIMATES_RUN` | `MAX_AI (credits: 1)` | `RunEstimateDto` |

### POST `/estimates/run`

Body (`RunEstimateDto`):

```json
{
  "projectId": "<uuid>",
  "pattern": "NORMAL",
  "dealerWastagePercent": 8,
  "transport": 0,
  "taxPercent": 18,
  "taxMode": "INCLUSIVE",
  "taxScope": "TOTAL"
}
```

Notes:

- `versionCreatedAt` in project version routes must be URL-encoded when calling `GET /projects/:projectId/versions/:versionCreatedAt`.

---

## Reservations

Controller: `ReservationsController` (`src/reservations/reservations.controller.ts`)

Guards:

- `JwtAuthGuard` + `CompanyScopeGuard` on the controller

| Method | Path | Auth | Scope | Permissions | SaaS limits | Body |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/reservations` | JWT | Company | `STOCK_WRITE` | - | `CreateReservationDto` |
| POST | `/reservations/:reservationId/release` | JWT | Company | `STOCK_WRITE` | - | - |

### POST `/reservations`

Body (`CreateReservationDto`):

```json
{
  "projectId": "<uuid>",
  "estimateRunId": "<uuid>",
  "expiresAt": "2026-01-31T10:00:00.000Z",
  "items": [
    { "tileSizeId": "<uuid>", "tileBatchId": "<uuid>", "units": 50 }
  ]
}
```

---

## Quotations

Controller: `QuotationsController` (`src/quotations/quotations.controller.ts`)

| Method | Path | Auth | Scope | Permissions | SaaS limits | Body |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/quotations/version` | JWT | Company | `PDF_GENERATE` | `MAX_PDFS` | `GenerateQuotationDto` |

### POST `/quotations/version`

Body (`GenerateQuotationDto`):

```json
{
  "projectId": "<uuid>",
  "versionCreatedAt": "2026-01-16T09:30:00.000Z"
}
```

---

## Admin (owner-only)

Controller: `AdminController` (`src/admin/admin.controller.ts`)

Guards (controller-level):

- `JwtAuthGuard`
- `CompanyScopeGuard`
- `RolesGuard`

Role requirement:

- `@Roles(Role.OWNER)`

| Method | Path | Auth | Scope | Permissions | SaaS limits | Body |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/admin/dashboard` | JWT | Company | Role: `OWNER` | - | - |
| GET | `/admin/users` | JWT | Company | Role: `OWNER` | - | - |
| GET | `/admin/projects` | JWT | Company | Role: `OWNER` | - | - |
| GET | `/admin/estimates` | JWT | Company | Role: `OWNER` | - | - |
| GET | `/admin/tiles` | JWT | Company | Role: `OWNER` | - | - |
| GET | `/admin/stock` | JWT | Company | Role: `OWNER` | - | - |
| GET | `/admin/reports/sales?from=&to=` | JWT | Company | Role: `OWNER` | - | - |
| GET | `/admin/reports/tile-usage?from=&to=` | JWT | Company | Role: `OWNER` | - | - |
| GET | `/admin/reports/stock?from=&to=` | JWT | Company | Role: `OWNER` | - | - |
| GET | `/admin/reports/conversion?from=&to=` | JWT | Company | Role: `OWNER` | - | - |

---

## Super Admin

Controller: `SuperAdminController` (`src/superadmin/superadmin.controller.ts`)

Guard:

- `SuperAdminGuard` (requires `x-superadmin-key`)

| Method | Path | Auth | Scope | Permissions | SaaS limits | Body |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/superadmin/companies` | Superadmin key | - | - | - | `CreateCompanyDto` |
| GET | `/superadmin/companies` | Superadmin key | - | - | - | - |
| PATCH | `/superadmin/companies/:id/status` | Superadmin key | - | - | - | `SetCompanyStatusDto` |
| POST | `/superadmin/companies/:id/plan` | Superadmin key | - | - | - | `SetCompanyPlanDto` |
| GET | `/superadmin/usage?periodStart=<ISO>` | Superadmin key | - | - | - | - |

### POST `/superadmin/companies`

Body (`CreateCompanyDto`):

```json
{
  "companyName": "Acme Tiles",
  "companySlug": "acme-tiles",
  "ownerEmail": "owner@acme.com",
  "ownerPassword": "strong_password"
}
```

### PATCH `/superadmin/companies/:id/status`

Body (`SetCompanyStatusDto`):

```json
{ "status": "ACTIVE" }
```

### POST `/superadmin/companies/:id/plan`

Body (`SetCompanyPlanDto`):

```json
{ "planName": "PRO", "status": "ACTIVE" }
```
