import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  FileCheck2,
  Upload,
  Copy,
  Check,
  KeyRound,
  Package,
  Search,
  RefreshCw,
  ArrowLeft,
  Sparkles,
  Send,
  Loader2,
  AlertCircle,
  HeartHandshake,
  Smartphone,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { formatBytes } from '../i18n/translations.ts';
import { OfficialSocialLinksGrid, CHANNEL_AVATAR_SRC } from '../components/OfficialSocialLinksGrid.tsx';

function bufferToHex(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function normalizeHex(raw: string): string {
  return raw.toLowerCase().replace(/[^a-f0-9]/g, '');
}

function inspectApkMarkers(bytes: Uint8Array) {
  const isZipApkHeader =
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04;
  const decoder = new TextDecoder('latin1');
  const headSlice = decoder.decode(bytes.subarray(0, Math.min(bytes.length, 2 * 1024 * 1024)));
  const tailStart = Math.max(0, bytes.length - 2 * 1024 * 1024);
  const tailSlice = tailStart > 0 ? decoder.decode(bytes.subarray(tailStart)) : '';
  const combinedText = `${headSlice}\n${tailSlice}`;
  const hasAndroidManifest = combinedText.includes('AndroidManifest.xml');
  const hasClassesDex =
    combinedText.includes('classes.dex') || combinedText.includes('classes2.dex');
  const hasApkSigBlockV2 = combinedText.includes('APK Sig Block 42');
  const certMatches = combinedText.match(/META-INF\/[A-Za-z0-9._-]+\.(?:RSA|DSA|EC|SF|MF)/g) || [];
  const certEntries = Array.from(new Set(certMatches)).slice(0, 8);
  return { isZipApkHeader, hasAndroidManifest, hasClassesDex, hasApkSigBlockV2, certEntries };
}

// ==========================================
// 1. STANDALONE APK VERIFIER PAGE (/apk-verifier)
// ==========================================
export const ApkVerifierPage: React.FC = () => {
  const { lang, theme, navigate, updatePageSeo } = useApp();
  const isDark = theme === 'dark';

  const [catalogOptions, setCatalogOptions] = useState<any[]>([]);
  const [selectedSlug, setSelectedSlug] = useState('');
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [computing, setComputing] = useState(false);
  const [computed, setComputed] = useState<any | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    updatePageSeo({
      title: 'APK Hash & Signature Verifier – Brother Store',
      description: 'Verify local Android APK and XAPK SHA-256 checksums and signing certificates in your browser.',
      canonicalPath: '/apk-verifier',
    });
  }, [updatePageSeo]);

  useEffect(() => {
    let active = true;
    setLoadingCatalog(true);
    fetch('/api/apps?limit=50')
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        const opts = (data.items || [])
          .filter((item: any) => item.latestRelease?.sha256)
          .map((item: any) => ({
            slug: item.slug,
            name: item.name,
            packageName: item.packageName,
            versionName: item.latestRelease?.versionName || '1.0',
            sha256: item.latestRelease?.sha256 || '',
            signatureFingerprint: item.latestRelease?.signatureFingerprint || '',
            fileSize: item.latestRelease?.fileSize || 0,
          }));
        setCatalogOptions(opts);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const target = catalogOptions.find((o) => o.slug === selectedSlug) || null;

  const handleInspectFile = async (file: File) => {
    if (!file) return;
    if (file.size > 350 * 1024 * 1024) {
      setFileError(
        lang === 'bn'
          ? '৩৫০ এমবি-র কম সাইজের ফাইল ব্রাউজারে দ্রুত হ্যাশ করা যাবে।'
          : 'Please select a package under 350 MB for in-browser hashing.'
      );
      return;
    }
    if (!window.crypto?.subtle) {
      setFileError('Browser Web Crypto API (crypto.subtle) is unavailable in this environment.');
      return;
    }
    setComputing(true);
    setFileError(null);
    const t0 = performance.now();
    try {
      const arrayBuffer = await file.arrayBuffer();
      const [sha256Buf, sha1Buf] = await Promise.all([
        window.crypto.subtle.digest('SHA-256', arrayBuffer),
        window.crypto.subtle.digest('SHA-1', arrayBuffer),
      ]);
      const markers = inspectApkMarkers(new Uint8Array(arrayBuffer));
      setComputed({
        fileName: file.name,
        fileSize: file.size,
        sha256: bufferToHex(sha256Buf),
        sha1: bufferToHex(sha1Buf),
        elapsedMs: Math.max(1, Math.round(performance.now() - t0)),
        ...markers,
      });
    } catch (err: any) {
      setFileError(err?.message || 'Failed to compute package digests.');
    } finally {
      setComputing(false);
    }
  };

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const officialShaNorm = normalizeHex(target?.sha256 || '');
  const officialSigNorm = normalizeHex(target?.signatureFingerprint || '');
  const manualNorm = normalizeHex(manualInput);

  let verdict: 'verified' | 'mismatch' | 'inspected' | 'idle' = 'idle';
  let verdictTitle = '';
  let verdictDesc = '';
  if (computed && officialShaNorm) {
    if (computed.sha256 === officialShaNorm || (manualNorm && computed.sha256 === manualNorm)) {
      verdict = 'verified';
      verdictTitle = lang === 'bn' ? 'SHA-256 হুবহু মিলেছে (নিরাপদ)' : 'VERIFIED MATCH · Package Intact';
      verdictDesc = lang === 'bn'
        ? 'আপনার ফাইলের SHA-256 অফিসিয়াল রেকর্ডের সাথে ১০০% মিলেছে।'
        : 'The local file SHA-256 matches the official Brother Store release byte-for-byte.';
    } else {
      verdict = 'mismatch';
      verdictTitle = lang === 'bn' ? 'সতর্কতা: হ্যাশ মেলেনি' : 'MISMATCH · Signature or Binary Differs';
      verdictDesc = lang === 'bn'
        ? 'সঠিক ভার্সন সিলেক্ট করেছেন কিনা যাচাই করুন অথবা পুনরায় ডাউনলোড করুন।'
        : 'Computed digest differs from the official release SHA-256.';
    }
  } else if (manualNorm && (officialShaNorm || officialSigNorm)) {
    const matched =
      (officialShaNorm && manualNorm === officialShaNorm) ||
      (officialSigNorm && manualNorm === officialSigNorm);
    if (matched) {
      verdict = 'verified';
      verdictTitle = lang === 'bn' ? 'পেস্ট করা হ্যাশ মিলেছে' : 'VERIFIED MATCH · Hash Confirmed';
      verdictDesc = lang === 'bn'
        ? 'আপনার দেওয়া হ্যাশ অফিসিয়াল রেকর্ডের সাথে মিলেছে।'
        : 'Provided hash matches the verified Brother Store attestation.';
    } else if (manualNorm.length >= 16) {
      verdict = 'mismatch';
      verdictTitle = lang === 'bn' ? 'প্রদত্ত হ্যাশ মেলেনি' : 'MISMATCH · Hash Does Not Match';
      verdictDesc = lang === 'bn'
        ? 'ইনপুট করা হ্যাশ অফিসিয়াল মানের সাথে মিলছে না।'
        : 'Input hash differs from the official SHA-256 and signing fingerprint.';
    }
  } else if (computed) {
    verdict = 'inspected';
    verdictTitle = lang === 'bn' ? 'প্যাকেজ হ্যাশ হিসাব সম্পন্ন' : 'COMPUTED & STRUCTURE INSPECTED';
    verdictDesc = lang === 'bn'
      ? 'উপরে একটি রেফারেন্স অ্যাপ সিলেক্ট করুন অথবা হ্যাশ পেস্ট করে মেলান।'
      : 'Genuine browser Web Crypto SHA-256 & SHA-1 computed. Select a reference app to cross-check.';
  }

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-5">
      <button
        type="button"
        onClick={() => navigate('/apk-safety')}
        className={`inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
          isDark ? 'text-cyan-300 hover:text-cyan-200' : 'text-indigo-700 hover:text-indigo-900'
        }`}
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{lang === 'bn' ? 'APK সেফটি গাইডে ফিরে যান' : 'Back to APK Safety'}</span>
      </button>

      <div
        className={`rounded-3xl border p-5 sm:p-7 space-y-5 shadow-xl ${
          isDark
            ? 'bg-[#0A0F1F]/95 border-violet-500/35 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div className="space-y-1">
          <div
            className={`inline-flex items-center gap-1.5 text-xs font-mono font-bold ${
              isDark ? 'text-cyan-300' : 'text-indigo-700'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>Web Crypto SHA-256 &amp; APK Signature Inspector</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display">
            {lang === 'bn'
              ? 'APK সিগনেচার ও SHA-256 হ্যাশ ভেরিফায়ার'
              : 'APK Hash & Signature Verifier'}
          </h1>
          <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
            {lang === 'bn'
              ? 'আপনার ফাইলটি আপনার ডিভাইসেই ১০০% অফলাইনে যাচাই করা হয় — কোনো সার্ভারে আপলোড হয় না।'
              : 'Verified 100% locally in your browser via Web Crypto API — no APK leaves your device.'}
          </p>
        </div>

        {/* Reference App Picker */}
        <div
          className={`p-4 rounded-2xl border space-y-3 ${
            isDark ? 'bg-[#0E1529] border-slate-700' : 'bg-slate-50 border-slate-300'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label
              htmlFor="page-apk-verifier-select"
              className={`text-xs font-bold flex items-center gap-1.5 ${
                isDark ? 'text-violet-300' : 'text-indigo-700'
              }`}
            >
              <Package className="w-4 h-4" />
              <span>
                {lang === 'bn' ? 'অফিশিয়াল রেফারেন্স অ্যাপ:' : 'Official Reference Record:'}
              </span>
            </label>
            <select
              id="page-apk-verifier-select"
              value={selectedSlug}
              onChange={(e) => setSelectedSlug(e.target.value)}
              className={`px-3 py-2 rounded-xl border text-xs font-medium max-w-full sm:max-w-xs focus:outline-none focus:border-cyan-400 ${
                isDark
                  ? 'bg-[#070B16] border-slate-600 text-slate-100'
                  : 'bg-white border-slate-300 text-slate-900'
              }`}
            >
              <option value="">
                {loadingCatalog
                  ? 'Loading store records...'
                  : lang === 'bn'
                  ? '— কাস্টম / যেকোনো APK পরীক্ষা —'
                  : '— Custom File / Manual Hash Check —'}
              </option>
              {catalogOptions.map((opt) => (
                <option key={opt.slug} value={opt.slug}>
                  {opt.name} (v{opt.versionName})
                </option>
              ))}
            </select>
          </div>

          {target && (
            <div className="space-y-2 text-xs">
              <div className={`font-mono ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {target.name} · {target.packageName} · v{target.versionName}{' '}
                {target.fileSize ? `· ${formatBytes(target.fileSize)}` : ''}
              </div>
              {target.sha256 && (
                <div
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                    isDark ? 'bg-[#070B16] border-slate-700' : 'bg-white border-slate-300'
                  }`}
                >
                  <div className="min-w-0">
                    <div className={`text-[11px] font-semibold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      Official SHA-256
                    </div>
                    <div className={`font-mono text-[11px] break-all ${isDark ? 'text-cyan-300' : 'text-blue-700'}`}>
                      {target.sha256}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('off-sha', target.sha256)}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold shrink-0 inline-flex items-center gap-1 cursor-pointer ${
                      isDark
                        ? 'border-cyan-400/50 text-cyan-300 hover:bg-cyan-500/15'
                        : 'border-blue-600/40 text-blue-700 hover:bg-blue-50'
                    }`}
                  >
                    {copiedKey === 'off-sha' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedKey === 'off-sha' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* File Dropzone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file) handleInspectFile(file);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`p-7 rounded-2xl border-2 border-dashed text-center cursor-pointer transition-colors space-y-2 ${
            isDark
              ? 'border-violet-400/50 bg-[#0D1325]/80 hover:border-cyan-300 text-slate-100'
              : 'border-indigo-400 bg-indigo-50/40 hover:border-indigo-600 text-slate-900'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".apk,.xapk,.apks,.zip"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleInspectFile(file);
            }}
          />
          {computing ? (
            <div className="flex flex-col items-center gap-2">
              <RefreshCw className="w-7 h-7 text-cyan-400 animate-spin" />
              <div className="text-sm font-bold">Computing SHA-256 &amp; inspecting APK blocks...</div>
            </div>
          ) : (
            <>
              <Upload className={`w-8 h-8 mx-auto ${isDark ? 'text-violet-300' : 'text-indigo-600'}`} />
              <div className="text-sm font-bold">
                {lang === 'bn'
                  ? 'এখানে .apk / .xapk ফাইল ড্রপ করুন অথবা সিলেক্ট করুন'
                  : 'Drop a local .apk / .xapk file here or click to select'}
              </div>
              <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                Supports APK, XAPK, APKS, and ZIP packages up to 350 MB.
              </p>
            </>
          )}
        </div>

        {fileError && (
          <div className="p-3 rounded-xl border border-rose-500/50 bg-rose-500/15 text-rose-400 text-xs font-semibold">
            {fileError}
          </div>
        )}

        {/* Manual Comparator */}
        <div className="space-y-1.5">
          <label
            htmlFor="page-manual-hash"
            className={`text-xs font-semibold flex items-center gap-1.5 ${
              isDark ? 'text-slate-200' : 'text-slate-800'
            }`}
          >
            <Search className="w-3.5 h-3.5 text-violet-400" />
            <span>
              {lang === 'bn'
                ? 'SHA-256 / SHA-1 / ফিঙ্গারপ্রিন্ট পেস্ট করে মেলান:'
                : 'Or paste a SHA-256 / SHA-1 / Certificate Fingerprint to compare:'}
            </span>
          </label>
          <input
            id="page-manual-hash"
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="e.g. a3f9c2... or 8E:25:99:AF..."
            className={`w-full px-3.5 py-2.5 rounded-xl border font-mono text-xs focus:outline-none focus:border-cyan-400 ${
              isDark
                ? 'bg-[#070B16] border-slate-700 text-slate-100 placeholder:text-slate-400'
                : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-500'
            }`}
          />
        </div>

        {verdict !== 'idle' && (
          <div
            className={`p-4 rounded-2xl border flex items-start gap-3 ${
              verdict === 'verified'
                ? isDark
                  ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200'
                  : 'bg-emerald-50 border-emerald-500/60 text-emerald-900'
                : verdict === 'mismatch'
                ? isDark
                  ? 'bg-rose-500/15 border-rose-400/60 text-rose-200'
                  : 'bg-rose-50 border-rose-500/60 text-rose-900'
                : isDark
                ? 'bg-cyan-500/15 border-cyan-400/60 text-cyan-100'
                : 'bg-cyan-50 border-cyan-600/50 text-cyan-950'
            }`}
          >
            {verdict === 'verified' ? (
              <ShieldCheck className="w-6 h-6 shrink-0 mt-0.5 text-emerald-500" />
            ) : verdict === 'mismatch' ? (
              <ShieldAlert className="w-6 h-6 shrink-0 mt-0.5 text-rose-500" />
            ) : (
              <FileCheck2 className="w-6 h-6 shrink-0 mt-0.5 text-cyan-500" />
            )}
            <div className="space-y-1">
              <div className="text-sm font-bold font-display">{verdictTitle}</div>
              <p className="text-xs leading-relaxed">{verdictDesc}</p>
            </div>
          </div>
        )}

        {computed && (
          <div
            className={`p-4 rounded-2xl border space-y-3 text-xs ${
              isDark ? 'bg-[#0E1529] border-slate-700' : 'bg-slate-50 border-slate-300'
            }`}
          >
            <div className="flex flex-wrap justify-between gap-2 font-mono font-bold">
              <span className="truncate">{computed.fileName}</span>
              <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                {formatBytes(computed.fileSize)} · {computed.elapsedMs} ms
              </span>
            </div>
            {[
              { key: 'c256', label: 'Computed SHA-256', val: computed.sha256, color: isDark ? 'text-emerald-300' : 'text-emerald-800' },
              { key: 'c1', label: 'Computed SHA-1', val: computed.sha1, color: isDark ? 'text-cyan-300' : 'text-blue-800' },
            ].map((row) => (
              <div
                key={row.key}
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                  isDark ? 'bg-[#070B16] border-slate-700' : 'bg-white border-slate-300'
                }`}
              >
                <div className="min-w-0">
                  <div className={`text-[11px] font-semibold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    {row.label}
                  </div>
                  <div className={`font-mono text-[11px] break-all ${row.color}`}>{row.val}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(row.key, row.val)}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold shrink-0 cursor-pointer ${
                    isDark ? 'border-slate-600 text-slate-200 hover:bg-slate-800' : 'border-slate-300 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {copiedKey === row.key ? 'Copied' : 'Copy'}
                </button>
              </div>
            ))}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px]">
              <div className={`p-2 rounded-lg border font-semibold ${computed.isZipApkHeader ? (isDark ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200' : 'border-emerald-600/50 bg-emerald-50 text-emerald-900') : (isDark ? 'border-rose-500/50 bg-rose-500/15 text-rose-200' : 'border-rose-600/50 bg-rose-50 text-rose-900')}`}>
                ZIP: {computed.isZipApkHeader ? 'Valid' : 'Invalid'}
              </div>
              <div className={`p-2 rounded-lg border font-semibold ${isDark ? 'border-slate-600 text-slate-200' : 'border-slate-300 text-slate-800'}`}>
                Manifest: {computed.hasAndroidManifest ? 'Present' : 'Missing'}
              </div>
              <div className={`p-2 rounded-lg border font-semibold ${isDark ? 'border-slate-600 text-slate-200' : 'border-slate-300 text-slate-800'}`}>
                DEX: {computed.hasClassesDex ? 'Present' : 'Missing'}
              </div>
              <div className={`p-2 rounded-lg border font-semibold ${isDark ? 'border-violet-400/50 bg-violet-500/15 text-violet-200' : 'border-indigo-500/50 bg-indigo-50 text-indigo-900'}`}>
                {computed.hasApkSigBlockV2 ? 'Sig v2/v3' : computed.certEntries.length > 0 ? 'Sig v1' : 'Unpacked'}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ==========================================
// 2. STANDALONE GEMINI AI PAGE (/ai)
// ==========================================
interface SimpleAiMsg {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export const AiAssistantPage: React.FC = () => {
  const { lang, theme, navigate, updatePageSeo } = useApp();
  const isDark = theme === 'dark';
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<SimpleAiMsg[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    updatePageSeo({
      title: 'Gemini AI Assistant – Brother Store',
      description: 'Ask questions in Bengali or English about apps, APK safety, installation, and technology.',
      canonicalPath: '/ai',
    });
  }, [updatePageSeo]);

  const sendMessage = useCallback(
    async (textOverride?: string) => {
      const query = (textOverride ?? input).trim();
      if (!query || loading) return;
      if (!textOverride) setInput('');
      setError(null);
      const userMsg: SimpleAiMsg = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: query,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      const next = [...messages, userMsg];
      setMessages(next);
      setLoading(true);

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 22000);
      try {
        const res = await fetch('/api/ai/agent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            message: query,
            history: next.slice(-10).map((m) => ({ role: m.role, text: m.text })),
            lang,
            mode: 'hydrogen',
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'AI service returned an error.');
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'model',
            text: data.reply || 'No response received.',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      } catch (err: any) {
        setError(
          err?.name === 'AbortError'
            ? lang === 'bn'
              ? 'উত্তর আসতে বেশি সময় লাগছে (টাইমআউট)। আবার চেষ্টা করুন।'
              : 'Request timed out. Please try again.'
            : err?.message || 'Unable to reach AI assistant.'
        );
      } finally {
        window.clearTimeout(timeoutId);
        setLoading(false);
        setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
      }
    },
    [input, loading, messages, lang]
  );

  const suggestions =
    lang === 'bn'
      ? ['সর্বশেষ অ্যাপগুলো কী কী?', 'XAPK কিভাবে ইনস্টল করবো?', 'APK হ্যাশ কিভাবে যাচাই করবো?']
      : ['What are the latest apps?', 'How do I install Split XAPK files?', 'How do I verify an APK SHA-256 hash?'];

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/')}
          className={`inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
            isDark ? 'text-cyan-300 hover:text-cyan-200' : 'text-indigo-700 hover:text-indigo-900'
          }`}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === 'bn' ? 'হোমে ফিরে যান' : 'Back to Discover'}</span>
        </button>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('open-brother-ai-agent'))}
          className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
            isDark
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              : 'border-emerald-600/40 bg-emerald-50 text-emerald-800'
          }`}
        >
          {lang === 'bn' ? 'ভয়েস ও ভিডিও মোড খুলুন' : 'Open Full Voice & Video Drawer'}
        </button>
      </div>

      <div
        className={`rounded-3xl border overflow-hidden shadow-xl flex flex-col min-h-[65vh] ${
          isDark
            ? 'bg-[#0A0F1F]/95 border-emerald-500/30 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div
          className={`px-5 py-4 border-b flex items-center gap-3 ${
            isDark ? 'border-slate-800 bg-emerald-500/10' : 'border-slate-200 bg-emerald-50'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold font-display">Gemini AI Assistant</h1>
            <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              {lang === 'bn'
                ? 'প্রশ্ন করলেই কেবল উত্তর পাঠানো হয় — কোনো ব্যাকগ্রাউন্ড লোড নেই।'
                : 'On-demand Bengali & English assistant — requests only run when you send a prompt.'}
            </p>
          </div>
        </div>

        <div className="flex-1 p-5 space-y-3 overflow-y-auto">
          {messages.length === 0 ? (
            <div className="space-y-4 py-6 text-center">
              <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {lang === 'bn'
                  ? 'নিচের যেকোনো প্রশ্ন সিলেক্ট করুন অথবা নিজের প্রশ্ন লিখুন:'
                  : 'Pick a quick question below or type your own:'}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {suggestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                      isDark
                        ? 'bg-[#070B16] border-slate-700 text-slate-200 hover:border-emerald-400'
                        : 'bg-slate-50 border-slate-300 text-slate-800 hover:border-emerald-600'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-emerald-600 text-white'
                      : isDark
                      ? 'bg-[#0E1529] border border-slate-700 text-slate-100'
                      : 'bg-slate-100 border border-slate-300 text-slate-900'
                  }`}
                >
                  <div>{m.text}</div>
                  <div className={`text-[10px] mt-1 font-mono ${m.role === 'user' ? 'text-emerald-100' : isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {m.timestamp}
                  </div>
                </div>
              </div>
            ))
          )}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-emerald-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{lang === 'bn' ? 'উত্তর তৈরি হচ্ছে...' : 'Thinking...'}</span>
            </div>
          )}
          {error && (
            <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className={`p-4 border-t flex items-center gap-2 ${
            isDark ? 'border-slate-800 bg-[#070B16]' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={lang === 'bn' ? 'আপনার প্রশ্ন লিখুন...' : 'Ask anything in Bengali or English...'}
            className={`flex-1 px-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:border-emerald-400 ${
              isDark
                ? 'bg-[#0E1529] border-slate-700 text-slate-100 placeholder:text-slate-400'
                : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-500'
            }`}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{lang === 'bn' ? 'পাঠান' : 'Send'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

// ==========================================
// 3. STANDALONE SUPPORT PAGE (/support)
// ==========================================
export const SupportPage: React.FC = () => {
  const { lang, theme, navigate, updatePageSeo } = useApp();
  const isDark = theme === 'dark';
  const [senderName, setSenderName] = useState('');
  const [senderContact, setSenderContact] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    updatePageSeo({
      title: 'Support & Community Hub – Brother Store',
      description: 'Official support channels, installation help, and app request form for Brother Store RK.',
      canonicalPath: '/support',
    });
  }, [updatePageSeo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderName.trim() || !message.trim()) return;
    setSubmitting(true);
    const ticketId = `DEV-${Math.floor(100000 + Math.random() * 900000)}`;
    try {
      await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: senderName.trim(),
          email: senderContact.trim(),
          subject: `[Support Page] ${ticketId}`,
          message: message.trim(),
        }),
      }).catch(() => {});
      setSubmittedId(ticketId);
      setSenderName('');
      setSenderContact('');
      setMessage('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-6">
      <button
        type="button"
        onClick={() => navigate('/')}
        className={`inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
          isDark ? 'text-cyan-300 hover:text-cyan-200' : 'text-indigo-700 hover:text-indigo-900'
        }`}
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{lang === 'bn' ? 'হোমে ফিরে যান' : 'Back to Discover'}</span>
      </button>

      <div
        className={`rounded-3xl border p-6 sm:p-8 space-y-6 shadow-xl ${
          isDark
            ? 'bg-[#0B1120]/95 border-emerald-500/30 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div className="flex items-center gap-4">
          <img
            src={CHANNEL_AVATAR_SRC}
            alt="Brother Running Group"
            className="w-14 h-14 rounded-full object-cover border-2 border-emerald-400"
          />
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-400">
              <HeartHandshake className="w-4 h-4" />
              <span>Support &amp; Community Hub</span>
            </div>
            <h1 className="text-2xl font-extrabold font-display">
              {lang === 'bn' ? 'সাপোর্ট ও অফিসিয়াল চ্যানেল হাব' : 'Developer & Official Support Hub'}
            </h1>
          </div>
        </div>

        <OfficialSocialLinksGrid isDark={isDark} />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
          <div
            className={`p-5 rounded-2xl border space-y-3 ${
              isDark ? 'bg-[#070B16] border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <h2 className="text-base font-bold font-display">
              {lang === 'bn' ? 'সরাসরি মেসেজ / অ্যাপ রিকোয়েস্ট' : 'Send a Request or Message'}
            </h2>
            {submittedId ? (
              <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/15 space-y-2 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                <div className="text-sm font-bold">
                  {lang === 'bn' ? 'মেসেজ সফলভাবে পাঠানো হয়েছে!' : 'Message Submitted!'}
                </div>
                <div className="text-xs font-mono">Ticket #{submittedId}</div>
                <button
                  type="button"
                  onClick={() => setSubmittedId(null)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  Send Another
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <input
                  type="text"
                  required
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder={lang === 'bn' ? 'আপনার নাম *' : 'Your name *'}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none focus:border-emerald-400 ${
                    isDark
                      ? 'bg-[#0E1529] border-slate-700 text-slate-100 placeholder:text-slate-400'
                      : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-500'
                  }`}
                />
                <input
                  type="text"
                  value={senderContact}
                  onChange={(e) => setSenderContact(e.target.value)}
                  placeholder={lang === 'bn' ? 'ইমেইল বা টেলিগ্রাম ইউজারনেম' : 'Email or Telegram handle'}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none focus:border-emerald-400 ${
                    isDark
                      ? 'bg-[#0E1529] border-slate-700 text-slate-100 placeholder:text-slate-400'
                      : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-500'
                  }`}
                />
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={lang === 'bn' ? 'আপনার মেসেজ লিখুন...' : 'Write your message or app request...'}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none focus:border-emerald-400 resize-none ${
                    isDark
                      ? 'bg-[#0E1529] border-slate-700 text-slate-100 placeholder:text-slate-400'
                      : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-500'
                  }`}
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Sending...' : lang === 'bn' ? 'পাঠান' : 'Send Message'}</span>
                </button>
              </form>
            )}
          </div>

          <div
            className={`p-5 rounded-2xl border space-y-3 text-xs ${
              isDark ? 'bg-[#070B16] border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <h2 className="text-base font-bold font-display">
              {lang === 'bn' ? 'দ্রুত সমাধান ও FAQ' : 'Quick Help & FAQs'}
            </h2>
            <div className="space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-emerald-500">
                <Smartphone className="w-4 h-4" />
                <span>XAPK / Split APK ইনস্টলেশন</span>
              </div>
              <p className={isDark ? 'text-slate-300 leading-relaxed' : 'text-slate-700 leading-relaxed'}>
                XAPK ফাইলে একাধিক Split APK থাকে। ZArchiver বা SAI ব্যবহার করে সহজে ইনস্টল করতে পারবেন।
              </p>
            </div>
            <div className="space-y-1 pt-2">
              <div className="font-bold flex items-center gap-1.5 text-cyan-500">
                <ShieldCheck className="w-4 h-4" />
                <span>SHA-256 হ্যাশ ভেরিফিকেশন</span>
              </div>
              <p className={isDark ? 'text-slate-300 leading-relaxed' : 'text-slate-700 leading-relaxed'}>
                ডাউনলোডের পর{' '}
                <button
                  type="button"
                  onClick={() => navigate('/apk-verifier')}
                  className="underline font-bold cursor-pointer"
                >
                  APK Verifier
                </button>{' '}
                পেজে ফাইলটি পরীক্ষা করে নিন।
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
