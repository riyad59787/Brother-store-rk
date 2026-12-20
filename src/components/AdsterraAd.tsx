import React, { useEffect, useRef, useState } from 'react';
import { ShieldCheck, Sparkles, ExternalLink, Crown } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

export type AdsterraFormat =
  | 'native'
  | 'banner-160x600'
  | 'banner-160x300'
  | 'banner-300x250'
  | 'banner-728x90'
  | 'banner-468x60'
  | 'social-bar';

interface AdsterraAdProps {
  format?: AdsterraFormat;
  className?: string;
}

const ADSTERRA_DIRECT_LINK = 'https://ardance.org/4/f50429df5b3ae359492920281521fbf8';
const ADSTERRA_NATIVE_CONTAINER_ID = 'container-d2edbc9de801999d4d4ee4dc47edcd5e';
const ADSTERRA_NATIVE_SCRIPT_SRC =
  'https://bellnewyork.org/21/d2edbc9de801999d4d4ee4dc47edcd5e';

const BANNER_CONFIGS: Record<
  Exclude<AdsterraFormat, 'native'>,
  { key: string; width: number; height: number; src: string }
> = {
  'banner-160x600': {
    key: '286064493b1ba918ed27b1bc2ece903f',
    width: 160,
    height: 600,
    src: 'https://bellnewyork.org/22/286064493b1ba918ed27b1bc2ece903f',
  },
  'banner-160x300': {
    key: '41b1acc5fbb4a03ab06055d66e6d26b5',
    width: 160,
    height: 300,
    src: 'https://bellnewyork.org/22/41b1acc5fbb4a03ab06055d66e6d26b5',
  },
  // Map legacy formats cleanly onto the user's real active Adsterra keys
  'banner-300x250': {
    key: '41b1acc5fbb4a03ab06055d66e6d26b5',
    width: 160,
    height: 300,
    src: 'https://bellnewyork.org/22/41b1acc5fbb4a03ab06055d66e6d26b5',
  },
  'banner-728x90': {
    key: '41b1acc5fbb4a03ab06055d66e6d26b5',
    width: 160,
    height: 300,
    src: 'https://bellnewyork.org/22/41b1acc5fbb4a03ab06055d66e6d26b5',
  },
  'banner-468x60': {
    key: '41b1acc5fbb4a03ab06055d66e6d26b5',
    width: 160,
    height: 300,
    src: 'https://bellnewyork.org/22/41b1acc5fbb4a03ab06055d66e6d26b5',
  },
  'social-bar': {
    key: '41b1acc5fbb4a03ab06055d66e6d26b5',
    width: 160,
    height: 300,
    src: 'https://bellnewyork.org/22/41b1acc5fbb4a03ab06055d66e6d26b5',
  },
};

