import crypto from 'crypto';

export type ServerDownloadJobStatus =
  | 'connecting'
  | 'downloading'
  | 'completed'
  | 'failed'
  | 'external_untracked';

export interface DownloadJobSnapshot {
  jobId: string;
  fileName: string;
  appName?: string;
  sourceType: 'signed_vault' | 'mediafire_direct' | 'external_untracked';
  status: ServerDownloadJobStatus;
  bytesSent: number;
  totalBytes: number;
  percent: number | null; // null when totalBytes is genuinely unknown (never fake!)
  speedBps: number;
  peakSpeedBps: number;
  etaSeconds: number | null;
  startedAt: number;
  updatedAt: number;
  errorMessage?: string;
}

interface InternalJob extends DownloadJobSnapshot {
  lastSampleTime: number;
  lastSampleBytes: number;
  listeners: Set<(snap: DownloadJobSnapshot) => void>;
}

const activeJobs = new Map<string, InternalJob>();
const JOB_TTL_MS = 10 * 60 * 1000;

function pruneOldJobs() {
  const now = Date.now();
  for (const [id, job] of activeJobs.entries()) {
    if (now - job.updatedAt > JOB_TTL_MS) {
      job.listeners.clear();
      activeJobs.delete(id);
    }
  }
}

setInterval(pruneOldJobs, 60_000).unref();

export function createDownloadJob(params: {
  jobId?: string;
  fileName: string;
  appName?: string;
  sourceType: 'signed_vault' | 'mediafire_direct' | 'external_untracked';
  totalBytes?: number;
  status?: ServerDownloadJobStatus;
}): DownloadJobSnapshot {
  pruneOldJobs();
  const jobId =
    params.jobId && /^[a-zA-Z0-9_-]{8,80}$/.test(params.jobId)
      ? params.jobId
      : `dl_${crypto.randomBytes(10).toString('hex')}`;
  const now = Date.now();
  const totalBytes = Math.max(0, Number(params.totalBytes || 0));
  const job: InternalJob = {
    jobId,
    fileName: params.fileName,
    appName: params.appName,
    sourceType: params.sourceType,
    status: params.status || 'connecting',
    bytesSent: 0,
    totalBytes,
    percent: totalBytes > 0 ? 0 : null,
    speedBps: 0,
    peakSpeedBps: 0,
    etaSeconds: null,
    startedAt: now,
    updatedAt: now,
    lastSampleTime: now,
    lastSampleBytes: 0,
    listeners: new Set(),
  };
  activeJobs.set(jobId, job);
  return toSnapshot(job);
}

function toSnapshot(job: InternalJob): DownloadJobSnapshot {
  return {
    jobId: job.jobId,
    fileName: job.fileName,
    appName: job.appName,
    sourceType: job.sourceType,
    status: job.status,
    bytesSent: job.bytesSent,
    totalBytes: job.totalBytes,
    percent: job.percent,
    speedBps: job.speedBps,
    peakSpeedBps: job.peakSpeedBps,
    etaSeconds: job.etaSeconds,
    startedAt: job.startedAt,
    updatedAt: job.updatedAt,
    errorMessage: job.errorMessage,
  };
}

function notify(job: InternalJob) {
  const snap = toSnapshot(job);
  for (const listener of job.listeners) {
    try {
      listener(snap);
    } catch {
      // ignore closed listener errors
    }
  }
}

export function getDownloadJobSnapshot(jobId: string): DownloadJobSnapshot | null {
  const job = activeJobs.get(jobId);
  return job ? toSnapshot(job) : null;
}

export function subscribeDownloadJob(
  jobId: string,
  listener: (snap: DownloadJobSnapshot) => void
): () => void {
  const job = activeJobs.get(jobId);
  if (!job) {
    return () => {};
  }
  job.listeners.add(listener);
  listener(toSnapshot(job));
  return () => {
    job.listeners.delete(listener);
  };
}

export function updateDownloadJobProgress(
  jobId: string,
  deltaBytes: number,
  knownTotalBytes?: number
) {
  const job = activeJobs.get(jobId);
  if (!job) return;
  const now = Date.now();
  job.status = 'downloading';
  job.bytesSent += deltaBytes;
  if (knownTotalBytes && knownTotalBytes > 0) {
    job.totalBytes = knownTotalBytes;
  }

  const dtSec = (now - job.lastSampleTime) / 1000;
  if (dtSec >= 0.08 || (job.totalBytes > 0 && job.bytesSent >= job.totalBytes)) {
    const instSpeed =
      dtSec > 0 ? (job.bytesSent - job.lastSampleBytes) / dtSec : 0;
    job.speedBps =
      job.speedBps > 0
        ? job.speedBps * 0.6 + instSpeed * 0.4
        : instSpeed;
    if (job.speedBps > job.peakSpeedBps) {
      job.peakSpeedBps = job.speedBps;
    }
    job.lastSampleTime = now;
    job.lastSampleBytes = job.bytesSent;

    if (job.totalBytes > 0) {
      job.percent = Math.min(99, Math.round((job.bytesSent / job.totalBytes) * 100));
      job.etaSeconds =
        job.speedBps > 0 && job.totalBytes > job.bytesSent
          ? (job.totalBytes - job.bytesSent) / job.speedBps
          : 0;
    } else {
      job.percent = null;
      job.etaSeconds = null;
    }
    job.updatedAt = now;
    notify(job);
  }
}

