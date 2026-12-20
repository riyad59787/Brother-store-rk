import React from 'react';

export type PaymentBrandId = 'bkash' | 'nagad' | 'rocket' | 'crypto' | 'upay';

export const ORDERED_PAYMENT_BRAND_IDS: PaymentBrandId[] = [
  'bkash',
  'nagad',
  'rocket',
  'crypto',
  'upay',
];

interface BrandLogoProps {
  brand: PaymentBrandId;
  size?: 'sm' | 'md' | 'lg';
}

export const PaymentBrandLogo: React.FC<BrandLogoProps> = ({ brand, size = 'md' }) => {
  const dim =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';

  switch (brand) {
    case 'bkash':
      return (
        <div
          className={`${dim} rounded-xl bg-white flex items-center justify-center p-1.5 shadow-sm border border-pink-200 shrink-0`}
        >
          {/* Full-Color bKash Bird Emblem */}
          <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
            <path d="M12 14L34 28L25 42L12 14Z" fill="#E2136E" />
            <path d="M34 28L54 16L43 34L34 28Z" fill="#DF1B74" />
            <path d="M25 42L43 34L31 54L25 42Z" fill="#C20E5B" />
            <path d="M18 32L25 42L12 48L18 32Z" fill="#9E0B4A" />
            <path d="M54 16L60 22L49 27L54 16Z" fill="#F43F8E" />
            <circle cx="48" cy="21" r="2.2" fill="#FFFFFF" />
          </svg>
        </div>
      );

    case 'nagad':
      return (
        <div
          className={`${dim} rounded-xl bg-white flex items-center justify-center p-1.5 shadow-sm border border-orange-200 shrink-0`}
        >
          {/* Full-Color Nagad Swirl Emblem */}
          <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
            <defs>
              <linearGradient id="nagadGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F7941D" />
                <stop offset="100%" stopColor="#E31E24" />
              </linearGradient>
            </defs>
            <circle cx="32" cy="32" r="26" fill="url(#nagadGrad)" />
            <circle cx="32" cy="32" r="19" fill="#FFFFFF" />
            <path
              d="M32 14C41.9 14 50 22.1 50 32C50 39.2 45.7 45.4 39.5 48.3L35 37.5C37.9 36.2 40 33.4 40 30C40 25.6 36.4 22 32 22C27.6 22 24 25.6 24 30C24 34.4 27.6 38 32 38L27.5 49.4C19.6 47.4 14 40.4 14 32C14 22.1 22.1 14 32 14Z"
              fill="url(#nagadGrad)"
            />
            <circle cx="32" cy="30" r="4.5" fill="#E31E24" />
          </svg>
        </div>
      );

    case 'rocket':
      return (
        <div
          className={`${dim} rounded-xl bg-white flex items-center justify-center p-1.5 shadow-sm border border-purple-200 shrink-0`}
        >
          {/* Full-Color DBBL Rocket Emblem */}
          <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
            <circle cx="32" cy="32" r="27" fill="#8C3494" />
            <path
              d="M46 16C36 17 27 23 22 32L32 42C41 37 47 28 48 18L46 16Z"
              fill="#FFFFFF"
            />
            <path d="M22 32L14 34L20 40L22 32Z" fill="#FDE047" />
            <path d="M32 42L30 50L24 44L32 42Z" fill="#FDE047" />
            <circle cx="36" cy="28" r="4" fill="#8C3494" />
            <path d="M18 42L12 52L22 46L18 42Z" fill="#FB923C" />
          </svg>
        </div>
      );

    case 'crypto':
      return (
        <div
          className={`${dim} rounded-xl bg-slate-900 flex items-center justify-center p-1.5 shadow-sm border border-cyan-400/50 shrink-0`}
        >
          {/* Full-Color Multi-Chain Web3 Crypto Emblem */}
          <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
            <defs>
              <linearGradient id="cryptoBg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#06B6D4" />
                <stop offset="50%" stopColor="#10B981" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
            </defs>
            <polygon
              points="32,6 55,19 55,45 32,58 9,45 9,19"
              fill="url(#cryptoBg)"
            />
            <polygon points="32,14 45,32 32,40 19,32" fill="#FFFFFF" opacity="0.95" />
            <polygon points="32,42 45,34 32,52 19,34" fill="#FDE047" />
          </svg>
        </div>
      );

    case 'upay':
      return (
        <div
          className={`${dim} rounded-xl bg-[#FFD200] flex items-center justify-center p-1.5 shadow-sm border border-blue-400/40 shrink-0`}
        >
          {/* Full-Color Upay UCB Emblem */}
          <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
            <circle cx="24" cy="18" r="5" fill="#005BAC" />
            <circle cx="40" cy="18" r="5" fill="#E31E24" />
            <path
              d="M17 26H27V38C27 42.5 29.5 45 32 45C34.5 45 37 42.5 37 38V26H47V38C47 47.5 40.5 54 32 54C23.5 54 17 47.5 17 38V26Z"
              fill="#005BAC"
            />
          </svg>
        </div>
      );
  }
};
