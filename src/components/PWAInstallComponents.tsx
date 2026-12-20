import React, { useState, useEffect } from 'react';
import { Download, Smartphone, CheckCircle2, ShieldCheck, X, Sparkles, ExternalLink, HelpCircle } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { isInstallable, install, isIOS, isAndroid } = usePWAInstall();
  const [installStatus, setInstallStatus] = useState<'idle' | 'installing' | 'success' | 'guide'>('idle');

  if (!isOpen) return null;

  const handleInstallClick = async () => {
    setInstallStatus('installing');
    const result = await install();
    if (result === 'accepted') {
      setInstallStatus('success');
      setTimeout(() => {
        onClose();
        setInstallStatus('idle');
      }, 1800);
    } else if (result === 'manual_needed') {
      setInstallStatus('guide');
    } else {
      setInstallStatus('idle');
    }
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-md rounded-3xl bg-slate-900/95 border-2 border-emerald-500/40 p-6 shadow-2xl shadow-emerald-950/60 overflow-hidden text-slate-100">
        {/* Cyber Neon Glow Accents */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* App Identity Banner */}
        <div className="flex items-center gap-4 mb-5">
          <div className="relative w-16 h-16 rounded-full bg-gradient-to-tr from-emerald-500 via-cyan-500 to-blue-600 p-0.5 shadow-lg shadow-emerald-500/30 flex-shrink-0">
            <div className="w-full h-full bg-[#0B0F17] rounded-full flex items-center justify-center overflow-hidden">
              <img src="/assets/aistudio/Brother_Store_RK_1MB_d40c9314.jpg" alt="Brother Store RK" className="w-full h-full object-cover rounded-full" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-black text-white tracking-wide font-['Orbitron',sans-serif]">Brother Store</h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                OFFICIAL
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium mt-0.5">
              Android APK &amp; Game Marketplace App
            </p>
            <div className="flex items-center gap-2 mt-1.5 text-[11px] text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>SHA-256 Verified · 100% Free</span>
            </div>
          </div>
        </div>

        {/* Success State */}
        {installStatus === 'success' ? (
          <div className="py-6 text-center space-y-3">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="w-10 h-10 animate-bounce" />
            </div>
            <h4 className="text-lg font-bold text-white">ইনস্টল সফল হয়েছে! / Installed!</h4>
            <p className="text-sm text-slate-300">
              Brother Store এখন আপনার ফোনের হোম স্ক্রিনে এপিকে অ্যাপ হিসেবে যুক্ত হয়েছে।
            </p>
          </div>
        ) : (
          <>
            {/* Bengali & English Value Proposition */}
            <div className="p-3.5 rounded-2xl bg-slate-800/70 border border-slate-700/60 mb-5 space-y-2 text-xs leading-relaxed text-slate-300">
              <p className="font-semibold text-emerald-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>সরাসরি ফোনে ইনস্টল করুন (Add to Home Screen)</span>
              </p>
              <p>
                ক্রোম বা ব্রাউজার ছাড়াই সরাসরি আপনার ফোনের হোম স্ক্রিন থেকে যেকোনো সময় দ্রুত অ্যাপ ও গেম ডাউনলোড করুন।
              </p>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-700/50 text-[11px] text-slate-400">
                <div>⚡ সুপার ফাস্ট লোডিং</div>
                <div>🔒 নো ভাইরাস বা ম্যালওয়্যার</div>
                <div>📱 হোম স্ক্রিন শর্টকাট</div>
                <div>💾 মাত্র ১.৫ মেগাবাইট সাইজ</div>
              </div>
            </div>

            {/* Guides if browser prompt is bypassed or manual */}
            {installStatus === 'guide' || isIOS || !isInstallable ? (
              <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 mb-5 text-xs text-slate-200 space-y-2">
                <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-emerald-400" />
                  <span>হোম স্ক্রিনে যুক্ত করার নিয়ম (Chrome / Browser):</span>
                </div>
                {isIOS ? (
                  <ol className="list-decimal list-inside space-y-1 text-slate-300 text-[11px] pl-1">
                    <li>Safari ব্রাউজারে নিচে <strong>Share (↑)</strong> বাটনে ট্যাপ করুন।</li>
                    <li>একটু নিচে স্ক্রল করে <strong>&quot;Add to Home Screen&quot;</strong> সিলেক্ট করুন।</li>
                    <li>উপরে <strong>&quot;Add&quot;</strong> চাপলেই হোম স্ক্রিনে অ্যাপ যুক্ত হয়ে যাবে।</li>
                  </ol>
                ) : (
                  <ol className="list-decimal list-inside space-y-1 text-slate-300 text-[11px] pl-1">
                    <li>ক্রোম ব্রাউজারের উপরে ডানদিকের <strong>তিনটি ডট (⋮)</strong> মেনুতে ট্যাপ করুন।</li>
                    <li>মেনু থেকে <strong>&quot;Install app&quot;</strong> অথবা <strong>&quot;Add to Home screen&quot;</strong> সিলেক্ট করুন।</li>
                    <li><strong>&quot;Install&quot;</strong> চাপলেই ফোনের অ্যাপ লিস্টে চলে আসবে।</li>
                  </ol>
                )}
              </div>
            ) : null}

            {/* Primary Action Button */}
            <div className="space-y-2">
              <button
                onClick={handleInstallClick}
                disabled={installStatus === 'installing'}
                className="w-full py-3.5 px-6 rounded-2xl font-black text-sm tracking-wide text-slate-950 bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 active:scale-[0.98] shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 transition-all flex items-center justify-center gap-2 group cursor-pointer"
              >
                <Download className="w-5 h-5 group-hover:translate-y-0.5 transition-transform" />
                <span>
                  {installStatus === 'installing'
                    ? 'ইনস্টল হচ্ছে...'
                    : 'ইনস্টল অ্যাপ / Install Store App'}
                </span>
              </button>

              <button
                onClick={onClose}
                className="w-full py-2.5 text-xs text-slate-400 hover:text-slate-200 transition text-center"
              >
                এখন নয় / Maybe Later
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export const PWAHeaderButton: React.FC = () => {
  const { isInstalled } = usePWAInstall();
  const [modalOpen, setModalOpen] = useState(false);

  if (isInstalled) return null;

  return (
    <>
      <button
        onClick={() => setModalOpen(true)}
        className="relative flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 hover:from-emerald-500/30 hover:to-cyan-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold transition shadow-sm hover:shadow-emerald-500/20 active:scale-95 group"
        title="Install Brother Store App onto your Home Screen"
      >
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
        <Download className="w-3.5 h-3.5 text-emerald-400 group-hover:translate-y-0.5 transition-transform" />
        <span className="hidden sm:inline">ইনস্টল অ্যাপ</span>
        <span className="sm:hidden">Install</span>
      </button>

      <PWAInstallModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
};

export const PWAInstallFloatBanner: React.FC = () => {
  const { isInstalled } = usePWAInstall();
  const [visible, setVisible] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (isInstalled) return;

    // Check if user dismissed today
    const dismissedTime = localStorage.getItem('brother_store_pwa_dismissed');
    if (dismissedTime) {
      const diff = Date.now() - parseInt(dismissedTime, 10);
      if (diff < 24 * 60 * 60 * 1000) {
        return; // dismissed within last 24h
      }
    }

    const timer = setTimeout(() => {
      setVisible(true);
    }, 2500);

    return () => clearTimeout(timer);
  }, [isInstalled]);

  const handleDismiss = (e: React.MouseEvent) => {
    e.stopPropagation();
    setVisible(false);
    localStorage.setItem('brother_store_pwa_dismissed', Date.now().toString());
  };

  if (!visible || isInstalled) return null;

  return (
    <>
      <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:w-96 z-50 animate-slideUp">
        <div
          onClick={() => setModalOpen(true)}
          className="relative flex items-center gap-3.5 p-3.5 rounded-2xl bg-slate-900/95 border-2 border-emerald-500/40 shadow-2xl shadow-emerald-950/80 backdrop-blur-md cursor-pointer hover:border-emerald-400 transition group overflow-hidden"
        >
          {/* Neon rim line */}
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-500" />

          {/* App Logo */}
          <div className="w-11 h-11 rounded-full bg-black border border-emerald-500/50 p-0.5 flex-shrink-0 flex items-center justify-center shadow-md overflow-hidden">
            <img src="/assets/aistudio/Brother_Store_RK_1MB_d40c9314.jpg" alt="Brother Store RK" className="w-full h-full object-cover rounded-full" />
          </div>

          {/* Texts */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-black text-white truncate font-['Orbitron',sans-serif]">Brother Store App</h4>
              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                APK
              </span>
            </div>
            <p className="text-[11px] text-slate-300 truncate">
              হোম স্ক্রিনে ইনস্টল করুন · দ্রুত ডাউনলোড
            </p>
          </div>

          {/* Install Button */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20 active:scale-95 transition"
            >
              ইনস্টল
            </button>
            <button
              onClick={handleDismiss}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <PWAInstallModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
};
