-- CreateEnum
CREATE TYPE "Role" AS ENUM ('OWNER', 'STAFF');

-- CreateEnum
CREATE TYPE "TileType" AS ENUM ('TILE', 'SLAB');

-- CreateEnum
CREATE TYPE "SurfaceType" AS ENUM ('WALL', 'FLOOR', 'COUNTER');

-- CreateEnum
CREATE TYPE "PatternType" AS ENUM ('NORMAL', 'BOOKMATCH', 'HERRINGBONE');

-- CreateEnum
CREATE TYPE "PricingUnit" AS ENUM ('PER_UNIT', 'PER_BOX');

-- CreateEnum
CREATE TYPE "EstimateRunStatus" AS ENUM ('SUCCESS', 'FAILED');

-- CreateTable
CREATE TABLE "Company" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "logo" TEXT,
    "gst" TEXT,
    "address" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "defaultWastage" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "labourRate" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "slug" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Company_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'STAFF',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserSession" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "refreshTokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserSession_pkey" PRIMARY KEY ("companyId","id")
);

-- CreateTable
CREATE TABLE "Tile" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "TileType" NOT NULL,
    "brand" TEXT,
    "collection" TEXT,
    "finish" TEXT,

    CONSTRAINT "Tile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TileSize" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "tileId" TEXT NOT NULL,
    "width" DECIMAL(10,2) NOT NULL,
    "height" DECIMAL(10,2) NOT NULL,
    "coverage" DECIMAL(14,6) NOT NULL,
    "unitsPerBox" INTEGER,
    "coveragePerBox" DECIMAL(14,6),
    "minOrderBoxes" INTEGER,

    CONSTRAINT "TileSize_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TilePrice" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "tileSizeId" TEXT NOT NULL,
    "pricePerUnit" DECIMAL(12,2) NOT NULL,
    "pricingUnit" "PricingUnit" NOT NULL DEFAULT 'PER_UNIT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TilePrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Stock" (
    "companyId" TEXT NOT NULL,
    "tileSizeId" TEXT NOT NULL,
    "availableUnits" INTEGER NOT NULL,

    CONSTRAINT "Stock_pkey" PRIMARY KEY ("companyId","tileSizeId")
);

-- CreateTable
CREATE TABLE "Project" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "clientName" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Room" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Room_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EstimateRun" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "requestedByUserId" TEXT,
    "versionCreatedAt" TIMESTAMP(3),
    "pattern" "PatternType" NOT NULL DEFAULT 'NORMAL',
    "status" "EstimateRunStatus" NOT NULL,
    "confidenceScore" INTEGER NOT NULL,
    "inputJson" JSONB NOT NULL,
    "outputJson" JSONB NOT NULL,
    "auditJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EstimateRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "actorUserId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "dataJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Surface" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "type" "SurfaceType" NOT NULL,
    "area" DECIMAL(14,6) NOT NULL,

    CONSTRAINT "Surface_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectTile" (
    "companyId" TEXT NOT NULL,
    "surfaceId" TEXT NOT NULL,
    "tileSizeId" TEXT NOT NULL,
    "wastagePercent" DECIMAL(5,2) NOT NULL DEFAULT 0,

    CONSTRAINT "ProjectTile_pkey" PRIMARY KEY ("companyId","surfaceId","tileSizeId")
);

-- CreateTable
CREATE TABLE "ProjectCost" (
    "companyId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "tileCost" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "adhesive" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "grout" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "labour" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "total" DECIMAL(12,2) NOT NULL DEFAULT 0,

    CONSTRAINT "ProjectCost_pkey" PRIMARY KEY ("companyId","projectId")
);

-- CreateTable
CREATE TABLE "Version" (
    "companyId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "snapshotJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Version_pkey" PRIMARY KEY ("companyId","projectId","createdAt")
);

-- CreateTable
CREATE TABLE "VersionPdf" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "versionCreatedAt" TIMESTAMP(3) NOT NULL,
    "s3Bucket" TEXT NOT NULL,
    "s3Key" TEXT NOT NULL,
    "s3Etag" TEXT,
    "contentType" TEXT NOT NULL DEFAULT 'application/pdf',
    "sizeBytes" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VersionPdf_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Company_slug_key" ON "Company"("slug");

