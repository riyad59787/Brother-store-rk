import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import {
  QrCode,
  X,
  Download,
  Copy,
  Check,
  Smartphone,
  ExternalLink,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

interface AppQrCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  appName: string;
  appNameBn?: string | null;
  appSlug: string;
  iconUrl?: string | null;
  versionName?: string;
  downloadUrl?: string | null;
}

export const AppQrCodeModal: React.FC<AppQrCodeModalProps> = ({
  isOpen,
  onClose,
  appName,
  appNameBn,
  appSlug,
  iconUrl,
  versionName,
  downloadUrl,
}) => {
  const { theme, lang } = useApp();
  const isDark = theme === 'dark';

  const [qrType, setQrType] = useState<'page' | 'direct'>('page');
  const [dataUrl, setDataUrl] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  // Compute mobile URL
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://brother.store';
  const pageUrl = `${origin}/app/${encodeURIComponent(appSlug)}`;
  const directLink = downloadUrl && (downloadUrl.startsWith('http://') || downloadUrl.startsWith('https://'))
    ? downloadUrl
    : `${origin}/api/apps/${encodeURIComponent(appSlug)}/releases/latest/download`;

  const activeTargetUrl = qrType === 'direct' ? directLink : pageUrl;

  useEffect(() => {
    let active = true;
    setLoading(true);

    QRCode.toDataURL(activeTargetUrl, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#0B0F17',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) {
          setDataUrl(url);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error('Failed to generate QR code:', err);
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeTargetUrl]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(activeTargetUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQrImage = () => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${appSlug}-v${versionName || '1.0'}-brother-store-qr.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-smooth-enter"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden brand-mesh-surface ${
          isDark
            ? 'bg-[#0F1523] border-emerald-500/40 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800/80 flex items-center justify-between gap-3 bg-gradient-to-r from-emerald-500/10 via-cyan-500/10 to-transparent">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl brand-gradient-bg text-slate-950 flex items-center justify-center font-bold shadow-md shadow-emerald-500/20">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400 font-semibold">
                Mobile Instant Scanner
              </div>
              <h3 className="text-base font-bold font-display">
                {lang === 'bn' ? 'মোবাইলে ইনস্টল করুন (QR Code)' : 'Scan & Install on Mobile'}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Target Type Selector */}
        <div className="px-6 pt-4 pb-2">
          <div className="p-1 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => setQrType('page')}
              className={`flex-1 py-2 px-3 rounded-lg font-bold transition-all flex items-center justify-center gap-1.5 ${
                qrType === 'page'
                  ? 'brand-gradient-bg text-slate-950 shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'মোবাইল পেজ কিউআর' : 'App Page QR'}</span>
            </button>
            <button
              type="button"
              onClick={() => setQrType('direct')}
              className={`flex-1 py-2 px-3 rounded-lg font-bold transition-all flex items-center justify-center gap-1.5 ${
                qrType === 'direct'
                  ? 'brand-gradient-bg text-slate-950 shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'ডিরেক্ট ডাউনলোড কিউআর' : 'Direct Download QR'}</span>
            </button>
          </div>
        </div>

        {/* QR Code Canvas Card */}
        <div className="p-6 space-y-5 text-center flex flex-col items-center">
          <div className="relative p-4 rounded-2xl bg-white shadow-xl ring-4 ring-emerald-500/30 flex items-center justify-center">
            {loading ? (
              <div className="w-56 h-56 flex items-center justify-center text-xs text-slate-600 font-mono">
                Generating QR Code...
              </div>
            ) : dataUrl ? (
              <div className="relative group">
                <img
                  src={dataUrl}
                  alt={`${appName} QR Code`}
                  className="w-56 h-56 object-contain rounded-lg"
                />
                {iconUrl && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-11 h-11 rounded-xl p-0.5 bg-white shadow-md border border-slate-300 overflow-hidden">
                      <img
                        src={iconUrl}
                        alt=""
                        className="w-full h-full object-cover rounded-[10px]"
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="w-56 h-56 flex items-center justify-center text-xs text-red-500 font-mono">
                Failed to generate QR Code.
              </div>
            )}
          </div>

          {/* App Info summary */}
          <div className="space-y-1">
            <h4 className="font-bold text-sm font-display text-white">
              {lang === 'bn' && appNameBn ? appNameBn : appName}
            </h4>
            <div className="text-[11px] font-mono text-emerald-400">
              v{versionName || '1.0.0'} · Verified Android Package
            </div>
            <p className="text-xs text-slate-300 max-w-xs mx-auto pt-1 leading-relaxed">
              {lang === 'bn'
                ? 'আপনার মোবাইলের ক্যামেরা বা গুগল লেন্স দিয়ে স্ক্যান করলেই সরাসরি এই অ্যাপটি ফোনে ডাউনলোড ও ইনস্টল করতে পারবেন।'
                : 'Scan with your Android camera or Google Lens to download and install this APK directly on your device.'}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2.5 w-full pt-1">
            <button
              type="button"
              onClick={handleDownloadQrImage}
              className="py-2.5 px-3 rounded-xl brand-gradient-bg text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 hover:opacity-95 transition-all shadow-md shadow-emerald-500/20 active:scale-95"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'ছবি সেভ করুন' : 'Save QR Image'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="py-2.5 px-3 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400 font-bold">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'লিংক কপি' : 'Copy Link'}</span>
                </>
              )}
            </button>
          </div>

          {/* 3 Step Android Scan Guide */}
          <div className="w-full p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 text-left space-y-1.5 text-[11px] text-slate-400 font-mono">
            <div className="text-slate-300 font-bold flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span>{lang === 'bn' ? 'কিভাবে স্ক্যান করবেন:' : 'Quick Mobile Steps:'}</span>
            </div>
            <div className="grid grid-cols-3 gap-1 text-[10px] text-center pt-1">
              <div className="p-1.5 rounded-lg bg-slate-800/60">
                1. {lang === 'bn' ? 'ক্যামেরা খুলুন' : 'Open Camera'}
              </div>
              <div className="p-1.5 rounded-lg bg-slate-800/60">
                2. {lang === 'bn' ? 'স্ক্যান করুন' : 'Scan Code'}
              </div>
              <div className="p-1.5 rounded-lg bg-slate-800/60">
                3. {lang === 'bn' ? 'ডাউনলোড শুরু' : 'Get APK'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
