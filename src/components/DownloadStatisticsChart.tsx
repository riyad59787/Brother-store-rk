import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import {
  Download,
  Calendar,
  HardDrive,
  TrendingUp,
  Award,
  Sparkles,
  Layers,
  ArrowUpRight,
} from 'lucide-react';
import { UserDownloadHistoryItem } from '../context/AppContext.tsx';
import { formatBytes } from '../i18n/translations.ts';

interface DownloadStatisticsChartProps {
  downloads: UserDownloadHistoryItem[];
  lang?: 'en' | 'bn';
  isDark?: boolean;
  onExploreApps?: () => void;
}

interface DailyDownloadBucket {
  dateKey: string;
  displayDate: string;
  displayDay: string;
  downloads: number;
  totalBytes: number;
  apps: { name: string; size: number; format: string }[];
}

export const DownloadStatisticsChart: React.FC<DownloadStatisticsChartProps> = ({
  downloads = [],
  lang = 'bn',
  isDark = true,
  onExploreApps,
}) => {
  const [timeRange, setTimeRange] = useState<30 | 14 | 7>(30);
  const [showDemoToggle, setShowDemoToggle] = useState(false);

  // If user has zero downloads, allow toggling demo preview for visual satisfaction
  const effectiveDownloads = useMemo(() => {
    if (downloads.length > 0) return downloads;
    if (showDemoToggle) {
      // Generate realistic demo data for the past 30 days
      const demoList: UserDownloadHistoryItem[] = [];
      const now = new Date();
      const sampleApps = [
        { name: 'WhatsApp Messenger', size: 48 * 1024 * 1024, slug: 'whatsapp' },
        { name: 'Telegram Pro', size: 62 * 1024 * 1024, slug: 'telegram' },
        { name: 'Free Fire MAX', size: 450 * 1024 * 1024, slug: 'free-fire-max' },
        { name: 'CapCut Video Editor', size: 120 * 1024 * 1024, slug: 'capcut' },
        { name: 'bKash Mobile App', size: 35 * 1024 * 1024, slug: 'bkash' },
        { name: 'Spotify Music', size: 42 * 1024 * 1024, slug: 'spotify' },
        { name: 'Subway Surfers', size: 95 * 1024 * 1024, slug: 'subway-surfers' },
      ];

      for (let i = 0; i < 30; i++) {
        // distribute downloads across last 30 days
        if (i % 2 === 0 || i % 5 === 0) {
          const pastDate = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
          const count = ((i * 3 + 2) % 4) + 1;
          for (let c = 0; c < count; c++) {
            const app = sampleApps[(i + c) % sampleApps.length];
            demoList.push({
              id: 9000 + i * 10 + c,
              userId: 1,
              userEmail: 'user@example.com',
              appId: 100 + (c % 10),
              appSlug: app.slug,
              appName: app.name,
              packageName: `com.example.${app.slug}`,
              iconUrl: '',
              releaseId: 1,
              versionName: '1.4.0',
              fileSize: app.size,
              packageFormat: c % 3 === 0 ? 'XAPK' : 'APK',
              downloadedAt: pastDate.toISOString(),
            });
          }
        }
      }
      return demoList;
    }
    return [];
  }, [downloads, showDemoToggle]);

  // Aggregate daily statistics for the selected time range
  const { chartData, totalCount, totalBytesSum, peakDay, activeDaysCount, formatCounts } =
    useMemo(() => {
      const buckets: DailyDownloadBucket[] = [];
      const now = new Date();
      now.setHours(23, 59, 59, 999);

      // Create an ordered map of the last N days
      const dateMap = new Map<string, DailyDownloadBucket>();

      for (let i = timeRange - 1; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const dateKey = `${yyyy}-${mm}-${dd}`;

        const monthNamesEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const monthNamesBn = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'];
        const mName = lang === 'bn' ? monthNamesBn[d.getMonth()] : monthNamesEn[d.getMonth()];

        const bucket: DailyDownloadBucket = {
          dateKey,
          displayDate: `${d.getDate()} ${mName}`,
          displayDay: `${d.getDate()}`,
          downloads: 0,
          totalBytes: 0,
          apps: [],
        };

        dateMap.set(dateKey, bucket);
        buckets.push(bucket);
      }

      let totalCount = 0;
      let totalBytesSum = 0;
      const formatCounts: Record<string, number> = { APK: 0, XAPK: 0, AAB: 0, Other: 0 };

      // Fill in actual download entries
      effectiveDownloads.forEach((item) => {
        if (!item.downloadedAt) return;
        const d = new Date(item.downloadedAt);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const key = `${yyyy}-${mm}-${dd}`;

        const bucket = dateMap.get(key);
        if (bucket) {
          bucket.downloads += 1;
          bucket.totalBytes += Number(item.fileSize) || 0;
          bucket.apps.push({
            name: item.appName || 'Unknown App',
            size: Number(item.fileSize) || 0,
            format: (item.packageFormat || 'APK').toUpperCase(),
          });
          totalCount += 1;
          totalBytesSum += Number(item.fileSize) || 0;

          const fmt = (item.packageFormat || 'APK').toUpperCase();
          if (fmt.includes('XAPK')) formatCounts.XAPK += 1;
          else if (fmt.includes('AAB')) formatCounts.AAB += 1;
          else if (fmt.includes('APK')) formatCounts.APK += 1;
          else formatCounts.Other += 1;
        }
      });

      let peakCandidate: DailyDownloadBucket | null = null;
      let activeDaysCount = 0;
      for (const b of buckets) {
        if (b.downloads > 0) activeDaysCount++;
        if (!peakCandidate || b.downloads > peakCandidate.downloads) {
          peakCandidate = b;
        }
      }

      const peakDay: DailyDownloadBucket | null =
        peakCandidate && peakCandidate.downloads > 0 ? peakCandidate : null;

      return {
        chartData: buckets,
        totalCount,
        totalBytesSum,
        peakDay,
        activeDaysCount,
        formatCounts,
      };
    }, [effectiveDownloads, timeRange, lang]);

  const maxVal = useMemo(() => {
    const maxInBuckets = Math.max(...chartData.map((d) => d.downloads), 0);
    return Math.max(maxInBuckets + 1, 4);
  }, [chartData]);

  // Custom sleek tooltip component
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload as DailyDownloadBucket;
      return (
        <div className="p-3 rounded-xl border border-cyan-500/30 bg-[#0B1322]/95 backdrop-blur-md shadow-2xl text-xs space-y-1.5 min-w-[180px] pointer-events-none z-50">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5 font-bold">
            <span className="text-cyan-300 font-mono flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-cyan-400" />
              {data.displayDate}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px]">
              {data.downloads} {lang === 'bn' ? 'টি অ্যাপ' : 'apps'}
            </span>
          </div>

          <div className="text-[11px] text-slate-300 flex justify-between">
            <span className="text-slate-400">{lang === 'bn' ? 'মোট সাইজ:' : 'Total size:'}</span>
            <span className="font-mono text-emerald-400 font-bold">
              {data.totalBytes > 0 ? formatBytes(data.totalBytes) : '0 MB'}
            </span>
          </div>

          {data.apps.length > 0 && (
            <div className="pt-1 border-t border-white/5 space-y-1 max-h-24 overflow-y-auto">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                {lang === 'bn' ? 'ইনস্টলকৃত অ্যাপসমূহ:' : 'Installed apps:'}
              </div>
              {data.apps.slice(0, 4).map((app, idx) => (
                <div key={idx} className="text-[11px] text-slate-200 truncate flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
                  <span className="truncate">{app.name}</span>
                  <span className="text-[9px] text-slate-400 ml-auto font-mono">({formatBytes(app.size)})</span>
                </div>
              ))}
              {data.apps.length > 4 && (
                <div className="text-[10px] text-cyan-400 italic">
                  +{data.apps.length - 4} {lang === 'bn' ? 'টি আরও অ্যাপ' : 'more'}
                </div>
              )}
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div
      className={`rounded-2xl border transition-all ${
        isDark
          ? 'bg-[#0B1322]/80 border-cyan-500/20 shadow-lg shadow-black/40'
          : 'bg-white border-slate-200 shadow-sm'
      } p-4 sm:p-5 space-y-4`}
    >
      {/* Header and Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-500 p-0.5 flex items-center justify-center shadow-md shadow-emerald-500/20">
            <div className="w-full h-full bg-[#0B1322] rounded-[10px] flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
          </div>
          <div>
            <h3 className="text-sm font-bold tracking-tight flex items-center gap-2">
              <span className="font-display">
                {lang === 'bn' ? 'ডাউনলোড পরিসংখ্যান ড্যাশবোর্ড' : 'Download Statistics Dashboard'}
              </span>
              {downloads.length === 0 && showDemoToggle && (
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono">
                  {lang === 'bn' ? 'নমুনা ভিউ (Demo)' : 'Sample Preview'}
                </span>
              )}
            </h3>
            <p className="text-[11px] text-slate-400">
              {lang === 'bn'
                ? 'গত ৩০ দিনের দৈনিক অ্যাপ ইনস্টল ও ডেটা ব্যবহারের ট্রেন্ড'
                : '30-day daily app installation volume and data transfer trends'}
            </p>
          </div>
        </div>

        {/* Time Filter Pills */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10 text-xs">
          <button
            type="button"
            onClick={() => setTimeRange(7)}
            className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] btn-stylish-press ${
              timeRange === 7
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            7D
          </button>
          <button
            type="button"
            onClick={() => setTimeRange(14)}
            className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] btn-stylish-press ${
              timeRange === 14
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            14D
          </button>
          <button
            type="button"
            onClick={() => setTimeRange(30)}
            className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] btn-stylish-press ${
              timeRange === 30
                ? 'bg-emerald-400 text-slate-950 font-bold shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            30D
          </button>
        </div>
      </div>

      {/* 4 Metric Cards with 4K Specular Hover */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-3 rounded-xl bg-white/5 border border-white/5 space-y-1 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/10 hover:-translate-y-0.5 hover:border-emerald-500/30">
          <div className="text-[10px] text-slate-400 flex items-center gap-1 uppercase tracking-wider font-semibold">
            <Download className="w-3 h-3 text-emerald-400" />
            <span>{lang === 'bn' ? 'মোট ডাউনলোড' : 'Total Downloads'}</span>
          </div>
          <div className="text-lg font-bold font-mono text-emerald-400">
            {totalCount}{' '}
            <span className="text-xs text-slate-400 font-normal">{lang === 'bn' ? 'টি' : 'apps'}</span>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-white/5 border border-white/5 space-y-1 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/10 hover:-translate-y-0.5 hover:border-cyan-500/30">
          <div className="text-[10px] text-slate-400 flex items-center gap-1 uppercase tracking-wider font-semibold">
            <HardDrive className="w-3 h-3 text-cyan-400" />
            <span>{lang === 'bn' ? 'মোট ব্যান্ডউইথ' : 'Total Bandwidth'}</span>
          </div>
          <div className="text-lg font-bold font-mono text-cyan-400">
            {formatBytes(totalBytesSum)}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-white/5 border border-white/5 space-y-1 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/10 hover:-translate-y-0.5 hover:border-amber-500/30">
          <div className="text-[10px] text-slate-400 flex items-center gap-1 uppercase tracking-wider font-semibold">
            <Award className="w-3 h-3 text-amber-400" />
            <span>{lang === 'bn' ? 'সর্বোচ্চ একদিনে' : 'Peak Day'}</span>
          </div>
          <div className="text-sm font-bold font-mono text-amber-300 truncate">
            {peakDay ? `${peakDay.downloads} (${peakDay.displayDate})` : '—'}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-white/5 border border-white/5 space-y-1 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/10 hover:-translate-y-0.5 hover:border-purple-500/30">
          <div className="text-[10px] text-slate-400 flex items-center gap-1 uppercase tracking-wider font-semibold">
            <Layers className="w-3 h-3 text-purple-400" />
            <span>{lang === 'bn' ? 'ফরম্যাট অনুপাত' : 'Formats'}</span>
          </div>
          <div className="text-xs font-bold font-mono text-slate-200 truncate">
            {formatCounts.APK > 0 ? `APK:${formatCounts.APK} ` : ''}
            {formatCounts.XAPK > 0 ? `XAPK:${formatCounts.XAPK} ` : ''}
            {totalCount === 0 ? '—' : ''}
          </div>
        </div>
      </div>

      {/* Main Bar Chart Container */}
      <div className="pt-2">
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -24, bottom: 0 }}>
              <defs>
                <linearGradient id="downloadBarGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity={0.95} />
                  <stop offset="60%" stopColor="#06B6D4" stopOpacity={0.75} />
                  <stop offset="100%" stopColor="#0891B2" stopOpacity={0.25} />
                </linearGradient>
                <linearGradient id="downloadBarHover" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34D399" stopOpacity={1} />
                  <stop offset="100%" stopColor="#22D3EE" stopOpacity={0.8} />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}
              />

              <XAxis
                dataKey="displayDate"
                tickLine={false}
                axisLine={false}
                stroke={isDark ? '#64748b' : '#94a3b8'}
                fontSize={10}
                interval={timeRange === 30 ? 4 : timeRange === 14 ? 2 : 0}
                fontFamily="JetBrains Mono, monospace"
              />

              <YAxis
                domain={[0, maxVal]}
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                stroke={isDark ? '#64748b' : '#94a3b8'}
                fontSize={10}
                fontFamily="JetBrains Mono, monospace"
              />

              <Tooltip
                content={<CustomTooltip />}
                cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)' }}
              />

              <Bar
                dataKey="downloads"
                radius={[4, 4, 0, 0]}
                fill="url(#downloadBarGradient)"
                maxBarSize={28}
                animationDuration={900}
                animationEasing="ease-out"
              >
                {chartData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.downloads > 0 ? 'url(#downloadBarGradient)' : 'rgba(255,255,255,0.04)'}
                    className="hover:opacity-90 transition-opacity"
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Zero State or Demo Helper */}
      {downloads.length === 0 && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-slate-300">
              {lang === 'bn'
                ? 'আপনি এখনও কোনো অ্যাপ ডাউনলোড করেননি। অ্যাপ ডাউনলোড করলে এখানে স্বয়ংক্রিয়ভাবে গ্রাফ আপডেট হবে।'
                : "You haven't downloaded any apps yet. Downloading apps will reflect live on this 30-day timeline."}
            </span>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => setShowDemoToggle((prev) => !prev)}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 text-[11px] font-semibold transition-colors"
            >
              {showDemoToggle
                ? lang === 'bn'
                  ? 'নমুনা বন্ধ করুন'
                  : 'Hide Sample'
                : lang === 'bn'
                ? 'নমুনা ডেটা দেখুন'
                : 'Preview Sample Data'}
            </button>
            {onExploreApps && (
              <button
                type="button"
                onClick={onExploreApps}
                className="px-2.5 py-1 rounded-lg bg-emerald-400 text-slate-950 text-[11px] font-bold flex items-center gap-1 hover:bg-emerald-300 transition-colors"
              >
                <span>{lang === 'bn' ? 'অ্যাপস দেখুন' : 'Explore Apps'}</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
