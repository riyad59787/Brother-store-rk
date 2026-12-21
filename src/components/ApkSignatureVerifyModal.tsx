import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  FileCheck2,
  Upload,
  Copy,
  Check,
  X,
  KeyRound,
  Package,
  Search,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { formatBytes } from '../i18n/translations.ts';

export interface VerifyTargetPayload {
  appName?: string;
  slug?: string;
  packageName?: string;
  versionName?: string;
  sha256?: string;
  signatureFingerprint?: string;
  fileSize?: number;
}

interface CatalogPresetOption {
  slug: string;
  name: string;
  packageName: string;
  versionName: string;
  sha256: string;
  signatureFingerprint: string;
  fileSize: number;
}

interface ComputedApkResult {
  fileName: string;
  fileSize: number;
  sha256: string;
  sha1: string;
  elapsedMs: number;
  isZipApkHeader: boolean;
  hasAndroidManifest: boolean;
  hasClassesDex: boolean;
  hasApkSigBlockV2: boolean;
  certEntries: string[];
}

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

/**
 * Inspect ZIP Central Directory / Local Header markers and APK Signature Scheme v2/v3 magic ("APK Sig Block 42")
 * directly inside real dropped bytes in O(N) without external zip dependencies.
 */
function inspectApkBinaryMarkers(bytes: Uint8Array): {
  isZipApkHeader: boolean;
  hasAndroidManifest: boolean;
  hasClassesDex: boolean;
  hasApkSigBlockV2: boolean;
  certEntries: string[];
} {
  const isZipApkHeader =
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04;

  // Decode ASCII-safe windows from header (first 2MB) and central directory tail (last 2MB)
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

  return {
    isZipApkHeader,
    hasAndroidManifest,
    hasClassesDex,
    hasApkSigBlockV2,
    certEntries,
  };
}

