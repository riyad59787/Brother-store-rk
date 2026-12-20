import { Pool } from 'pg';
import crypto from 'crypto';

/**
 * Shared PostgreSQL persistence adapter for Brother Store RK.
 * Supports both Cloud SQL / AI Studio (`SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`)
 * and standard serverless hosting (`DATABASE_URL` — Vercel Postgres, Neon, Supabase, Railway).
 *
 * Strictly non-destructive:
 * - Never drops, truncates, or resets production tables.
 * - Uses parameterized queries everywhere.
 * - Degrades cleanly to explicit error/fallback reporting if disconnected.
 */

let pgPool: Pool | null = null;
let lastPgCheck: {
  ok: boolean;
  checkedAt: number;
  database: string | null;
  error: string | null;
  hasKvTable: boolean;
  hasMediaTable: boolean;
} = {
  ok: false,
  checkedAt: 0,
  database: null,
  error: null,
  hasKvTable: false,
  hasMediaTable: false,
};

export function isPostgresEnvConfigured(): boolean {
  if (process.env.DATABASE_URL && process.env.DATABASE_URL.trim().startsWith('postgres')) {
    return true;
  }
  return Boolean(
    process.env.SQL_HOST?.trim() &&
      process.env.SQL_USER?.trim() &&
      process.env.SQL_DB_NAME?.trim()
  );
}

export function getPgPool(): Pool | null {
  if (!isPostgresEnvConfigured()) return null;
  if (!pgPool) {
    const databaseUrl = process.env.DATABASE_URL?.trim();
    if (databaseUrl && databaseUrl.startsWith('postgres')) {
      pgPool = new Pool({
        connectionString: databaseUrl,
        max: 8,
        connectionTimeoutMillis: 8000,
        idleTimeoutMillis: 30000,
        ssl:
          process.env.PGSSLMODE === 'disable' || databaseUrl.includes('localhost') || databaseUrl.includes('127.0.0.1')
            ? false
            : { rejectUnauthorized: false },
      });
    } else {
      pgPool = new Pool({
        host: process.env.SQL_HOST,
        user: process.env.SQL_USER,
        password: process.env.SQL_PASSWORD,
        database: process.env.SQL_DB_NAME,
        max: 8,
        connectionTimeoutMillis: 8000,
        idleTimeoutMillis: 30000,
      });
    }
    pgPool.on('error', (err) => {
      console.error('PostgreSQL pool idle error:', err.message);
    });
  }
  return pgPool;
}

