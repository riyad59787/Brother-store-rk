import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { isS3Configured } from './storage.ts';
import { pgSaveMediaAsset, pgGetMediaAsset, isPostgresEnvConfigured } from '../db/pgPersistence.ts';

/**
 * Permanent Media Storage Service for Brother Store RK
 *
 * Priority order:
 *  1. S3-compatible object storage (Cloudflare R2, Supabase Storage S3, AWS S3)
 *     when S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_ENDPOINT are set.
 *  2. PostgreSQL `media_assets` table (survives Vercel/container redeploys!).
 *  3. Local filesystem `public/uploads` ONLY as a last-resort cache (ephemeral on Vercel).
 *
 * Strict security validation:
 *  - Allowlist safe image/video extensions & MIME types only (blocks .html, .svg, .js, etc.).
 *  - Magic-byte header verification on binary payloads.
 *  - Safe randomized IDs (no path traversal).
 */

const ALLOWED_MEDIA: Record<string, { ext: string; mime: string; kind: 'image' | 'video' }> = {
  '.png': { ext: '.png', mime: 'image/png', kind: 'image' },
  '.jpg': { ext: '.jpg', mime: 'image/jpeg', kind: 'image' },
  '.jpeg': { ext: '.jpg', mime: 'image/jpeg', kind: 'image' },
  '.webp': { ext: '.webp', mime: 'image/webp', kind: 'image' },
  '.gif': { ext: '.gif', mime: 'image/gif', kind: 'image' },
  '.mp4': { ext: '.mp4', mime: 'video/mp4', kind: 'video' },
  '.webm': { ext: '.webm', mime: 'video/webm', kind: 'video' },
};

const MIME_TO_EXT: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
};

function matchesMagicBytes(buf: Buffer, ext: string): boolean {
  if (buf.length < 12) return false;
  switch (ext) {
    case '.png':
      return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    case '.jpg':
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case '.gif':
      return buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38;
    case '.webp':
      return (
        buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buf.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case '.webm':
      return buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
    case '.mp4':
      return buf.subarray(4, 8).toString('ascii') === 'ftyp';
    default:
      return false;
  }
}

let mediaS3Client: S3Client | null = null;
function getMediaS3Client(): S3Client | null {
  if (!isS3Configured()) return null;
  if (!mediaS3Client) {
    mediaS3Client = new S3Client({
      region: process.env.S3_REGION || 'auto',
      endpoint: process.env.S3_ENDPOINT,
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID!,
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
      },
      forcePathStyle: true,
    });
  }
  return mediaS3Client;
}

export function getMediaStorageMode(): {
  provider: 's3_compatible' | 'postgres_media_assets' | 'local_ephemeral_disk';
  durable: boolean;
  label: string;
} {
  if (isS3Configured()) {
    return {
      provider: 's3_compatible',
      durable: true,
      label: `S3 / Object Storage (${process.env.S3_BUCKET})`,
    };
  }
  if (isPostgresEnvConfigured()) {
    return {
      provider: 'postgres_media_assets',
      durable: true,
      label: 'PostgreSQL Persistent Media Store (media_assets)',
    };
  }
  return {
    provider: 'local_ephemeral_disk',
    durable: false,
    label: 'Local Ephemeral Disk (public/uploads — lost on redeploy!)',
  };
}

