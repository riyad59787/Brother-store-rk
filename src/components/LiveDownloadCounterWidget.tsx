import React, { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

interface DownloadStatsPayload {
  totalDownloads: number;
  totalPublished: number;
  publishedAppsCount: number;
  publishedGamesCount: number;
}

export const LiveDownloadCounterWidget: React.FC<{ compact?: boolean }> = ({
  compact = false,
}) => {
  const { lang, performanceMode, navigate } = useApp();
  const [targetCount, setTargetCount] = useState<number>(0);
  const [displayCount, setDisplayCount] = useState<number>(0);
  const [statsMeta, setStatsMeta] = useState<DownloadStatsPayload | null>(null);
  const [isBumping, setIsBumping] = useState(false);

  const displayRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  const animateTo = (nextValue: number) => {
    if (nextValue <= 0) return;
    if (performanceMode === 'lite' || displayRef.current === 0) {
      displayRef.current = nextValue;
      setDisplayCount(nextValue);
      return;
    }

    const startVal = displayRef.current;
    const diff = nextValue - startVal;
    if (diff === 0) return;

    const duration = Math.min(850, Math.max(320, Math.abs(diff) * 45));
    const startTime = performance.now();

    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startVal + diff * eased);
      displayRef.current = current;
      setDisplayCount(current);
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/stats/downloads');
      if (!res.ok) return;
      const data: DownloadStatsPayload = await res.json();
      if (typeof data.totalDownloads === 'number') {
        setStatsMeta(data);
        setTargetCount(data.totalDownloads);
        animateTo(data.totalDownloads);
      }
    } catch {
      // Silent retry on next cycle
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = window.setInterval(fetchStats, 20000);

    const handleDownloadEvent = () => {
      setIsBumping(true);
      setTargetCount((prev) => {
        const bumped = (prev || displayRef.current) + 1;
        animateTo(bumped);
        return bumped;
      });
      window.setTimeout(() => setIsBumping(false), 900);
      window.setTimeout(fetchStats, 1800);
    };

    window.addEventListener('brother-store:download-completed', handleDownloadEvent);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('brother-store:download-completed', handleDownloadEvent);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [performanceMode]);

  const formatted = (displayCount || targetCount || 0).toLocaleString('en-US');

  if (compact) {
    return (
      <div
        className="w-full px-3 py-2 rounded-xl bg-slate-950/60 border border-emerald-400/35 flex items-center justify-between gap-2 text-xs text-white"
        title={
          statsMeta
            ? `${statsMeta.publishedAppsCount} Apps · ${statsMeta.publishedGamesCount} Games`
            : 'Real-Time Store Downloads'
        }
      >
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2 shrink-0">
            {performanceMode !== 'lite' && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
            )}
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
          </span>
          <span className="font-semibold text-emerald-200">
            {lang === 'bn' ? 'মোট ডাউনলোড' : 'Live Downloads'}
          </span>
        </div>
        <span className="font-mono font-extrabold tabular-nums text-white">
          {formatted || '...'}
        </span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => navigate('/trending')}
      className={`hidden sm:inline-flex items-center gap-2 px-2.5 py-1 rounded-xl bg-slate-950/45 hover:bg-slate-950/65 border text-white transition-transform duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
        isBumping
          ? 'border-amber-300 scale-105 shadow-md shadow-emerald-950/50'
          : 'border-white/25'
      }`}
      title={
        statsMeta
          ? `${statsMeta.totalPublished} Verified Packages (${statsMeta.publishedAppsCount} Apps · ${statsMeta.publishedGamesCount} Games) — Click to browse trending`
          : 'Live Total APK / XAPK Downloads'
      }
      aria-label={`Total live downloads: ${formatted}`}
    >
      <span className="relative flex h-2 w-2 shrink-0">
        {performanceMode !== 'lite' && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
        )}
        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-300" />
      </span>
      <ArrowDownToLine
        className={`w-3.5 h-3.5 text-emerald-200 shrink-0 transition-transform ${
          isBumping ? 'translate-y-0.5 text-amber-300' : ''
        }`}
      />
      <span className="font-mono text-xs font-extrabold tabular-nums tracking-tight text-white">
        {formatted || '---'}
      </span>
      <span className="hidden 2xl:inline text-[10px] font-bold uppercase tracking-wider text-emerald-100/85">
        {lang === 'bn' ? 'ডাউনলোড' : 'DL'}
      </span>
    </button>
  );
};