-- CreateIndex
CREATE INDEX "User_companyId_idx" ON "User"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "User_companyId_email_key" ON "User"("companyId", "email");

-- CreateIndex
CREATE UNIQUE INDEX "User_companyId_id_key" ON "User"("companyId", "id");

-- CreateIndex
CREATE INDEX "UserSession_companyId_idx" ON "UserSession"("companyId");

-- CreateIndex
CREATE INDEX "UserSession_userId_idx" ON "UserSession"("userId");

-- CreateIndex
CREATE INDEX "Tile_companyId_idx" ON "Tile"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "Tile_companyId_id_key" ON "Tile"("companyId", "id");

-- CreateIndex
CREATE INDEX "TileSize_companyId_idx" ON "TileSize"("companyId");

-- CreateIndex
CREATE INDEX "TileSize_companyId_tileId_idx" ON "TileSize"("companyId", "tileId");

-- CreateIndex
CREATE UNIQUE INDEX "TileSize_companyId_id_key" ON "TileSize"("companyId", "id");

-- CreateIndex
CREATE INDEX "TilePrice_companyId_idx" ON "TilePrice"("companyId");

-- CreateIndex
CREATE INDEX "TilePrice_companyId_tileSizeId_idx" ON "TilePrice"("companyId", "tileSizeId");

-- CreateIndex
CREATE UNIQUE INDEX "TilePrice_companyId_id_key" ON "TilePrice"("companyId", "id");

-- CreateIndex
CREATE INDEX "Stock_companyId_idx" ON "Stock"("companyId");

-- CreateIndex
CREATE INDEX "Project_companyId_idx" ON "Project"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "Project_companyId_id_key" ON "Project"("companyId", "id");

-- CreateIndex
CREATE INDEX "Room_companyId_idx" ON "Room"("companyId");

-- CreateIndex
CREATE INDEX "Room_companyId_projectId_idx" ON "Room"("companyId", "projectId");

-- CreateIndex
CREATE UNIQUE INDEX "Room_companyId_id_key" ON "Room"("companyId", "id");

-- CreateIndex
CREATE INDEX "EstimateRun_companyId_idx" ON "EstimateRun"("companyId");

-- CreateIndex
CREATE INDEX "EstimateRun_companyId_projectId_idx" ON "EstimateRun"("companyId", "projectId");

-- CreateIndex
CREATE INDEX "EstimateRun_companyId_requestedByUserId_idx" ON "EstimateRun"("companyId", "requestedByUserId");

-- CreateIndex
CREATE UNIQUE INDEX "EstimateRun_companyId_id_key" ON "EstimateRun"("companyId", "id");

-- CreateIndex
CREATE INDEX "AuditLog_companyId_idx" ON "AuditLog"("companyId");