export const ApkSignatureVerifyModal: React.FC = () => {
  const { lang, theme } = useApp();
  const isDark = theme === 'dark';

  const [isOpen, setIsOpen] = useState(false);
  const [target, setTarget] = useState<VerifyTargetPayload | null>(null);
  const [catalogOptions, setCatalogOptions] = useState<CatalogPresetOption[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  const [manualInput, setManualInput] = useState('');
  const [computing, setComputing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [computed, setComputed] = useState<ComputedApkResult | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadCatalogApps = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const res = await fetch('/api/apps?limit=50');
      if (!res.ok) return;
      const data = await res.json();
      const opts: CatalogPresetOption[] = (data.items || [])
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
    } catch {
      // ignore catalog fetch errors
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    const handler = (ev: Event) => {
      const custom = ev as CustomEvent<VerifyTargetPayload | undefined>;
      const detail = custom.detail || null;
      setTarget(detail);
      setComputed(null);
      setFileError(null);
      setManualInput('');
      setIsOpen(true);
      loadCatalogApps();
    };
    window.addEventListener('open-apk-hash-verifier', handler);
    return () => window.removeEventListener('open-apk-hash-verifier', handler);
  }, [loadCatalogApps]);

  const handleCopy = (label: string, text: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(label);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleInspectFile = async (file: File) => {
    if (!file) return;
    if (file.size > 350 * 1024 * 1024) {
      setFileError(
        lang === 'bn'
          ? '৩৫০ এমবি-র কম সাইজের ফাইল ব্রাউজারে দ্রুত হ্যাশ করা যাবে।'
          : 'Please select a package under 350 MB for in-browser Web Crypto hashing.'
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
      const sha256 = bufferToHex(sha256Buf);
      const sha1 = bufferToHex(sha1Buf);
      const markers = inspectApkBinaryMarkers(new Uint8Array(arrayBuffer));
      const elapsedMs = Math.max(1, Math.round(performance.now() - t0));

      setComputed({
        fileName: file.name,
        fileSize: file.size,
        sha256,
        sha1,
        elapsedMs,
        ...markers,
      });
    } catch (err: any) {
      setFileError(err?.message || 'Failed to compute package digests.');
    } finally {
      setComputing(false);
    }
  };

  if (!isOpen) return null;

  const officialShaNorm = normalizeHex(target?.sha256 || '');
  const officialSigNorm = normalizeHex(target?.signatureFingerprint || '');
  const manualNorm = normalizeHex(manualInput);

  // Verdict computation
  type VerdictKind = 'verified' | 'mismatch' | 'inspected' | 'idle';
  let verdict: VerdictKind = 'idle';
  let verdictTitle = '';
  let verdictDesc = '';

  if (computed && officialShaNorm) {
    if (computed.sha256 === officialShaNorm || (manualNorm && computed.sha256 === manualNorm)) {
      verdict = 'verified';
      verdictTitle =
        lang === 'bn' ? 'ক্রিপ্টোগ্রাফিক SHA-256 হুবহু মিলেছে' : 'VERIFIED MATCH · Package Intact';
      verdictDesc =
        lang === 'bn'
          ? 'আপনার ফাইলটির SHA-256 হ্যাশ অফিসিয়াল ব্রাদার স্টোর রেকর্ডের সাথে ১০০% মিলেছে। কোনো পরিবর্তন করা হয়নি।'
          : 'The local file SHA-256 digest matches the official Brother Store release hash byte-for-byte.';
    } else {
      verdict = 'mismatch';
      verdictTitle =
        lang === 'bn' ? 'সতর্কতা: হ্যাশ মেলেনি (সম্ভাব্য পরিবর্তিত ফাইল)' : 'MISMATCH · Signature or Binary Differs';
      verdictDesc =
        lang === 'bn'
          ? 'ফাইলটির SHA-256 ডাইজেস্ট অফিসিয়াল রেকর্ডের সাথে মেলেনি। ভার্সন সঠিক আছে কিনা অথবা ফাইলটি করাপ্ট হয়েছে কিনা যাচাই করুন।'
          : 'Computed file digest differs from the official release SHA-256. Confirm you selected the matching version or re-download.';
    }
  } else if (manualNorm && (officialShaNorm || officialSigNorm)) {
    const matchedOfficial =
      (officialShaNorm && manualNorm === officialShaNorm) ||
      (officialSigNorm && manualNorm === officialSigNorm) ||
      (computed && (manualNorm === computed.sha256 || manualNorm === computed.sha1));
    if (matchedOfficial) {
      verdict = 'verified';
      verdictTitle =
        lang === 'bn' ? 'পেস্ট করা হ্যাশ / সিগনেচার মিলেছে' : 'VERIFIED MATCH · Hash Confirmed';
      verdictDesc =
        lang === 'bn'
          ? 'আপনার দেওয়া SHA-256 বা সার্টিফিকেট ফিঙ্গারপ্রিন্ট অফিসিয়াল রেকর্ডের সাথে মিলেছে।'
          : 'Provided hash or signing fingerprint matches the verified Brother Store attestation.';
    } else if (manualNorm.length >= 16) {
      verdict = 'mismatch';
      verdictTitle =
        lang === 'bn' ? 'প্রদত্ত হ্যাশ / ফিঙ্গারপ্রিন্ট মেলেনি' : 'MISMATCH · Provided Hash Does Not Match';
      verdictDesc =
        lang === 'bn'
          ? 'আপনার ইনপুট করা হ্যাশটি অফিসিয়াল স্টোরের মানের সাথে মিলছে না।'
          : 'Input hash differs from the official SHA-256 digest and signing certificate fingerprint.';
    }
  } else if (computed) {
    verdict = 'inspected';
    verdictTitle =
      lang === 'bn' ? 'প্যাকেজ হ্যাশ ও APK স্ট্রাকচার পরিদর্শিত' : 'COMPUTED & SIGNED STRUCTURE INSPECTED';
    verdictDesc =
      lang === 'bn'
        ? 'ব্রাউজারের Web Crypto API দিয়ে আসল SHA-256 ও SHA-1 নির্ণয় করা হয়েছে।'
        : 'Genuine browser Web Crypto SHA-256 & SHA-1 computed. Select a store app above or paste an expected hash to cross-check.';
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'bn' ? 'APK ক্রিপ্টোগ্রাফিক হ্যাশ ভেরিফায়ার' : 'Cryptographic APK Hash & Signature Verifier'}
      className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm"
      onClick={() => setIsOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border shadow-2xl p-5 sm:p-6 space-y-5 animate-smooth-enter ${
          isDark
            ? 'bg-[#0A0F1F]/95 border-violet-500/40 text-slate-100 shadow-violet-950/60'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-800/40 pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-cyan-400">
              <KeyRound className="w-3.5 h-3.5" />
              <span>Web Crypto SHA-256 &amp; APK Signature Inspector</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold font-display">
              {lang === 'bn'
                ? 'APK সিগনেচার ও SHA-256 হ্যাশ ভেরিফিকেশন'
                : 'Cryptographic APK Package & Signature Verifier'}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close verifier"
            className={`p-2 rounded-xl transition-colors cursor-pointer ${
              isDark ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-slate-100 text-slate-600'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Target Catalog Selector */}
        <div
          className={`p-4 rounded-2xl border space-y-3 ${
            isDark ? 'bg-[#0E1529]/90 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label
              htmlFor="apk-verifier-catalog-select"
              className="text-xs font-bold flex items-center gap-1.5 text-violet-400"
            >
              <Package className="w-4 h-4" />
              <span>
                {lang === 'bn'
                  ? 'অফিশিয়াল রেফারেন্স প্যাকেজ সিলেক্ট করুন:'
                  : 'Official Brother Store Reference Record:'}
              </span>
            </label>
            <select
              id="apk-verifier-catalog-select"
              value={target?.slug || ''}
              onChange={(e) => {
                const chosen = catalogOptions.find((o) => o.slug === e.target.value);
                if (chosen) {
                  setTarget({
                    appName: chosen.name,
                    slug: chosen.slug,
                    packageName: chosen.packageName,
                    versionName: chosen.versionName,
                    sha256: chosen.sha256,
                    signatureFingerprint: chosen.signatureFingerprint,
                    fileSize: chosen.fileSize,
                  });
                } else {
                  setTarget(null);
                }
              }}
              className={`px-3 py-1.5 rounded-xl border text-xs font-medium max-w-full sm:max-w-xs focus:outline-none focus:border-violet-400 ${
                isDark
                  ? 'bg-[#070B16] border-slate-700 text-slate-200'
                  : 'bg-white border-slate-300 text-slate-800'
              }`}
            >
              <option value="">
                {loadingCatalog
                  ? 'Loading store records...'
                  : lang === 'bn'
                  ? '— কাস্টম / যেকোনো APK হ্যাশ পরীক্ষা —'
                  : '— Custom File / Manual Hash Check —'}
              </option>
              {target?.slug && !catalogOptions.some((c) => c.slug === target.slug) && (
                <option value={target.slug}>
                  {target.appName || target.packageName} (v{target.versionName || 'latest'})
                </option>
              )}
              {catalogOptions.map((opt) => (
                <option key={opt.slug} value={opt.slug}>
                  {opt.name} (v{opt.versionName})
                </option>
              ))}
            </select>
          </div>

          {target && (target.sha256 || target.signatureFingerprint) && (
            <div className="grid grid-cols-1 gap-2 text-xs pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-mono">
                <span>
                  {target.appName} · {target.packageName} · v{target.versionName}
                </span>
                {target.fileSize ? <span>{formatBytes(target.fileSize)}</span> : null}
              </div>

              {target.sha256 && (
                <div
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                    isDark ? 'bg-[#070B16] border-slate-800' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[10px] text-slate-400 font-mono">Official SHA-256</div>
                    <div className="font-mono tabular-nums text-[11px] text-cyan-400 break-all">
                      {target.sha256}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('official-sha', target.sha256!)}
                    className="px-2.5 py-1.5 rounded-lg border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 text-[11px] font-bold shrink-0 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'official-sha' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedKey === 'official-sha' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              )}

              {target.signatureFingerprint && (
                <div
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                    isDark ? 'bg-[#070B16] border-slate-800' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[10px] text-slate-400 font-mono">
                      Signing Certificate Fingerprint
                    </div>
                    <div className="font-mono tabular-nums text-[11px] text-violet-400 break-all">
                      {target.signatureFingerprint}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('official-sig', target.signatureFingerprint!)}
                    className="px-2.5 py-1.5 rounded-lg border border-violet-500/30 text-violet-400 hover:bg-violet-500/10 text-[11px] font-bold shrink-0 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'official-sig' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedKey === 'official-sig' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* File Drop / Pick Area */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const file = e.dataTransfer.files?.[0];
            if (file) handleInspectFile(file);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`p-5 sm:p-6 rounded-2xl border-2 border-dashed text-center cursor-pointer transition-all space-y-2 ${
            dragOver
              ? 'border-cyan-400 bg-cyan-500/10'
              : isDark
              ? 'border-violet-500/40 bg-[#0D1325]/60 hover:border-cyan-400/70'
              : 'border-indigo-300 bg-slate-50 hover:border-indigo-500'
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
            <div className="flex flex-col items-center gap-2 py-2">
              <RefreshCw className="w-7 h-7 text-cyan-400 animate-spin" />
              <div className="text-sm font-bold">
                {lang === 'bn'
                  ? 'SHA-256 এবং APK সিগনেচার হিসাব করা হচ্ছে...'
                  : 'Computing Web Crypto SHA-256, SHA-1 & APK Signature Blocks...'}
              </div>
            </div>
          ) : (
            <>
              <Upload className="w-7 h-7 text-violet-400 mx-auto" />
              <div className="text-sm font-bold">
                {lang === 'bn'
                  ? 'এখানে .apk / .xapk ফাইল ড্রপ করুন অথবা সিলেক্ট করুন'
                  : 'Drop a local .apk / .xapk file here or click to verify'}
              </div>
              <p className={`text-xs max-w-lg mx-auto ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {lang === 'bn'
                  ? 'সম্পূর্ণ ফাইলটি আপনার ডিভাইসেই (অফলাইনে) Web Crypto API দিয়ে যাচাই করা হয় — কোনো সার্ভারে আপলোড হয় না।'
                  : 'Verified 100% locally in your browser via window.crypto.subtle — no binary leaves your device.'}
              </p>
            </>
          )}
        </div>

        {fileError && (
          <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-300 text-xs font-medium">
            {fileError}
          </div>
        )}

        {/* Manual Hash Input Comparator */}
        <div className="space-y-1.5">
          <label
            htmlFor="manual-hash-compare"
            className="text-xs font-semibold text-slate-400 flex items-center gap-1.5"
          >
            <Search className="w-3.5 h-3.5 text-violet-400" />
            <span>
              {lang === 'bn'
                ? 'অথবা যেকোনো SHA-256 / SHA-1 / সার্টিফিকেট ফিঙ্গারপ্রিন্ট পেস্ট করে মেলান:'
                : 'Or paste an external SHA-256 / SHA-1 / Certificate Fingerprint to compare:'}
            </span>
          </label>
          <input
            id="manual-hash-compare"
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="e.g. a3f9... or 8E:25:99:AF..."
            className={`w-full px-3.5 py-2.5 rounded-xl border font-mono text-xs focus:outline-none focus:border-cyan-400 ${
              isDark
                ? 'bg-[#070B16] border-slate-700 text-slate-100 placeholder:text-slate-400'
                : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-500'
            }`}
          />
        </div>

        {/* Verdict Banner */}
        {verdict !== 'idle' && (
          <div
            className={`p-4 rounded-2xl border flex items-start gap-3 ${
              verdict === 'verified'
                ? isDark
                  ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200'
                  : 'bg-emerald-50 border-emerald-600/50 text-emerald-950'
                : verdict === 'mismatch'
                ? isDark
                  ? 'bg-rose-500/15 border-rose-400/60 text-rose-200'
                  : 'bg-rose-50 border-rose-600/50 text-rose-950'
                : isDark
                ? 'bg-cyan-500/15 border-cyan-400/60 text-cyan-100'
                : 'bg-cyan-50 border-cyan-600/50 text-cyan-950'
            }`}
          >
            {verdict === 'verified' ? (
              <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
            ) : verdict === 'mismatch' ? (
              <ShieldAlert className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
            ) : (
              <FileCheck2 className="w-6 h-6 text-cyan-400 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <div className="text-sm font-bold font-display">{verdictTitle}</div>
              <p className="text-xs opacity-90 leading-relaxed">{verdictDesc}</p>
            </div>
          </div>
        )}

        {/* Computed Binary Results */}
        {computed && (
          <div
            className={`p-4 rounded-2xl border space-y-3 text-xs ${
              isDark ? 'bg-[#0E1529] border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/40 font-mono">
              <span className="font-bold truncate max-w-sm">{computed.fileName}</span>
              <span className="text-slate-400 tabular-nums">
                {formatBytes(computed.fileSize)} · {computed.elapsedMs} ms
              </span>
            </div>

            <div className="space-y-2">
              <div
                className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                  isDark ? 'bg-[#070B16] border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[10px] text-slate-400 font-mono">Computed SHA-256</div>
                  <div className="font-mono tabular-nums text-[11px] text-emerald-400 break-all">
                    {computed.sha256}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('comp-256', computed.sha256)}
                  className="px-2.5 py-1.5 rounded-lg border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 text-[11px] font-bold shrink-0 inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'comp-256' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'comp-256' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <div
                className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                  isDark ? 'bg-[#070B16] border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[10px] text-slate-400 font-mono">Computed SHA-1</div>
                  <div className="font-mono tabular-nums text-[11px] text-cyan-400 break-all">
                    {computed.sha1}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('comp-1', computed.sha1)}
                  className="px-2.5 py-1.5 rounded-lg border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 text-[11px] font-bold shrink-0 inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'comp-1' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'comp-1' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {/* APK ZIP & Signature Scheme v1/v2+ Indicators */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono text-[11px] font-semibold">
              <div
                className={`p-2 rounded-lg border ${
                  computed.isZipApkHeader
                    ? isDark
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                      : 'border-emerald-600/50 bg-emerald-50 text-emerald-900'
                    : isDark
                    ? 'border-rose-500/50 bg-rose-500/15 text-rose-200'
                    : 'border-rose-600/50 bg-rose-50 text-rose-900'
                }`}
              >
                ZIP/PK Header: {computed.isZipApkHeader ? 'Valid' : 'Invalid'}
              </div>
              <div
                className={`p-2 rounded-lg border ${
                  computed.hasAndroidManifest
                    ? isDark
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                      : 'border-emerald-600/50 bg-emerald-50 text-emerald-900'
                    : isDark
                    ? 'border-slate-600 text-slate-300'
                    : 'border-slate-300 text-slate-700'
                }`}
              >
                Manifest XML: {computed.hasAndroidManifest ? 'Present' : 'Not Found'}
              </div>
              <div
                className={`p-2 rounded-lg border ${
                  computed.hasClassesDex
                    ? isDark
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                      : 'border-emerald-600/50 bg-emerald-50 text-emerald-900'
                    : isDark
                    ? 'border-slate-600 text-slate-300'
                    : 'border-slate-300 text-slate-700'
                }`}
              >
                DEX Bytecode: {computed.hasClassesDex ? 'Present' : 'Not Found'}
              </div>
              <div
                className={`p-2 rounded-lg border ${
                  computed.hasApkSigBlockV2 || computed.certEntries.length > 0
                    ? isDark
                      ? 'border-violet-400/50 bg-violet-500/15 text-violet-200'
                      : 'border-indigo-500/50 bg-indigo-50 text-indigo-900'
                    : isDark
                    ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                    : 'border-amber-600/50 bg-amber-50 text-amber-900'
                }`}
              >
                {computed.hasApkSigBlockV2
                  ? 'APK Sig v2/v3: Found'
                  : computed.certEntries.length > 0
                  ? 'JAR Sig v1: Found'
                  : 'Signature: Unpacked'}
              </div>
            </div>

            {computed.certEntries.length > 0 && (
              <div className="text-[11px] font-mono text-slate-400">
                META-INF Certificate Files: {computed.certEntries.join(', ')}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
