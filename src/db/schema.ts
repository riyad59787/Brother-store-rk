import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  numeric,
  pgTable,
   primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// 1. Admins / Users table (linked to Firebase Auth UID)
export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull(),
    displayName: text('display_name'),
    role: text('role').notNull().default('admin'), // 'super_admin' | 'admin' | 'reviewer'
    passwordHash: text('password_hash'), // Optional secondary scrypt hash; never plaintext
    isActive: boolean('is_active').notNull().default(true),
    lastLoginAt: timestamp('last_login_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('users_uid_idx').on(table.uid),
    index('users_email_idx').on(table.email),
  ]
);

// 2. Developers / Publishers table
export const developers = pgTable(
  'developers',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    nameBn: text('name_bn'),
    websiteUrl: text('website_url'),
    supportEmail: text('support_email'),
    verifiedPublisher: boolean('verified_publisher').notNull().default(false),
    authorizationStatus: text('authorization_status').notNull().default('authorized'), // 'owned' | 'authorized' | 'official_link_only'
    bio: text('bio'),
    bioBn: text('bio_bn'),
    country: text('country'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('developers_slug_idx').on(table.slug),
    index('developers_name_idx').on(table.name),
  ]
);

// 3. Categories table
export const categories = pgTable(
  'categories',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    nameBn: text('name_bn').notNull(),
    description: text('description'),
    descriptionBn: text('description_bn'),
    categoryType: text('category_type').notNull().default('app'), // 'app' | 'game'
    iconName: text('icon_name').notNull().default('Grid'),
    displayOrder: integer('display_order').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('categories_slug_idx').on(table.slug),
    index('categories_type_idx').on(table.categoryType),
  ]
);

// 4. Apps table
export const apps = pgTable(
  'apps',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    nameBn: text('name_bn'),
    packageName: text('package_name').notNull().unique(),
    developerId: integer('developer_id')
      .references(() => developers.id, { onDelete: 'restrict' })
      .notNull(),
    appType: text('app_type').notNull().default('app'), // 'app' | 'game'
    shortDescription: text('short_description'),
    shortDescriptionBn: text('short_description_bn'),
    description: text('description').notNull(),
    descriptionBn: text('description_bn'),
    iconKey: text('icon_key').notNull(),
    bannerKey: text('banner_key'),
    status: text('status').notNull().default('draft'), // 'draft' | 'published' | 'unpublished' | 'archived'
    sourceType: text('source_type').notNull().default('first_party'), // 'first_party' | 'admin_upload' | 'partner_authorized' | 'official_external'
    sourceUrl: text('source_url'),
    redistributionAuthorized: boolean('redistribution_authorized').notNull().default(false),
    licenseType: text('license_type').notNull().default('Free / Authorized Redistribution'),
    isFeatured: boolean('is_featured').notNull().default(false),
    downloadCount: integer('download_count').notNull().default(0),
    verifiedRating: numeric('verified_rating', { precision: 3, scale: 2 }),
    verifiedRatingCount: integer('verified_rating_count').notNull().default(0),
    ageRating: text('age_rating').notNull().default('Everyone'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('apps_slug_idx').on(table.slug),
    uniqueIndex('apps_package_name_idx').on(table.packageName),
    index('apps_status_idx').on(table.status),
    index('apps_type_status_idx').on(table.appType, table.status),
    index('apps_developer_idx').on(table.developerId),
    index('apps_downloads_idx').on(table.downloadCount),
    index('apps_updated_at_idx').on(table.updatedAt),
  ]
);

// 5. App Categories join table (Many-to-Many)
export const appCategories = pgTable(
  'app_categories',
  {
    appId: integer('app_id')
      .references(() => apps.id, { onDelete: 'cascade' })
      .notNull(),
    categoryId: integer('category_id')
      .references(() => categories.id, { onDelete: 'cascade' })
      .notNull(),
    isPrimary: boolean('is_primary').notNull().default(true),
  },
  (table) => [
    primaryKey({ columns: [table.appId, table.categoryId] }),
    index('app_categories_category_idx').on(table.categoryId),
  ]
);