export function completeDownloadJob(jobId: string) {
  const job = activeJobs.get(jobId);
  if (!job) return;
  const now = Date.now();
  const totalElapsedSec = Math.max(0.05, (now - job.startedAt) / 1000);
  if (job.bytesSent > 0 && job.totalBytes === 0) {
    job.totalBytes = job.bytesSent;
  }
  const avgSpeed = job.bytesSent / totalElapsedSec;
  job.speedBps = Math.max(job.speedBps, avgSpeed);
  job.peakSpeedBps = Math.max(job.peakSpeedBps, job.speedBps);
  job.percent = 100;
  job.etaSeconds = 0;
  job.status = 'completed';
  job.updatedAt = now;
  notify(job);
}

export function failDownloadJob(jobId: string, message: string) {
  const job = activeJobs.get(jobId);
  if (!job) return;
  job.status = 'failed';
  job.errorMessage = message;
  job.etaSeconds = null;
  job.updatedAt = Date.now();
  notify(job);
}

// ==========================================
// SSRF-SAFE MEDIAFIRE LINK INSPECTION
// ==========================================

function isPrivateOrLocalHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (
    h === 'localhost' ||
    h === '0.0.0.0' ||
    h === '::1' ||
    h.endsWith('.local') ||
    h.endsWith('.internal')
  ) {
    return true;
  }
  if (/^127\./.test(h) || /^10\./.test(h) || /^169\.254\./.test(h)) return true;
  if (/^192\.168\./.test(h)) return true;
  const m172 = h.match(/^172\.(\d+)\./);
  if (m172) {
    const second = Number(m172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

export function isValidMediaFireHost(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    if (isPrivateOrLocalHost(host)) return null;
    const isMediaFire =
      host === 'mediafire.com' || host.endsWith('.mediafire.com');
    return isMediaFire ? parsed : null;
  } catch {
    return null;
  }
}

export interface MediaFireInspectionResult {
  isMediaFire: boolean;
  supportsDirectStream: boolean;
  trackingMode: 'server_stream' | 'external_untracked';
  directUrl: string | null;
  contentLength: number;
  contentType: string;
  supportsRange: boolean;
  fileName: string | null;
  reason: string;
}

export async function inspectMediaFireUrl(
  rawUrl: string
): Promise<MediaFireInspectionResult> {
  const parsed = isValidMediaFireHost(rawUrl);
  if (!parsed) {
    return {
      isMediaFire: false,
      supportsDirectStream: false,
      trackingMode: 'external_untracked',
      directUrl: null,
      contentLength: 0,
      contentType: '',
      supportsRange: false,
      fileName: null,
      reason: 'Not a MediaFire URL; opening natively in Chrome.',
    };
  }

  // Only allow direct streaming if the URL already points to a MediaFire binary download server
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const headRes = await fetch(parsed.toString(), {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 BrotherStoreDownloadCheck/1.0',
      },
    });
    const finalParsed = isValidMediaFireHost(headRes.url || parsed.toString());
    if (!finalParsed) {
      return {
        isMediaFire: true,
        supportsDirectStream: false,
        trackingMode: 'external_untracked',
        directUrl: null,
        contentLength: 0,
        contentType: '',
        supportsRange: false,
        fileName: null,
        reason: 'MediaFire redirected outside allowed hosts; using native Chrome download.',
      };
    }

    const ct = (headRes.headers.get('content-type') || '').toLowerCase();
    const cl = parseInt(headRes.headers.get('content-length') || '0', 10) || 0;
    const ar = (headRes.headers.get('accept-ranges') || '').toLowerCase();
    const cd = headRes.headers.get('content-disposition') || '';
    const fnMatch = cd.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
    const fileName = fnMatch?.[1] ? decodeURIComponent(fnMatch[1]) : null;

    if (headRes.ok && ct && !ct.includes('text/html') && !ct.includes('text/plain')) {
      return {
        isMediaFire: true,
        supportsDirectStream: true,
        trackingMode: 'server_stream',
        directUrl: finalParsed.toString(),
        contentLength: cl,
        contentType: ct,
        supportsRange: ar.includes('bytes'),
        fileName,
        reason: 'Direct MediaFire binary stream confirmed.',
      };
    }

    return {
      isMediaFire: true,
      supportsDirectStream: false,
      trackingMode: 'external_untracked',
      directUrl: null,
      contentLength: 0,
      contentType: ct,
      supportsRange: false,
      fileName: null,
      reason:
        'MediaFire returned an HTML landing page instead of a direct file stream. Chrome native download will open the original link honestly without fake progress.',
    };
  } catch (err: any) {
    return {
      isMediaFire: true,
      supportsDirectStream: false,
      trackingMode: 'external_untracked',
      directUrl: null,
      contentLength: 0,
      contentType: '',
      supportsRange: false,
      fileName: null,
      reason:
        err?.name === 'AbortError'
          ? 'MediaFire link check timed out; using Chrome native download.'
          : 'MediaFire did not expose direct stream metadata; using Chrome native download.',
    };
  } finally {
    clearTimeout(timeout);
  }
}