export async function getPostgresHealth(force = false) {
  if (!isPostgresEnvConfigured()) {
    return {
      configured: false,
      connected: false,
      database: null,
      hasKvTable: false,
      hasMediaTable: false,
      error: 'PostgreSQL environment variables (DATABASE_URL or SQL_HOST/SQL_USER/SQL_DB_NAME) are not set.',
    };
  }
  if (!force && Date.now() - lastPgCheck.checkedAt < 15000 && lastPgCheck.checkedAt > 0) {
    return {
      configured: true,
      connected: lastPgCheck.ok,
      database: lastPgCheck.database,
      hasKvTable: lastPgCheck.hasKvTable,
      hasMediaTable: lastPgCheck.hasMediaTable,
      error: lastPgCheck.error,
    };
  }
  const pool = getPgPool();
  if (!pool) {
    return {
      configured: false,
      connected: false,
      database: null,
      hasKvTable: false,
      hasMediaTable: false,
      error: 'Unable to create PostgreSQL pool.',
    };
  }
  try {
    const res = await pool.query('SELECT current_database() AS db');
    const tbls = await pool.query(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name IN ('app_kv_store', 'media_assets')`
    );
    const names = new Set(tbls.rows.map((r: any) => r.table_name));
    lastPgCheck = {
      ok: true,
      checkedAt: Date.now(),
      database: res.rows[0]?.db || null,
      error: null,
      hasKvTable: names.has('app_kv_store'),
      hasMediaTable: names.has('media_assets'),
    };
  } catch (err: any) {
    lastPgCheck = {
      ok: false,
      checkedAt: Date.now(),
      database: null,
      error: err?.message || 'PostgreSQL connection failed',
      hasKvTable: false,
      hasMediaTable: false,
    };
  }
  return {
    configured: true,
    connected: lastPgCheck.ok,
    database: lastPgCheck.database,
    hasKvTable: lastPgCheck.hasKvTable,
    hasMediaTable: lastPgCheck.hasMediaTable,
    error: lastPgCheck.error,
  };
}

// ==========================================
// KEY-VALUE PERSISTENCE (app_kv_store)
// ==========================================

export async function pgGetKv<T = any>(key: string): Promise<T | null> {
  const pool = getPgPool();
  if (!pool) return null;
  try {
    const res = await pool.query(
      'SELECT value_json FROM app_kv_store WHERE key = $1 LIMIT 1',
      [key]
    );
    if (!res.rows[0]?.value_json) return null;
    return JSON.parse(res.rows[0].value_json) as T;
  } catch (err: any) {
    if (err?.code !== '42P01') {
      console.warn(`pgGetKv(${key}) warning:`, err?.message || err);
    }
    return null;
  }
}

export async function pgSetKv(key: string, value: any): Promise<boolean> {
  const pool = getPgPool();
  if (!pool) return false;
  try {
    const serialized = JSON.stringify(value);
    await pool.query(
      `INSERT INTO app_kv_store (key, value_json, updated_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (key) DO UPDATE SET value_json = EXCLUDED.value_json, updated_at = NOW()`,
      [key, serialized]
    );
    return true;
  } catch (err: any) {
    console.warn(`pgSetKv(${key}) warning:`, err?.message || err);
    return false;
  }
}

// ==========================================
// MEDIA ASSETS PERSISTENCE (media_assets)
// ==========================================

export interface StoredMediaAsset {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  dataBase64: string;
  createdBy?: string | null;
  createdAt?: string;
}

export async function pgSaveMediaAsset(params: {
  id: string;
  filename: string;
  mimeType: string;
  buffer: Buffer;
  createdBy?: string;
}): Promise<{ saved: boolean; sha256: string; error?: string }> {
  const pool = getPgPool();
  const sha256 = crypto.createHash('sha256').update(params.buffer).digest('hex');
  if (!pool) {
    return { saved: false, sha256, error: 'PostgreSQL is not configured' };
  }
  try {
    const dataBase64 = params.buffer.toString('base64');
    await pool.query(
      `INSERT INTO media_assets (id, filename, mime_type, size_bytes, sha256, data_base64, created_by, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
       ON CONFLICT (id) DO UPDATE SET
         filename = EXCLUDED.filename,
         mime_type = EXCLUDED.mime_type,
         size_bytes = EXCLUDED.size_bytes,
         sha256 = EXCLUDED.sha256,
         data_base64 = EXCLUDED.data_base64`,
      [
        params.id,
        params.filename,
        params.mimeType,
        params.buffer.length,
        sha256,
        dataBase64,
        params.createdBy || null,
      ]
    );
    return { saved: true, sha256 };
  } catch (err: any) {
    console.warn('pgSaveMediaAsset warning:', err?.message || err);
    return { saved: false, sha256, error: err?.message || 'Failed to save media asset to PostgreSQL' };
  }
}

export async function pgGetMediaAsset(id: string): Promise<StoredMediaAsset | null> {
  const pool = getPgPool();
  if (!pool) return null;
  try {
    const res = await pool.query(
      `SELECT id, filename, mime_type, size_bytes, sha256, data_base64, created_by, created_at
       FROM media_assets WHERE id = $1 LIMIT 1`,
      [id]
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      filename: row.filename,
      mimeType: row.mime_type,
      sizeBytes: row.size_bytes,
      sha256: row.sha256,
      dataBase64: row.data_base64,
      createdBy: row.created_by,
      createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
    };
  } catch (err: any) {
    if (err?.code !== '42P01') {
      console.warn('pgGetMediaAsset warning:', err?.message || err);
    }
    return null;
  }
}

// ==========================================
// RELATIONAL APPS TABLE SYNC (apps, app_releases, app_screenshots, app_categories)
// Keeps normalized SQL tables in sync alongside full JSON snapshot in app_kv_store.
// ==========================================

export async function pgUpsertAppRelational(params: {
  app: any;
  categoryIds?: number[];
  releases?: any[];
  screenshots?: any[];
}): Promise<boolean> {
  const pool = getPgPool();
  if (!pool) return false;
  const { app } = params;
  if (!app || !app.slug || !app.packageName) return false;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Ensure referenced developer exists; default to first available developer id
    let devId = Number(app.developerId) || 1;
    const devCheck = await client.query('SELECT id FROM developers WHERE id = $1', [devId]);
    if (devCheck.rowCount === 0) {
      const anyDev = await client.query('SELECT id FROM developers ORDER BY id LIMIT 1');
      if (anyDev.rowCount && anyDev.rows[0]?.id) {
        devId = anyDev.rows[0].id;
      } else {
        await client.query('ROLLBACK');
        return false;
      }
    }

    const upsertRes = await client.query(
      `INSERT INTO apps (
        slug, name, name_bn, package_name, developer_id, app_type,
        short_description, short_description_bn, description, description_bn,
        icon_key, banner_key, status, source_type, source_url,
        redistribution_authorized, license_type, is_featured, download_count,
        verified_rating, verified_rating_count, age_rating, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10,
        $11, $12, $13, $14, $15,
        $16, $17, $18, $19,
        $20, $21, $22, COALESCE($23::timestamptz, NOW()), NOW()
      )
      ON CONFLICT (slug) DO UPDATE SET
        name = EXCLUDED.name,
        name_bn = EXCLUDED.name_bn,
        package_name = EXCLUDED.package_name,
        developer_id = EXCLUDED.developer_id,
        app_type = EXCLUDED.app_type,
        short_description = EXCLUDED.short_description,
        short_description_bn = EXCLUDED.short_description_bn,
        description = EXCLUDED.description,
        description_bn = EXCLUDED.description_bn,
        icon_key = EXCLUDED.icon_key,
        banner_key = EXCLUDED.banner_key,
        status = EXCLUDED.status,
        source_type = EXCLUDED.source_type,
        source_url = EXCLUDED.source_url,
        redistribution_authorized = EXCLUDED.redistribution_authorized,
        license_type = EXCLUDED.license_type,
        is_featured = EXCLUDED.is_featured,
        download_count = EXCLUDED.download_count,
        age_rating = EXCLUDED.age_rating,
        updated_at = NOW()
      RETURNING id`,
      [
        app.slug,
        app.name,
        app.nameBn || null,
        app.packageName,
        devId,
        app.appType === 'game' ? 'game' : 'app',
        app.shortDescription || null,
        app.shortDescriptionBn || null,
        app.description || '',
        app.descriptionBn || null,
        app.iconKey || '',
        app.bannerKey || null,
        app.status || 'published',
        app.sourceType || 'admin_upload',
        app.sourceUrl || null,
        Boolean(app.redistributionAuthorized),
        app.licenseType || 'Authorized Redistribution',
        Boolean(app.isFeatured),
        Number(app.downloadCount) || 0,
        app.verifiedRating ? String(app.verifiedRating) : null,
        Number(app.verifiedRatingCount) || 0,
        app.ageRating || 'Everyone',
        app.createdAt || null,
      ]
    );

    const sqlAppId: number = upsertRes.rows[0].id;

    // Sync categories safely
    if (Array.isArray(params.categoryIds) && params.categoryIds.length > 0) {
      const validCats = await client.query(
        'SELECT id FROM categories WHERE id = ANY($1::int[])',
        [params.categoryIds.map(Number).filter(Boolean)]
      );
      if (validCats.rowCount && validCats.rowCount > 0) {
        await client.query('DELETE FROM app_categories WHERE app_id = $1', [sqlAppId]);
        for (let i = 0; i < validCats.rows.length; i++) {
          await client.query(
            `INSERT INTO app_categories (app_id, category_id, is_primary)
             VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
            [sqlAppId, validCats.rows[i].id, i === 0]
          );
        }
      }
    }

    // Sync screenshots safely
    if (Array.isArray(params.screenshots) && params.screenshots.length > 0) {
      await client.query('DELETE FROM app_screenshots WHERE app_id = $1', [sqlAppId]);
      for (let i = 0; i < params.screenshots.length; i++) {
        const s = params.screenshots[i];
        await client.query(
          `INSERT INTO app_screenshots (app_id, image_key, caption, caption_bn, display_order)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            sqlAppId,
            s.imageKey || s,
            s.caption || null,
            s.captionBn || null,
            s.displayOrder || i + 1,
          ]
        );
      }
    }

    // Sync latest release safely (only upsert if matching version_code not present, or update latest)
    if (Array.isArray(params.releases) && params.releases.length > 0) {
      const rel = params.releases[0];
      const existingRel = await client.query(
        'SELECT id FROM app_releases WHERE app_id = $1 AND version_name = $2 LIMIT 1',
        [sqlAppId, rel.versionName]
      );
      if (existingRel.rowCount && existingRel.rows[0]?.id) {
        await client.query(
          `UPDATE app_releases SET
             version_code = $1,
             minimum_android_version = $2,
             file_size = $3,
             sha256 = $4,
             changelog = $5,
             external_download_url = $6,
             is_quarantined = $7
           WHERE id = $8`,
          [
            Number(rel.versionCode) || 1,
            rel.minimumAndroidVersion || 'Android 5.0+ (API 21)',
            Number(rel.fileSize) || 0,
            rel.sha256 || '',
            rel.changelog || '',
            rel.externalDownloadUrl || null,
            Boolean(rel.isQuarantined),
            existingRel.rows[0].id,
          ]
        );
      } else {
        await client.query(
          `INSERT INTO app_releases (
             app_id, version_name, version_code, minimum_android_version,
             target_android_version, architecture, package_format, install_notes,
             file_key, file_size, sha256, signature_fingerprint,
             changelog, changelog_bn, scan_status, scan_engine,
             scan_report_summary, is_quarantined, external_download_url, published_at
           ) VALUES (
             $1, $2, $3, $4,
             $5, $6, $7, $8,
             $9, $10, $11, $12,
             $13, $14, $15, $16,
             $17, $18, $19, COALESCE($20::timestamptz, NOW())
           )`,
          [
            sqlAppId,
            rel.versionName || '1.0.0',
            Number(rel.versionCode) || 1,
            rel.minimumAndroidVersion || 'Android 5.0+ (API 21)',
            rel.targetAndroidVersion || 'Android 15 (API 35)',
            rel.architecture || 'arm64-v8a, armeabi-v7a',
            rel.packageFormat || 'apk',
            rel.installNotes || null,
            rel.fileKey || '',
            Number(rel.fileSize) || 0,
            rel.sha256 || '',
            rel.signatureFingerprint || null,
            rel.changelog || '',
            rel.changelogBn || null,
            rel.scanStatus || 'verified_clean',
            rel.scanEngine || null,
            rel.scanReportSummary || null,
            Boolean(rel.isQuarantined),
            rel.externalDownloadUrl || null,
            rel.publishedAt || null,
          ]
        );
      }
    }

    await client.query('COMMIT');
    return true;
  } catch (err: any) {
    await client.query('ROLLBACK').catch(() => {});
    console.warn(`pgUpsertAppRelational(${app.slug}) warning:`, err?.message || err);
    return false;
  } finally {
    client.release();
  }
}

export async function pgSetAppStatusRelational(slug: string, status: string): Promise<boolean> {
  const pool = getPgPool();
  if (!pool) return false;
  try {
    await pool.query('UPDATE apps SET status = $1, updated_at = NOW() WHERE slug = $2', [
      status,
      slug,
    ]);
    return true;
  } catch (err: any) {
    console.warn(`pgSetAppStatusRelational(${slug}) warning:`, err?.message || err);
    return false;
  }
}

export async function pgDeleteAppRelational(slug: string): Promise<boolean> {
  const pool = getPgPool();
  if (!pool) return false;
  try {
    await pool.query('DELETE FROM apps WHERE slug = $1', [slug]);
    return true;
  } catch (err: any) {
    console.warn(`pgDeleteAppRelational(${slug}) warning:`, err?.message || err);
    return false;
  }
}
