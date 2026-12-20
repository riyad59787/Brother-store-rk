import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Download,
  CheckCircle2,
  X,
  Gauge,
  AlertTriangle,
  ShieldCheck,
  ExternalLink,
  RotateCcw,
  Package,
  Info,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { formatBytes } from '../i18n/translations.ts';
import { DownloadAreaAdRotator } from './DownloadAreaAdRotator.tsx';

export interface InAppDownloadRequest {
  url: string;
  streamUrl?: string | null;
  externalUrl?: string | null;
  jobId?: string | null;
  trackingMode?: 'server_stream' | 'external_untracked';
  inspectionReason?: string;
  fileName: string;
  expectedBytes?: number;
  appName?: string;
  appIconUrl?: string | null;
  versionName?: string;
  packageName?: string;
  slug?: string;
  sha256?: string;
  signatureFingerprint?: string;
  deliveryType?: string;
  onSaveTriggered?: (savedUrl?: string) => void;
  onRetry?: () => void;
}

type DownloadPhase =
  | 'idle'
  | 'connecting'
  | 'downloading'
  | 'completed'
  | 'external_untracked'
  | 'failed';

function formatSpeed(bytesPerSec: number): string {
  if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) return '—';
  const kbps = bytesPerSec / 1024;
  if (kbps < 1024) {
    return `${kbps.toFixed(kbps >= 100 ? 0 : 1)} KB/s`;
  }
  const mbps = kbps / 1024;
  return `${mbps.toFixed(2)} MB/s`;
}

function formatEta(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds <= 0) return '';
  if (seconds < 1) return '< 1s';
  if (seconds < 60) return `${Math.ceil(seconds)}s`;
  const mins = Math.floor(seconds / 60);
  const secs = Math.ceil(seconds % 60);
  return `${mins}m ${secs}s`;
}