-- CreateIndex
CREATE INDEX "AuditLog_companyId_entityType_entityId_idx" ON "AuditLog"("companyId", "entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_companyId_actorUserId_idx" ON "AuditLog"("companyId", "actorUserId");

-- CreateIndex
CREATE UNIQUE INDEX "AuditLog_companyId_id_key" ON "AuditLog"("companyId", "id");

-- CreateIndex
CREATE INDEX "Surface_companyId_idx" ON "Surface"("companyId");

-- CreateIndex
CREATE INDEX "Surface_companyId_roomId_idx" ON "Surface"("companyId", "roomId");

-- CreateIndex
CREATE UNIQUE INDEX "Surface_companyId_id_key" ON "Surface"("companyId", "id");

-- CreateIndex
CREATE INDEX "ProjectTile_companyId_idx" ON "ProjectTile"("companyId");

-- CreateIndex
CREATE INDEX "ProjectTile_companyId_tileSizeId_idx" ON "ProjectTile"("companyId", "tileSizeId");

-- CreateIndex
CREATE INDEX "ProjectCost_companyId_idx" ON "ProjectCost"("companyId");

-- CreateIndex
CREATE INDEX "Version_companyId_idx" ON "Version"("companyId");

-- CreateIndex
CREATE INDEX "Version_companyId_projectId_idx" ON "Version"("companyId", "projectId");

-- CreateIndex
CREATE INDEX "VersionPdf_companyId_idx" ON "VersionPdf"("companyId");

-- CreateIndex
CREATE INDEX "VersionPdf_companyId_projectId_versionCreatedAt_idx" ON "VersionPdf"("companyId", "projectId", "versionCreatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "VersionPdf_companyId_id_key" ON "VersionPdf"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "VersionPdf_companyId_s3Bucket_s3Key_key" ON "VersionPdf"("companyId", "s3Bucket", "s3Key");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSession" ADD CONSTRAINT "UserSession_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSession" ADD CONSTRAINT "UserSession_companyId_userId_fkey" FOREIGN KEY ("companyId", "userId") REFERENCES "User"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tile" ADD CONSTRAINT "Tile_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TileSize" ADD CONSTRAINT "TileSize_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TileSize" ADD CONSTRAINT "TileSize_companyId_tileId_fkey" FOREIGN KEY ("companyId", "tileId") REFERENCES "Tile"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TilePrice" ADD CONSTRAINT "TilePrice_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TilePrice" ADD CONSTRAINT "TilePrice_companyId_tileSizeId_fkey" FOREIGN KEY ("companyId", "tileSizeId") REFERENCES "TileSize"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Stock" ADD CONSTRAINT "Stock_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Stock" ADD CONSTRAINT "Stock_companyId_tileSizeId_fkey" FOREIGN KEY ("companyId", "tileSizeId") REFERENCES "TileSize"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Room" ADD CONSTRAINT "Room_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Room" ADD CONSTRAINT "Room_companyId_projectId_fkey" FOREIGN KEY ("companyId", "projectId") REFERENCES "Project"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EstimateRun" ADD CONSTRAINT "EstimateRun_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EstimateRun" ADD CONSTRAINT "EstimateRun_companyId_projectId_fkey" FOREIGN KEY ("companyId", "projectId") REFERENCES "Project"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EstimateRun" ADD CONSTRAINT "EstimateRun_companyId_requestedByUserId_fkey" FOREIGN KEY ("companyId", "requestedByUserId") REFERENCES "User"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EstimateRun" ADD CONSTRAINT "EstimateRun_companyId_projectId_versionCreatedAt_fkey" FOREIGN KEY ("companyId", "projectId", "versionCreatedAt") REFERENCES "Version"("companyId", "projectId", "createdAt") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_companyId_actorUserId_fkey" FOREIGN KEY ("companyId", "actorUserId") REFERENCES "User"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Surface" ADD CONSTRAINT "Surface_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Surface" ADD CONSTRAINT "Surface_companyId_roomId_fkey" FOREIGN KEY ("companyId", "roomId") REFERENCES "Room"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectTile" ADD CONSTRAINT "ProjectTile_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectTile" ADD CONSTRAINT "ProjectTile_companyId_surfaceId_fkey" FOREIGN KEY ("companyId", "surfaceId") REFERENCES "Surface"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectTile" ADD CONSTRAINT "ProjectTile_companyId_tileSizeId_fkey" FOREIGN KEY ("companyId", "tileSizeId") REFERENCES "TileSize"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectCost" ADD CONSTRAINT "ProjectCost_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectCost" ADD CONSTRAINT "ProjectCost_companyId_projectId_fkey" FOREIGN KEY ("companyId", "projectId") REFERENCES "Project"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Version" ADD CONSTRAINT "Version_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Version" ADD CONSTRAINT "Version_companyId_projectId_fkey" FOREIGN KEY ("companyId", "projectId") REFERENCES "Project"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VersionPdf" ADD CONSTRAINT "VersionPdf_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VersionPdf" ADD CONSTRAINT "VersionPdf_companyId_projectId_versionCreatedAt_fkey" FOREIGN KEY ("companyId", "projectId", "versionCreatedAt") REFERENCES "Version"("companyId", "projectId", "createdAt") ON DELETE CASCADE ON UPDATE CASCADE;