// 6. App Releases table
export const appReleases = pgTable(
  'app_releases',
  {
    id: serial('id').primaryKey(),
    appId: integer('app_id')
      .references(() => apps.id, { onDelete: 'cascade' })
      .notNull(),
    versionName: text('version_name').notNull(),
    versionCode: integer('version_code').notNull(),
    minimumAndroidVersion: text('minimum_android_version').notNull().default('Android 8.0 (API 26)'),
    targetAndroidVersion: text('target_android_version').notNull().default('Android 15 (API 35)'),
    architecture: text('architecture').notNull().default('arm64-v8a, armeabi-v7a'),
    packageFormat: text('package_format').notNull().default('apk'), // 'apk' | 'xapk_split' | 'aab_bundle'
    installNotes: text('install_notes'),
    fileKey: text('file_key').notNull(),
    fileSize: integer('file_size').notNull(), // in bytes
    sha256: text('sha256').notNull(),
    signatureFingerprint: text('signature_fingerprint'),
    changelog: text('changelog').notNull(),
    changelogBn: text('changelog_bn'),
    scanStatus: text('scan_status').notNull().default('quarantined_pending'), // 'quarantined_pending' | 'scanning' | 'verified_clean' | 'unverified_warning' | 'rejected_malware'
    scanEngine: text('scan_engine'),
    scanReportSummary: text('scan_report_summary'),
    isQuarantined: boolean('is_quarantined').notNull().default(true),
    externalDownloadUrl: text('external_download_url'),
    publishedAt: timestamp('published_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('app_releases_app_id_idx').on(table.appId),
    index('app_releases_scan_status_idx').on(table.scanStatus),
    index('app_releases_published_at_idx').on(table.publishedAt),
  ]
);

// 7. App Screenshots table
export const appScreenshots = pgTable(
  'app_screenshots',
  {
    id: serial('id').primaryKey(),
    appId: integer('app_id')
      .references(() => apps.id, { onDelete: 'cascade' })
      .notNull(),
    imageKey: text('image_key').notNull(),
    caption: text('caption'),
    captionBn: text('caption_bn'),
    displayOrder: integer('display_order').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('app_screenshots_app_id_idx').on(table.appId)]
);

// 8. Download Events table
export const downloadEvents = pgTable(
  'download_events',
  {
    id: serial('id').primaryKey(),
    appId: integer('app_id')
      .references(() => apps.id, { onDelete: 'cascade' })
      .notNull(),
    releaseId: integer('release_id')
      .references(() => appReleases.id, { onDelete: 'set null' }),
    sessionTokenHash: text('session_token_hash').notNull(),
    ipHash: text('ip_hash').notNull(), // Salted SHA-256 hash for abuse prevention without storing raw PII IP
    userAgentSummary: text('user_agent_summary'),
    deliveryType: text('delivery_type').notNull().default('signed_storage'), // 'signed_storage' | 'official_external'
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('download_events_app_id_idx').on(table.appId),
    index('download_events_created_at_idx').on(table.createdAt),
  ]
);

// 9. Audit Logs table
export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    adminId: integer('admin_id').references(() => users.id, { onDelete: 'set null' }),
    adminEmail: text('admin_email').notNull(),
    action: text('action').notNull(), // e.g., 'APP_CREATE', 'APP_PUBLISH', 'RELEASE_UPLOAD', 'TAKEDOWN_RESOLVE'
    entityType: text('entity_type').notNull(), // 'app' | 'release' | 'takedown' | 'category' | 'auth'
    entityId: text('entity_id'),
    details: text('details'),
    ipHash: text('ip_hash'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('audit_logs_created_at_idx').on(table.createdAt),
    index('audit_logs_entity_idx').on(table.entityType, table.entityId),
  ]
);

// 10. Takedown Requests (Copyright / DMCA / Security reporting)
export const takedownRequests = pgTable(
  'takedown_requests',
  {
    id: serial('id').primaryKey(),
    referenceCode: text('reference_code').notNull().unique(),
    appId: integer('app_id').references(() => apps.id, { onDelete: 'set null' }),
    packageName: text('package_name').notNull(),
    requesterName: text('requester_name').notNull(),
    requesterEmail: text('requester_email').notNull(),
    requesterOrganization: text('requester_organization'),
    requestType: text('request_type').notNull().default('copyright_dmca'), // 'copyright_dmca' | 'trademark' | 'security_vulnerability' | 'unauthorized_redistribution'
    ownershipProof: text('ownership_proof').notNull(),
    description: text('description').notNull(),
    goodFaithDeclaration: boolean('good_faith_declaration').notNull().default(true),
    status: text('status').notNull().default('pending_review'), // 'pending_review' | 'under_investigation' | 'action_taken_removed' | 'rejected'
    adminResolutionNotes: text('admin_resolution_notes'),
    resolvedByAdminId: integer('resolved_by_admin_id').references(() => users.id, { onDelete: 'set null' }),
    resolvedAt: timestamp('resolved_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('takedown_reference_idx').on(table.referenceCode),
    index('takedown_status_idx').on(table.status),
  ]
);

// 11. Persistent Key-Value Store (catalog snapshot, trash recovery, adSettings, VIP requests, promo codes, messages, payment methods)
export const appKvStore = pgTable('app_kv_store', {
  key: text('key').primaryKey(),
  valueJson: text('value_json').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 12. Persistent Media Assets (images & videos uploaded via Admin Panel when S3/R2 object storage is not configured)
export const mediaAssets = pgTable(
  'media_assets',
  {
    id: text('id').primaryKey(),
    filename: text('filename').notNull(),
    mimeType: text('mime_type').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    sha256: text('sha256').notNull(),
    dataBase64: text('data_base64').notNull(),
    createdBy: text('created_by'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('media_assets_created_at_idx').on(table.createdAt)]
);

// Drizzle Relations
export const developersRelations = relations(developers, ({ many }) => ({
  apps: many(apps),
}));

export const appsRelations = relations(apps, ({ one, many }) => ({
  developer: one(developers, {
    fields: [apps.developerId],
    references: [developers.id],
  }),
  appCategories: many(appCategories),
  releases: many(appReleases),
  screenshots: many(appScreenshots),
  downloadEvents: many(downloadEvents),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  appCategories: many(appCategories),
}));

export const appCategoriesRelations = relations(appCategories, ({ one }) => ({
  app: one(apps, {
    fields: [appCategories.appId],
    references: [apps.id],
  }),
  category: one(categories, {
    fields: [appCategories.categoryId],
    references: [categories.id],
  }),
}));

export const appReleasesRelations = relations(appReleases, ({ one }) => ({
  app: one(apps, {
    fields: [appReleases.appId],
    references: [apps.id],
  }),
}));

export const appScreenshotsRelations = relations(appScreenshots, ({ one }) => ({
  app: one(apps, {
    fields: [appScreenshots.appId],
    references: [apps.id],
  }),
}));