function triggerChromeNativeDownload(href: string, fileName: string, external = false) {
  const a = document.createElement('a');
  a.href = href;
  if (!external) {
    a.download = fileName;
  } else {
    a.target = '_blank';
  }
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function setGlobalActiveDownloadSnapshot(snap: Record<string, any> | null) {
  try {
    (window as any).__brotherActiveDownload = snap;
  } catch {
    // ignore
  }
}

export const NeonDownloadMeter: React.FC = () => {
  const { lang, theme, perfPreset } = useApp();
  const isDark = theme === 'dark';
  const isLite = perfPreset === 'lite';

  const [visible, setVisible] = useState(false);
  const [phase, setPhase] = useState<DownloadPhase>('idle');
  const [request, setRequest] = useState<InAppDownloadRequest | null>(null);
  const [receivedBytes, setReceivedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [percent, setPercent] = useState<number | null>(null);
  const [speedBps, setSpeedBps] = useState(0);
  const [etaSeconds, setEtaSeconds] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [externalNote, setExternalNote] = useState<string | null>(null);

  const eventSourceRef = useRef<EventSource | null>(null);
  const pollTimerRef = useRef<number | null>(null);
  const triggeredJobRef = useRef<string | null>(null);

  const cleanupTracking = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupTracking();
      setGlobalActiveDownloadSnapshot(null);
    };
  }, [cleanupTracking]);

  const applyProgressSnapshot = useCallback(
    (snap: any, req: InAppDownloadRequest) => {
      if (!snap || typeof snap !== 'object') return;
      if (snap.status === 'not_found') return;

      const bytes = Number(snap.bytesSent || 0);
      const total = Number(snap.totalBytes || req.expectedBytes || 0);
      const pct =
        typeof snap.percent === 'number' && Number.isFinite(snap.percent)
          ? Math.max(0, Math.min(100, snap.percent))
          : total > 0 && bytes > 0
          ? Math.min(99, Math.round((bytes / total) * 100))
          : null;
      const speed = Number(snap.speedBps || 0);
      const eta =
        typeof snap.etaSeconds === 'number' && Number.isFinite(snap.etaSeconds)
          ? snap.etaSeconds
          : null;

      setReceivedBytes(bytes);
      setTotalBytes(total);
      setPercent(snap.status === 'completed' ? 100 : pct);
      setSpeedBps(speed);
      setEtaSeconds(snap.status === 'completed' ? null : eta);

      if (snap.status === 'completed') {
        setPhase('completed');
        cleanupTracking();
        setGlobalActiveDownloadSnapshot({
          appName: req.appName || req.fileName,
          fileName: req.fileName,
          status: 'completed',
          bytesSent: bytes || total,
          totalBytes: total || bytes,
          percent: 100,
          speedBps: speed,
          etaSeconds: null,
          trackingMode: 'server_stream',
        });
        req.onSaveTriggered?.(req.streamUrl || req.url);
      } else if (snap.status === 'failed') {
        setPhase('failed');
        setErrorMsg(
          snap.error ||
            (lang === 'bn'
              ? 'ডাউনলোড স্ট্রিম ব্যর্থ হয়েছে।'
              : 'Download stream failed.')
        );
        cleanupTracking();
        setGlobalActiveDownloadSnapshot({
          appName: req.appName || req.fileName,
          fileName: req.fileName,
          status: 'failed',
          bytesSent: bytes,
          totalBytes: total,
          percent: pct,
          speedBps: 0,
          etaSeconds: null,
          error: snap.error || 'Download failed',
          trackingMode: 'server_stream',
        });
      } else if (snap.status === 'downloading') {
        setPhase('downloading');
        setGlobalActiveDownloadSnapshot({
          appName: req.appName || req.fileName,
          fileName: req.fileName,
          status: 'downloading',
          bytesSent: bytes,
          totalBytes: total,
          percent: pct,
          speedBps: speed,
          etaSeconds: eta,
          trackingMode: 'server_stream',
        });
      } else if (snap.status === 'connecting') {
        setPhase('connecting');
      }
    },
    [cleanupTracking, lang]
  );

  const startNativeDownload = useCallback(
    (req: InAppDownloadRequest) => {
      cleanupTracking();
      setRequest(req);
      setVisible(true);
      setReceivedBytes(0);
      setTotalBytes(req.expectedBytes || 0);
      setPercent(null);
      setSpeedBps(0);
      setEtaSeconds(null);
      setErrorMsg(null);
      setExternalNote(null);

      const useServerStream =
        req.trackingMode === 'server_stream' &&
        Boolean(req.streamUrl) &&
        Boolean(req.jobId);

      // Avoid double-triggering the exact same job session
      const jobKey = req.jobId || req.streamUrl || req.url;

      if (!useServerStream) {
        const directExternalUrl = req.externalUrl || req.url;
        setPhase('external_untracked');
        setExternalNote(
          req.inspectionReason ||
            (lang === 'bn'
              ? 'এই MediaFire লিংকটি সরাসরি বাইনারি স্ট্রিম ও লাইভ প্রগ্রেস এক্সপোজ করে না। Chrome-এর মাধ্যমে সরাসরি খোলা হয়েছে।'
              : 'This MediaFire link serves a landing page without direct binary progress headers. Opened honestly for Chrome download — no fake speed or percentage is shown.')
        );
        setGlobalActiveDownloadSnapshot({
          appName: req.appName || req.fileName,
          fileName: req.fileName,
          status: 'external_untracked',
          bytesSent: 0,
          totalBytes: req.expectedBytes || 0,
          percent: null,
          speedBps: 0,
          etaSeconds: null,
          trackingMode: 'external_untracked',
          externalUrl: directExternalUrl,
        });
        if (triggeredJobRef.current !== jobKey) {
          triggeredJobRef.current = jobKey;
          triggerChromeNativeDownload(directExternalUrl, req.fileName, true);
        }
        return;
      }

      setPhase('connecting');
      const jobId = String(req.jobId);
      const streamUrl = String(req.streamUrl);

      setGlobalActiveDownloadSnapshot({
        appName: req.appName || req.fileName,
        fileName: req.fileName,
        status: 'downloading',
        bytesSent: 0,
        totalBytes: req.expectedBytes || 0,
        percent: null,
        speedBps: 0,
        etaSeconds: null,
        trackingMode: 'server_stream',
      });

      const startJsonPollingFallback = () => {
        if (pollTimerRef.current !== null) return;
        pollTimerRef.current = window.setInterval(async () => {
          try {
            const res = await fetch(
              `/api/downloads/progress/${encodeURIComponent(jobId)}?format=json`
            );
            if (res.ok) {
              const snap = await res.json();
              applyProgressSnapshot(snap, req);
            }
          } catch {
            // ignore transient network blip
          }
        }, 700);
      };

      // Subscribe to real Server-Sent Events (SSE) progress feed
      try {
        const es = new EventSource(
          `/api/downloads/progress/${encodeURIComponent(jobId)}`
        );
        eventSourceRef.current = es;
        es.onmessage = (event) => {
          try {
            const snap = JSON.parse(event.data);
            applyProgressSnapshot(snap, req);
          } catch {
            // ignore malformed payload
          }
        };
        es.onerror = () => {
          es.close();
          if (eventSourceRef.current === es) {
            eventSourceRef.current = null;
          }
          startJsonPollingFallback();
        };
      } catch {
        startJsonPollingFallback();
      }

      // Trigger Chrome's native download manager directly ONCE (zero JS RAM buffering)
      if (triggeredJobRef.current !== jobKey) {
        triggeredJobRef.current = jobKey;
        triggerChromeNativeDownload(streamUrl, req.fileName, false);
      }
    },
    [applyProgressSnapshot, cleanupTracking, lang]
  );

  useEffect(() => {
    const handler = (ev: Event) => {
      const custom = ev as CustomEvent<InAppDownloadRequest>;
      if (custom.detail?.url || custom.detail?.streamUrl) {
        startNativeDownload(custom.detail);
      }
    };
    window.addEventListener('brother-store:start-in-app-download', handler);
    return () =>
      window.removeEventListener(
        'brother-store:start-in-app-download',
        handler
      );
  }, [startNativeDownload]);

  const handleRetry = () => {
    if (!request) return;
    triggeredJobRef.current = null;
    if (request.onRetry) {
      cleanupTracking();
      request.onRetry();
    } else {
      startNativeDownload(request);
    }
  };

  const handleClose = () => {
    cleanupTracking();
    setVisible(false);
    setGlobalActiveDownloadSnapshot(null);
  };

  if (!visible || !request) return null;

  const isExternal = phase === 'external_untracked';
  const isCompleted = phase === 'completed';
  const isFailed = phase === 'failed';
  const isStreaming = phase === 'connecting' || phase === 'downloading';
  const hasRealPercent = percent !== null && !isExternal;
  const clampedPercent = hasRealPercent
    ? Math.max(0, Math.min(100, percent))
    : 0;
  const etaText = formatEta(etaSeconds);

  const statusText =
    phase === 'connecting'
      ? lang === 'bn'
        ? 'Chrome ডাউনলোডে সংযোগ হচ্ছে...'
        : 'Connecting to Chrome download...'
      : phase === 'downloading'
      ? lang === 'bn'
        ? 'ডাউনলোড হচ্ছে (Chrome Native)...'
        : 'Downloading via Chrome...'
      : phase === 'completed'
      ? lang === 'bn'
        ? 'ডাউনলোড সম্পন্ন হয়েছে'
        : 'Completed'
      : phase === 'external_untracked'
      ? lang === 'bn'
        ? 'MediaFire পেজে খোলা হয়েছে (লাইভ ট্র্যাকিং নেই)'
        : 'Opened MediaFire link (progress unavailable)'
      : lang === 'bn'
      ? 'ডাউনলোড ব্যর্থ হয়েছে'
      : 'Failed';

  const openHref = request.externalUrl || request.url;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 md:bottom-5 left-3 right-3 sm:left-auto sm:right-5 sm:w-[420px] z-[115] animate-smooth-enter"
    >
      <div
        className={`rounded-2xl border p-4 space-y-3 shadow-2xl ${
          isDark
            ? `bg-[#090E1E]/96 border-violet-500/40 text-slate-100 ${
                isLite ? '' : 'backdrop-blur-xl shadow-[0_18px_46px_-10px_rgba(79,70,229,0.4)]'
              }`
            : `bg-white/96 border-indigo-200 text-slate-900 ${
                isLite ? '' : 'backdrop-blur-lg shadow-xl'
              }`
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center shrink-0 border ${
                isCompleted
                  ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-400'
                  : isFailed
                  ? 'bg-rose-500/15 border-rose-400/50 text-rose-400'
                  : isExternal
                  ? 'bg-amber-500/15 border-amber-400/40 text-amber-400'
                  : 'bg-violet-500/20 border-cyan-400/50 text-cyan-300'
              }`}
            >
              {request.appIconUrl ? (
                <img
                  src={request.appIconUrl}
                  alt={request.appName || request.fileName}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : isCompleted ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : isFailed ? (
                <AlertTriangle className="w-5 h-5" />
              ) : isExternal ? (
                <Info className="w-5 h-5" />
              ) : (
                <Package className="w-5 h-5" />
              )}
            </div>

            <div className="min-w-0">
              <div className="text-xs font-bold font-display truncate">
                {request.appName || request.fileName}
              </div>
              <div
                className={`text-[11px] font-medium truncate ${
                  isCompleted
                    ? 'text-emerald-400'
                    : isFailed
                    ? 'text-rose-400'
                    : isExternal
                    ? 'text-amber-400'
                    : 'text-cyan-400'
                }`}
              >
                {statusText}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close download manager"
            className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
              isDark
                ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Real Progress Metrics (Never Fake %) */}
        {!isExternal ? (
          <div className="space-y-2">
            <div className="flex items-end justify-between gap-3">
              <div className="flex items-baseline gap-1 font-mono tabular-nums">
                <span
                  className={`text-2xl font-black leading-none ${
                    isCompleted
                      ? 'text-emerald-400'
                      : isFailed
                      ? 'text-rose-400'
                      : isDark
                      ? 'text-white'
                      : 'text-slate-950'
                  }`}
                >
                  {hasRealPercent ? `${clampedPercent}` : '—'}
                </span>
                {hasRealPercent && (
                  <span className="text-xs font-bold text-violet-400">%</span>
                )}
              </div>

              <div className="text-right font-mono tabular-nums space-y-0.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-400">
                  <Gauge className="w-3.5 h-3.5 shrink-0" />
                  <span>{formatSpeed(speedBps)}</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  {totalBytes > 0
                    ? `${formatBytes(receivedBytes)} / ${formatBytes(totalBytes)}`
                    : receivedBytes > 0
                    ? `${formatBytes(receivedBytes)} received`
                    : request.fileName}
                  {isStreaming && etaText ? ` · ETA ${etaText}` : ''}
                </div>
              </div>
            </div>

            <div
              className={`relative w-full h-2 rounded-full overflow-hidden ${
                isDark ? 'bg-slate-800/90' : 'bg-slate-200'
              }`}
              role="progressbar"
              aria-valuenow={hasRealPercent ? clampedPercent : undefined}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              {hasRealPercent ? (
                <div
                  className={`h-full rounded-full origin-left transition-transform duration-200 ease-out ${
                    isCompleted
                      ? 'bg-gradient-to-r from-emerald-400 to-cyan-400'
                      : isFailed
                      ? 'bg-rose-500'
                      : 'bg-gradient-to-r from-violet-500 via-blue-500 to-cyan-400'
                  }`}
                  style={{
                    transform: `scaleX(${Math.max(0.02, clampedPercent / 100)})`,
                  }}
                />
              ) : (
                <div
                  className={`h-full w-1/3 rounded-full ${
                    isFailed ? 'bg-rose-500' : 'bg-gradient-to-r from-violet-500 to-cyan-400 animate-pulse'
                  }`}
                />
              )}
            </div>
          </div>
        ) : (
          <div
            className={`p-2.5 rounded-xl border text-[11px] leading-relaxed ${
              isDark
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            {externalNote}
            {request.expectedBytes ? (
              <div className="mt-1 font-mono text-[10px] opacity-80">
                File: {request.fileName} · Listed size: {formatBytes(request.expectedBytes)}
              </div>
            ) : null}
          </div>
        )}

        {errorMsg && (
          <div className="text-[11px] text-rose-400 font-medium">{errorMsg}</div>
        )}

        {/* Download Controls */}
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="font-mono text-slate-400 truncate max-w-[165px]">
            {request.fileName}
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleRetry}
              className={`px-2.5 py-1 rounded-lg border font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                isDark
                  ? 'border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200'
                  : 'border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-800'
              }`}
            >
              <RotateCcw className="w-3 h-3" />
              <span>{lang === 'bn' ? 'আবার চেষ্টা' : 'Retry'}</span>
            </button>

            {isExternal && openHref && (
              <a
                href={openHref}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-semibold inline-flex items-center gap-1"
              >
                <ExternalLink className="w-3 h-3" />
                <span>{lang === 'bn' ? 'MediaFire খুলুন' : 'Open Link'}</span>
              </a>
            )}

            {isCompleted && request.sha256 && (
              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(
                    new CustomEvent('open-apk-hash-verifier', {
                      detail: {
                        appName: request.appName,
                        slug: request.slug,
                        packageName: request.packageName,
                        versionName: request.versionName,
                        sha256: request.sha256,
                        signatureFingerprint: request.signatureFingerprint,
                        fileSize: totalBytes || request.expectedBytes,
                      },
                    })
                  )
                }
                className="px-2.5 py-1 rounded-lg border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/15 font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <ShieldCheck className="w-3 h-3" />
                <span>{lang === 'bn' ? 'যাচাই' : 'Verify'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Separate Sponsored Rotation Slot (Never Interrupts Active Downloads) */}
        <div
          className={`pt-2.5 border-t ${
            isDark ? 'border-slate-800/80' : 'border-slate-200'
          }`}
        >
          <DownloadAreaAdRotator compact />
        </div>
      </div>
    </div>
  );
};