export const AdsterraAd: React.FC<AdsterraAdProps> = ({
  format = 'banner-160x300',
  className = '',
}) => {
  const {
    adSettings,
    theme,
    lang,
    currentPath,
    adminProfile,
    shouldShowAds,
    setSupportModalOpen,
    setPremiumModalOpen,
  } = useApp();

  const iframeHostRef = useRef<HTMLDivElement>(null);
  const nativeHostRef = useRef<HTMLDivElement>(null);
  const [adFilled, setAdFilled] = useState(false);
  const [showFallback, setShowFallback] = useState(false);

  const isDark = theme === 'dark';

  const activePath =
    currentPath || (typeof window !== 'undefined' ? window.location.pathname : '');
  const isAdminRoute =
    activePath.startsWith('/admin') ||
    activePath.startsWith('/brother-control-portal') ||
    activePath.startsWith('/secure-admin-portal') ||
    Boolean(adminProfile);

  // Native Banner Injection (<div id="container-d2edbc9de801999d4d4ee4dc47edcd5e"></div>)
  useEffect(() => {
    if (format !== 'native') return;
    if (!shouldShowAds || isAdminRoute) {
      if (nativeHostRef.current) nativeHostRef.current.innerHTML = '';
      return;
    }

    const host = nativeHostRef.current;
    if (!host) return;

    setAdFilled(false);
    setShowFallback(false);
    host.innerHTML = '';

    const containerDiv = document.createElement('div');
    containerDiv.id = ADSTERRA_NATIVE_CONTAINER_ID;
    containerDiv.style.width = '100%';
    host.appendChild(containerDiv);

    const script = document.createElement('script');
    script.async = true;
    script.setAttribute('fetchpriority', 'high');
    script.setAttribute('data-cfasync', 'false');
    script.src = ADSTERRA_NATIVE_SCRIPT_SRC;
    script.onerror = () => {
      setShowFallback(true);
    };
    host.appendChild(script);

    const checkTimer = setTimeout(() => {
      const hasChildren = containerDiv.childNodes.length > 0 && containerDiv.offsetHeight > 12;
      if (hasChildren) {
        setAdFilled(true);
        setShowFallback(false);
      } else {
        setShowFallback(true);
      }
    }, 2200);

    return () => {
      clearTimeout(checkTimer);
      host.innerHTML = '';
    };
  }, [format, shouldShowAds, isAdminRoute]);

  // Isolated Iframe Injection for atOptions Banners (160x600 and 160x300)
  useEffect(() => {
    if (format === 'native') return;
    if (!shouldShowAds || isAdminRoute) {
      if (iframeHostRef.current) iframeHostRef.current.innerHTML = '';
      return;
    }

    const container = iframeHostRef.current;
    if (!container) return;

    const cfg = BANNER_CONFIGS[format] || BANNER_CONFIGS['banner-160x300'];

    setAdFilled(false);
    setShowFallback(false);
    container.innerHTML = '';

    let fillCheckTimer: ReturnType<typeof setTimeout> | undefined;

    try {
      const iframe = document.createElement('iframe');
      iframe.title = `Advertisement ${cfg.width}x${cfg.height}`;
      iframe.width = String(cfg.width);
      iframe.height = String(cfg.height);
      iframe.style.border = 'none';
      iframe.style.overflow = 'hidden';
      iframe.style.maxWidth = '100%';
      iframe.style.display = 'block';
      iframe.scrolling = 'no';
      iframe.setAttribute('data-ad-key', cfg.key);

      container.appendChild(iframe);

      const doc = iframe.contentWindow?.document || iframe.contentDocument;
      if (doc) {
        doc.open();
        doc.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <style>
                html, body {
                  margin: 0;
                  padding: 0;
                  width: 100%;
                  height: 100%;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  background: transparent;
                  overflow: hidden;
                }
              </style>
            </head>
            <body>
              <script>
                atOptions = {
                  'key' : '${cfg.key}',
                  'format' : 'iframe',
                  'height' : ${cfg.height},
                  'width' : ${cfg.width},
                  'params' : {}
                };
              </script>
              <script data-cfasync="false" src="${cfg.src}" onerror="window.parent.postMessage('ad_banner_blocked_${cfg.key}', '*')"></script>
            </body>
          </html>
        `);
        doc.close();
      }

      fillCheckTimer = setTimeout(() => {
        try {
          const iDoc = iframe.contentDocument || iframe.contentWindow?.document;
          const bodyNodes = iDoc?.body ? Array.from(iDoc.body.children) : [];
          const hasVisibleCreative = bodyNodes.some(
            (el) =>
              el.tagName !== 'SCRIPT' &&
              (el.getBoundingClientRect().height > 10 ||
                el.querySelector('img, iframe, a, ins') !== null)
          );
          if (hasVisibleCreative) {
            setAdFilled(true);
            setShowFallback(false);
          } else {
            iframe.style.display = 'none';
            setShowFallback(true);
          }
        } catch {
          setAdFilled(true);
          setShowFallback(false);
        }
      }, 2000);
    } catch {
      setShowFallback(true);
    }

    const handleMessage = (e: MessageEvent) => {
      if (e.data === `ad_banner_blocked_${cfg.key}`) {
        setShowFallback(true);
      }
    };
    window.addEventListener('message', handleMessage);

    return () => {
      if (fillCheckTimer) clearTimeout(fillCheckTimer);
      window.removeEventListener('message', handleMessage);
      if (container) container.innerHTML = '';
    };
  }, [format, shouldShowAds, isAdminRoute]);

  if (!shouldShowAds || isAdminRoute) return null;

  const directOfferUrl =
    (adSettings as any)?.adsterraDirectLink?.trim() ||
    adSettings?.monetagDirectLink?.trim() ||
    ADSTERRA_DIRECT_LINK;

  const isNative = format === 'native';
  const cfg = isNative ? null : BANNER_CONFIGS[format] || BANNER_CONFIGS['banner-160x300'];
  const containerMaxWidth = isNative ? '100%' : `${Math.max(cfg!.width, 180)}px`;
  const containerMinHeight = isNative ? '110px' : `${cfg!.height}px`;

  return (
    <div
      className={`relative mx-auto flex flex-col items-center justify-center my-3 w-full ${className}`}
      style={{ maxWidth: containerMaxWidth }}
    >
      {/* Subtle Neutral Ad Disclosure */}
      <div className="w-full flex items-center justify-between text-[10px] font-mono text-slate-500 px-2 py-1">
        <span className="flex items-center gap-1 text-emerald-500 font-semibold">
          <ShieldCheck className="w-3 h-3" />
          <span>Advertisement</span>
        </span>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPremiumModalOpen(true)}
            className="text-amber-500 hover:text-amber-400 inline-flex items-center gap-0.5 font-semibold cursor-pointer"
          >
            <Crown className="w-2.5 h-2.5" />
            <span>{lang === 'bn' ? 'অ্যাড-ফ্রি VIP' : 'Go Ad-Free'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSupportModalOpen(true)}
            className="text-slate-400 hover:text-emerald-400 underline cursor-pointer"
          >
            {lang === 'bn' ? 'সাপোর্ট' : 'Support'}
          </button>
        </div>
      </div>

      {/* Ad Container */}
      <div
        className={`relative w-full flex items-center justify-center rounded-2xl overflow-hidden border transition-all ${
          isDark
            ? 'bg-[#101829] border-emerald-500/25 shadow-md'
            : 'bg-white border-slate-200 shadow-xs'
        }`}
        style={{
          minHeight: containerMinHeight,
        }}
      >
        {isNative ? (
          <div
            ref={nativeHostRef}
            className={`w-full ${showFallback && !adFilled ? 'hidden' : 'block'}`}
          />
        ) : (
          <div
            ref={iframeHostRef}
            className={`flex items-center justify-center ${
              showFallback && !adFilled ? 'hidden' : 'w-full h-full'
            }`}
          />
        )}

        {showFallback && !adFilled && (
          <div
            className={`w-full h-full p-4 flex ${
              isNative
                ? 'flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left'
                : 'flex-col items-center justify-center text-center gap-3'
            }`}
          >
            <div className={`flex items-center gap-3 min-w-0 ${isNative ? '' : 'flex-col'}`}>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-400 text-slate-950 flex items-center justify-center shrink-0 shadow-md">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div
                  className={`text-xs sm:text-sm font-bold font-display ${
                    isDark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {lang === 'bn' ? 'হাই-স্পিড APK অফার' : 'Brother Store Featured Offer'}
                </div>
                <p
                  className={`text-[11px] line-clamp-3 mt-0.5 ${
                    isDark ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  {lang === 'bn'
                    ? 'ফ্রি ও সুপারফাস্ট APK ডাউনলোড চালু রাখতে আমাদের অফিসিয়াল অফার ভিজিট করুন।'
                    : 'Keep APK downloads free and high-speed by visiting our featured offer.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href={directOfferUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <span>Open Offer</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
