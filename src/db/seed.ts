import {
  getCatalogStore,
  getGitCmsStatus,
  commitCatalogStore,
} from '../services/gitJsonStore.ts';
import { getConfiguredAdminPassword } from '../middleware/auth.ts';
import firebaseConfig from '../../firebase-applet-config.json';

let seedPromise: Promise<void> | null = null;
let isSeeded = false;

export async function ensureDatabaseSeeded(): Promise<void> {
  if (isSeeded) return;
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      await getCatalogStore();
      isSeeded = true;
    } catch (error) {
      console.error('Error initializing Brother Store database catalog:', error);
    } finally {
      seedPromise = null;
    }
  })();

  return seedPromise;
}

export async function getAutoConfiguredSystemReport() {
  const store = await getCatalogStore();
  const cmsStatus = getGitCmsStatus();
  const pgActive = Boolean(cmsStatus.postgresConnected);
  const engineLabel = pgActive
    ? 'PostgreSQL Persistent Store (app_kv_store + Relational Tables) + Local Mirror'
    : 'Local JSON File Store (data/catalog.json — EPHEMERAL on Vercel without DATABASE_URL/SQL_*)';
  const rowStatus = pgActive ? 'persistent_postgresql' : 'local_json_only';

  const tables = [
    {
      table: 'users (admin_users)',
      engine: engineLabel,
      rowCount: (store.adminUsers || []).length,
      status: rowStatus,
      description: 'RBAC Administrators & Super Admins linked to Firebase UID',
    },
    {
      table: 'public_users',
      engine: engineLabel,
      rowCount: (store.publicUsers || []).length,
      status: rowStatus,
      description: 'Registered user accounts & BIP/Premium expiration records',
    },
    {
      table: 'user_downloads',
      engine: engineLabel,
      rowCount: (store.userDownloads || []).length,
      status: rowStatus,
      description: 'Authenticated user APK & XAPK download history logs',
    },
    {
      table: 'developers',
      engine: engineLabel,
      rowCount: (store.developers || []).length,
      status: rowStatus,
      description: 'Verified Android publishers and studio profiles',
    },
    {
      table: 'categories',
      engine: engineLabel,
      rowCount: (store.categories || []).length,
      status: rowStatus,
      description: 'Bilingual (EN/BN) application and game taxonomy',
    },
    {
      table: 'apps',
      engine: engineLabel,
      rowCount: (store.apps || []).length,
      status: rowStatus,
      description: 'Published and draft Android APK/XAPK catalog records',
    },
    {
      table: 'app_releases',
      engine: engineLabel,
      rowCount: (store.releases || []).length,
      status: rowStatus,
      description: 'Versioned binary releases, SHA-256 digests & MediaFire URLs',
    },
    {
      table: 'app_screenshots',
      engine: engineLabel,
      rowCount: (store.screenshots || []).length,
      status: rowStatus,
      description: 'High-resolution application preview gallery assets',
    },
    {
      table: 'audit_logs',
      engine: engineLabel,
      rowCount: (store.auditLogs || []).length,
      status: rowStatus,
      description: 'Administrative security & mutation audit trail',
    },
    {
      table: 'takedown_requests',
      engine: engineLabel,
      rowCount: (store.takedownRequests || []).length,
      status: rowStatus,
      description: 'DMCA copyright & vulnerability compliance queue',
    },
  ];

  const envVariables = [
    {
      key: 'POSTGRES_DATABASE',
      value: pgActive ? 'Connected (app_kv_store + media_assets active)' : 'NOT connected — configure DATABASE_URL or SQL_* on Vercel',
      status: pgActive ? 'connected' : 'missing',
      scope: 'Permanent Database',
    },
    {
      key: 'FIREBASE_PROJECT_ID',
      value: firebaseConfig.projectId || 'not_set',
      status: firebaseConfig.projectId ? 'configured' : 'missing',
      scope: 'Client Auth & Firestore Mirror',
    },
    {
      key: 'FIREBASE_STORAGE_BUCKET',
      value: firebaseConfig.storageBucket || 'not_set',
      status: firebaseConfig.storageBucket ? 'configured' : 'missing',
      scope: 'Firebase Storage Target',
    },
    {
      key: 'S3_OBJECT_STORAGE',
      value: process.env.S3_BUCKET ? `Configured (${process.env.S3_BUCKET})` : 'Not configured (using PostgreSQL media_assets when connected)',
      status: process.env.S3_BUCKET ? 'configured' : 'optional',
      scope: 'Permanent Image/APK Storage',
    },
    {
      key: 'GITHUB_CMS_SYNC',
      value: cmsStatus.githubSyncConfigured ? `Active (${cmsStatus.githubRepo}@${cmsStatus.githubBranch})` : 'Not configured',
      status: cmsStatus.githubSyncConfigured ? 'configured' : 'optional',
      scope: 'Optional Git Backup Mirror',
    },
    {
      key: 'ADMIN_PASSWORD',
      value: process.env.ADMIN_PASSWORD ? 'Configured via environment variable' : 'Using default env fallback (set ADMIN_PASSWORD in production!)',
      status: process.env.ADMIN_PASSWORD ? 'configured' : 'warning',
      scope: 'Server Admin Auth',
    },
    {
      key: 'DATABASE_CATALOG_STORE',
      value: `${cmsStatus.catalogFilePath} (Rev #${cmsStatus.revision})`,
      status: pgActive ? 'mirrored' : 'local_only',
      scope: 'Local JSON Mirror',
    },
  ];

  return {
    configuredAt: new Date().toISOString(),
    allConfigured: pgActive,
    databaseEngine: engineLabel,
    cmsStatus,
    tables,
    envVariables,
  };
}

export async function triggerAutoConfigureAndRepairDatabase(adminEmail = 'mdrk59787@gmail.com') {
  await commitCatalogStore(
    (draft) => {
      draft.metadata.updatedAt = new Date().toISOString();
    },
    {
      commitMessage: 'chore(db): verify catalog persistence snapshot',
      adminEmail,
    }
  );
  return getAutoConfiguredSystemReport();
}
