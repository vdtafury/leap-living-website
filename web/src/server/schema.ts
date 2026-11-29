/**
 * SQLite schema, mirroring prisma/schema.prisma. Every statement is idempotent
 * (IF NOT EXISTS), so `ensureSchema()` creates a fresh database and adds new tables to an
 * existing one (a developer's dev.db, the staging/production file) without a manual step.
 *
 * Keep it in sync with prisma/schema.prisma (src/server/schema.test.ts checks every model
 * has a table). Only additive changes are safe here; anything else needs a real migration.
 */
export const SCHEMA_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS "MediaAsset" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "filename" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "path" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "MediaAsset_filename_key" ON "MediaAsset"("filename")`,
  `CREATE INDEX IF NOT EXISTS "MediaAsset_createdAt_idx" ON "MediaAsset"("createdAt")`,
  `CREATE TABLE IF NOT EXISTS "Inquiry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "interest" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "context" TEXT,
    "pagePath" TEXT,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "ipHash" TEXT,
    "userAgent" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "Inquiry_createdAt_idx" ON "Inquiry"("createdAt")`,
  `CREATE INDEX IF NOT EXISTS "Inquiry_type_createdAt_idx" ON "Inquiry"("type", "createdAt")`,
  // Phase 1 + 2 (generated from prisma/schema.prisma, then reviewed)
  `CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "username" TEXT NOT NULL,
    "email" TEXT,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
    "failedLogins" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" DATETIME,
    "lastLoginAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "User_username_key" ON "User"("username")`,
  `CREATE TABLE IF NOT EXISTS "Role" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Role_key_key" ON "Role"("key")`,
  `CREATE TABLE IF NOT EXISTS "Permission" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Permission_key_key" ON "Permission"("key")`,
  `CREATE TABLE IF NOT EXISTS "RolePermission" (
    "roleId" TEXT NOT NULL,
    "permissionId" TEXT NOT NULL,
    PRIMARY KEY ("roleId", "permissionId")
  )`,
  `CREATE TABLE IF NOT EXISTS "UserRole" (
    "userId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    PRIMARY KEY ("userId", "roleId")
  )`,
  `CREATE INDEX IF NOT EXISTS "UserRole_roleId_idx" ON "UserRole"("roleId")`,
  `CREATE TABLE IF NOT EXISTS "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" DATETIME NOT NULL,
    "ipHash" TEXT,
    "userAgent" TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS "Session_userId_idx" ON "Session"("userId")`,
  `CREATE TABLE IF NOT EXISTS "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "actorId" TEXT,
    "actorName" TEXT,
    "action" TEXT NOT NULL,
    "targetType" TEXT,
    "targetId" TEXT,
    "ipHash" TEXT,
    "metadata" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "AuditLog_createdAt_idx" ON "AuditLog"("createdAt")`,
  `CREATE INDEX IF NOT EXISTS "AuditLog_targetType_targetId_idx" ON "AuditLog"("targetType", "targetId")`,
  `CREATE TABLE IF NOT EXISTS "Property" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "referenceNumber" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT NOT NULL DEFAULT '',
    "transactionType" TEXT NOT NULL,
    "segment" TEXT NOT NULL DEFAULT 'RESIDENTIAL',
    "propertyType" TEXT NOT NULL,
    "publicationStatus" TEXT NOT NULL DEFAULT 'DRAFT',
    "availabilityStatus" TEXT NOT NULL DEFAULT 'AVAILABLE',
    "highlightLabel" TEXT NOT NULL DEFAULT '',
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "community" TEXT NOT NULL,
    "emirate" TEXT NOT NULL DEFAULT 'Dubai',
    "price" DECIMAL NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'AED',
    "priceFrequency" TEXT NOT NULL DEFAULT '',
    "beds" INTEGER NOT NULL DEFAULT 0,
    "baths" INTEGER NOT NULL DEFAULT 0,
    "area" DECIMAL NOT NULL,
    "areaUnit" TEXT NOT NULL DEFAULT 'sq ft',
    "completionStatus" TEXT NOT NULL DEFAULT 'Ready',
    "developer" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "highlights" TEXT NOT NULL DEFAULT '[]',
    "images" TEXT NOT NULL DEFAULT '[]',
    "permitNumber" TEXT,
    "permitQrUrl" TEXT,
    "publishedAt" DATETIME,
    "deletedAt" DATETIME,
    "createdById" TEXT,
    "updatedById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Property_slug_key" ON "Property"("slug")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Property_referenceNumber_key" ON "Property"("referenceNumber")`,
  `CREATE INDEX IF NOT EXISTS "Property_publicationStatus_transactionType_sortOrder_idx" ON "Property"("publicationStatus", "transactionType", "sortOrder")`,
  `CREATE TABLE IF NOT EXISTS "Project" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "referenceNumber" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "developer" TEXT NOT NULL DEFAULT '',
    "community" TEXT NOT NULL,
    "segment" TEXT NOT NULL DEFAULT 'RESIDENTIAL',
    "status" TEXT NOT NULL,
    "publicationStatus" TEXT NOT NULL DEFAULT 'DRAFT',
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "startingPrice" DECIMAL NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'AED',
    "handoverLabel" TEXT NOT NULL DEFAULT '',
    "paymentPlan" TEXT NOT NULL DEFAULT '',
    "unitTypes" TEXT NOT NULL DEFAULT '',
    "overview" TEXT NOT NULL DEFAULT '',
    "keyFacts" TEXT NOT NULL DEFAULT '[]',
    "amenities" TEXT NOT NULL DEFAULT '[]',
    "images" TEXT NOT NULL DEFAULT '[]',
    "publishedAt" DATETIME,
    "deletedAt" DATETIME,
    "createdById" TEXT,
    "updatedById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Project_slug_key" ON "Project"("slug")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Project_referenceNumber_key" ON "Project"("referenceNumber")`,
  `CREATE INDEX IF NOT EXISTS "Project_publicationStatus_sortOrder_idx" ON "Project"("publicationStatus", "sortOrder")`,
  `CREATE TABLE IF NOT EXISTS "EmailOutbox" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "to" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastError" TEXT,
    "sentAt" DATETIME,
    "relatedType" TEXT,
    "relatedId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS "EmailOutbox_status_nextAttemptAt_idx" ON "EmailOutbox"("status", "nextAttemptAt")`,
  `CREATE TABLE IF NOT EXISTS "ContentDocument" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "draft" TEXT NOT NULL,
    "published" TEXT,
    "updatedById" TEXT,
    "publishedById" TEXT,
    "publishedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "ContentRevision" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "documentKey" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "publishedById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "ContentRevision_documentKey_createdAt_idx" ON "ContentRevision"("documentKey", "createdAt")`,
  `CREATE TABLE IF NOT EXISTS "Developer" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "logoUrl" TEXT NOT NULL,
    "logoWidth" INTEGER NOT NULL DEFAULT 120,
    "logoHeight" INTEGER NOT NULL DEFAULT 32,
    "isVisible" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Developer_name_key" ON "Developer"("name")`,
  `CREATE INDEX IF NOT EXISTS "Developer_isVisible_sortOrder_idx" ON "Developer"("isVisible", "sortOrder")`,
  // Website accounts (D-40)
  `CREATE TABLE IF NOT EXISTS "Customer" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL DEFAULT '',
    "passwordHash" TEXT NOT NULL,
    "emailVerifiedAt" DATETIME,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "failedLogins" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" DATETIME,
    "lastLoginAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Customer_email_key" ON "Customer"("email")`,
  `CREATE INDEX IF NOT EXISTS "Customer_createdAt_idx" ON "Customer"("createdAt")`,
  `CREATE TABLE IF NOT EXISTS "CustomerSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" DATETIME NOT NULL,
    "ipHash" TEXT,
    "userAgent" TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS "CustomerSession_customerId_idx" ON "CustomerSession"("customerId")`,
  `CREATE TABLE IF NOT EXISTS "CustomerToken" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "usedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "CustomerToken_customerId_purpose_idx" ON "CustomerToken"("customerId", "purpose")`,
  `CREATE TABLE IF NOT EXISTS "Favorite" (
    "customerId" TEXT NOT NULL,
    "itemType" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY ("customerId", "itemType", "itemId")
  )`,
  `CREATE INDEX IF NOT EXISTS "Favorite_itemType_itemId_idx" ON "Favorite"("itemType", "itemId")`,
  `CREATE TABLE IF NOT EXISTS "CustomerInquiry" (
    "inquiryId" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "CustomerInquiry_customerId_createdAt_idx" ON "CustomerInquiry"("customerId", "createdAt")`,
  // Client reviews (D-44)
  `CREATE TABLE IF NOT EXISTS "Review" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT '',
    "avatar" TEXT NOT NULL DEFAULT 'man',
    "displayName" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "reviewedAt" DATETIME,
    "reviewedById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Review_customerId_key" ON "Review"("customerId")`,
  `CREATE INDEX IF NOT EXISTS "Review_status_reviewedAt_idx" ON "Review"("status", "reviewedAt")`,
  // Pixxi CRM integration (additive tables; zero ALTER TABLE on existing DBs)
  `CREATE TABLE IF NOT EXISTS "PixxiLink" (
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "pixxiId" TEXT NOT NULL,
    "pixxiNumericId" TEXT,
    "listingType" TEXT NOT NULL,
    "syncStatus" TEXT NOT NULL DEFAULT 'ACTIVE',
    "contentHash" TEXT NOT NULL DEFAULT '',
    "lastSyncedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    PRIMARY KEY ("entityType", "entityId")
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "PixxiLink_pixxiId_key" ON "PixxiLink"("pixxiId")`,
  `CREATE INDEX IF NOT EXISTS "PixxiLink_listingType_syncStatus_idx" ON "PixxiLink"("listingType", "syncStatus")`,
  `CREATE TABLE IF NOT EXISTS "PixxiLeadOutbox" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "inquiryId" TEXT NOT NULL,
    "formId" TEXT NOT NULL DEFAULT '',
    "formName" TEXT NOT NULL DEFAULT '',
    "pixxiPropertyId" TEXT,
    "payload" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastError" TEXT,
    "sentAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "PixxiLeadOutbox_inquiryId_key" ON "PixxiLeadOutbox"("inquiryId")`,
  `CREATE INDEX IF NOT EXISTS "PixxiLeadOutbox_status_nextAttemptAt_idx" ON "PixxiLeadOutbox"("status", "nextAttemptAt")`,
  `CREATE TABLE IF NOT EXISTS "PixxiSyncRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "trigger" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RUNNING',
    "fetched" INTEGER NOT NULL DEFAULT 0,
    "created" INTEGER NOT NULL DEFAULT 0,
    "updated" INTEGER NOT NULL DEFAULT 0,
    "archived" INTEGER NOT NULL DEFAULT 0,
    "errors" INTEGER NOT NULL DEFAULT 0,
    "message" TEXT NOT NULL DEFAULT '',
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" DATETIME
  )`,
  `CREATE INDEX IF NOT EXISTS "PixxiSyncRun_startedAt_idx" ON "PixxiSyncRun"("startedAt")`,
]

/**
 * Idempotent nullable columns added after initial deployment (D-64).
 * Checked via PRAGMA table_info in ensureSchema() so existing SQLite databases upgrade safely.
 */
export const ADDITIVE_COLUMNS: readonly { table: string; column: string; definition: string }[] = [
  { table: 'Property', column: 'permitQrUrl', definition: 'TEXT' },
]