export async function saveUploadedMedia(params: {
  filename?: string;
  dataBase64: string;
  mediaType?: string;
  createdBy?: string;
}): Promise<{
  url: string;
  id: string;
  filename: string;
  size: number;
  mimeType: string;
  mediaType: 'image' | 'video';
  storageProvider: 's3_compatible' | 'postgres_media_assets' | 'local_ephemeral_disk';
  durable: boolean;
  warning?: string;
}> {
  const matches = params.dataBase64.match(/^data:([A-Za-z0-9.+\-\/]+);base64,(.+)$/);
  const declaredMime = matches ? matches[1].toLowerCase() : '';
  const base64Clean = matches ? matches[2] : params.dataBase64;
  const buffer = Buffer.from(base64Clean, 'base64');

  if (!buffer.length) {
    throw new Error('Empty media payload.');
  }

  const rawExt = path.extname(params.filename || '').toLowerCase();
  const resolvedExt = MIME_TO_EXT[declaredMime] || rawExt || '';
  const spec = ALLOWED_MEDIA[resolvedExt];

  if (!spec) {
    throw new Error(
      'Unsupported file type. Only PNG, JPG, WebP, GIF images and MP4/WebM videos are allowed.'
    );
  }

  const maxBytes = spec.kind === 'video' ? 25 * 1024 * 1024 : 10 * 1024 * 1024;
  if (buffer.length > maxBytes) {
    throw new Error(
      `File exceeds ${spec.kind === 'video' ? '25MB' : '10MB'} limit for persistent storage.`
    );
  }

  if (!matchesMagicBytes(buffer, spec.ext)) {
    throw new Error('File content does not match the declared image/video format.');
  }

  const baseName = path
    .basename(params.filename || 'media', path.extname(params.filename || ''))
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 28) || 'media';
  const id = `${baseName}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  const uniqueName = `${id}${spec.ext}`;

  // 1. S3-Compatible Object Storage (Cloudflare R2 / Supabase Storage / AWS S3)
  const s3 = getMediaS3Client();
  if (s3 && process.env.S3_BUCKET) {
    const objectKey = `media/${uniqueName}`;
    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: objectKey,
        Body: buffer,
        ContentType: spec.mime,
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );
    const publicBase = (process.env.S3_PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');
    const publicUrl = publicBase
      ? `${publicBase}/${objectKey}`
      : `${(process.env.S3_ENDPOINT || '').replace(/\/+$/, '')}/${process.env.S3_BUCKET}/${objectKey}`;
    return {
      url: publicUrl,
      id: uniqueName,
      filename: uniqueName,
      size: buffer.length,
      mimeType: spec.mime,
      mediaType: spec.kind,
      storageProvider: 's3_compatible',
      durable: true,
    };
  }

  // 2. PostgreSQL Persistent Media Assets table (survives Vercel redeploys!)
  const pgResult = await pgSaveMediaAsset({
    id: uniqueName,
    filename: uniqueName,
    mimeType: spec.mime,
    buffer,
    createdBy: params.createdBy,
  });

  if (pgResult.saved) {
    // Optionally write local cache copy if filesystem is writable (non-fatal)
    try {
      const targetDir = path.join(process.cwd(), 'public', 'uploads');
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, uniqueName), buffer);
    } catch {
      // Read-only serverless filesystem is fine — PostgreSQL holds the real copy!
    }
    return {
      url: `/api/media/${encodeURIComponent(uniqueName)}`,
      id: uniqueName,
      filename: uniqueName,
      size: buffer.length,
      mimeType: spec.mime,
      mediaType: spec.kind,
      storageProvider: 'postgres_media_assets',
      durable: true,
    };
  }

  // 3. Last-resort local disk fallback (with explicit durability warning)
  const targetDir = path.join(process.cwd(), 'public', 'uploads');
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, uniqueName), buffer);
  return {
    url: `/uploads/${uniqueName}`,
    id: uniqueName,
    filename: uniqueName,
    size: buffer.length,
    mimeType: spec.mime,
    mediaType: spec.kind,
    storageProvider: 'local_ephemeral_disk',
    durable: false,
    warning:
      'Stored on temporary local disk only. Configure S3_* or PostgreSQL media_assets for permanent persistence across Vercel redeploys.',
  };
}

export async function loadMediaAssetById(rawId: string): Promise<{
  buffer: Buffer;
  mimeType: string;
  sha256: string;
  filename: string;
} | null> {
  const safeId = path.basename(rawId).replace(/[^a-zA-Z0-9._-]/g, '');
  if (!safeId || safeId !== rawId) return null;
  const ext = path.extname(safeId).toLowerCase();
  const spec = ALLOWED_MEDIA[ext];
  if (!spec) return null;

  // 1. Check PostgreSQL first (authoritative persistent store)
  const asset = await pgGetMediaAsset(safeId);
  if (asset && asset.dataBase64) {
    return {
      buffer: Buffer.from(asset.dataBase64, 'base64'),
      mimeType: spec.mime,
      sha256: asset.sha256,
      filename: asset.filename,
    };
  }

  // 2. Fallback to local uploads cache if present
  const localPath = path.resolve(process.cwd(), 'public', 'uploads', safeId);
  const uploadsRoot = path.resolve(process.cwd(), 'public', 'uploads');
  if (localPath.startsWith(uploadsRoot) && fs.existsSync(localPath)) {
    const buffer = fs.readFileSync(localPath);
    const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
    return {
      buffer,
      mimeType: spec.mime,
      sha256,
      filename: safeId,
    };
  }

  return null;
}
