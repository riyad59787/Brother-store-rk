import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Crown,
  Zap,
  ShieldCheck,
  Check,
  Sparkles,
  ArrowRight,
  Flame,
  BadgeCheck,
  Copy,
  QrCode,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  HelpCircle,
  Smartphone,
  Coins,
  Wallet,
  ArrowLeft,
  ChevronRight,
  RefreshCw,
  ExternalLink,
  Info,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Calculator,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { modalBackdropVariants, modalDialogVariants, EASE_4K } from '../lib/motionVariants.ts';

// -------------------------------------------------------------
// 1. VIP MEMBERSHIP TIERS (Basic, Pro, Elite)
// -------------------------------------------------------------
export interface VipTier {
  id: 'basic' | 'pro' | 'elite';
  planId: '7d' | '30d' | '365d';
  nameEn: string;
  nameBn: string;
  badgeEn: string;
  badgeBn: string;
  priceUsd: number;
  priceBdt: number;
  durationEn: string;
  durationBn: string;
  popular?: boolean;
  savings?: string;
  color: string;
  featuresEn: string[];
  featuresBn: string[];
}

export const VIP_TIERS: VipTier[] = [
  {
    id: 'basic',
    planId: '7d',
    nameEn: 'Basic VIP Pass',
    nameBn: 'বেসিক ভিআইপি পাস',
    badgeEn: '7 Days Access',
    badgeBn: '৭ দিনের এক্সেস',
    priceUsd: 2,
    priceBdt: 220,
    durationEn: '7 Days Unlimited',
    durationBn: '৭ দিন আনলিমিটেড',
    color: 'from-blue-500 to-cyan-500',
    featuresEn: [
      'Zero ads on all app download pages',
      'High-speed MediaFire & Cloud mirrors',
      'Cryptographic SHA-256 verified badges',
      'Full APK & Split XAPK installer support',
    ],
    featuresBn: [
      'ডাউনলোড পেজে কোনো বিজ্ঞাপন থাকবে না',
      'হাই-স্পিড মিডিয়াফায়ার ও ক্লাউড মিরর',
      'ক্রিপ্টোগ্রাফিক SHA-256 ভেরিফাইড ব্যাজ',
      'ফুল এপিকে ও স্প্লিট XAPK ইনস্টলার সুবিধা',
    ],
  },
  {
    id: 'pro',
    planId: '30d',
    nameEn: 'Pro VIP Pass',
    nameBn: 'প্রো ভিআইপি পাস',
    badgeEn: 'Best Seller · 30 Days',
    badgeBn: 'সেরা অফার · ৩০ দিন',
    priceUsd: 5,
    priceBdt: 550,
    durationEn: '30 Days Unlimited',
    durationBn: '৩০ দিন আনলিমিটেড',
    popular: true,
    color: 'from-amber-500 via-yellow-400 to-amber-600',
    featuresEn: [
      'Everything in Basic + 100% Ad-Free browsing',
      'Unlimited turbo download bandwidth',
      'Request custom APK updates & modifications',
      'Official VIP Supporter Discord & Telegram role',
      'Early access to weekly game beta releases',
    ],
    featuresBn: [
      'বেসিকের সবকিছু + পুরো সাইটে কোনো অ্যাড নেই',
      'আনলিমিটেড টার্বো ডাউনলোড স্পিড',
      'কাস্টম অ্যাপ ও গেম রিকোয়েস্ট করার সুবিধা',
      'অফিশিয়াল ভিআইপি টেলিগ্রাম ও ডিসকর্ড রোল',
      'সাপ্তাহিক নতুন বেটা গেমসে সবার আগে অ্যাক্সেস',
    ],
  },
  {
    id: 'elite',
    planId: '365d',
    nameEn: 'Elite Lifetime VIP',
    nameBn: 'এলিট লাইফটাইম ভিআইপি',
    badgeEn: 'Full 1 Year · Best Value',
    badgeBn: '১ বছর মেয়াদ · সেরা সঞ্চয়',
    priceUsd: 25,
    priceBdt: 2750,
    durationEn: '365 Days Access',
    durationBn: '৩৬৫ দিন আনলিমিটেড',
    color: 'from-violet-500 via-fuchsia-500 to-pink-500',
    featuresEn: [
      'Full 365 Days uninterrupted VIP access',
      'Direct 1-on-1 developer WhatsApp/Telegram priority',
      'Dedicated private CDN download servers',
      'Exclusive modded releases & source tools',
      'Permanent VIP badge next to user profile reviews',
    ],
    featuresBn: [
      'সম্পূর্ণ ৩৬৫ দিন নিরবচ্ছিন্ন ভিআইপি সুবিধা',
      'সরাসরি ডেভেলপারদের সাথে ১-অন-১ চ্যাট সাপোর্ট',
      'প্রাইভেট ডেডিকেটেড সিডিএন ডাউনলোড সার্ভার',
      'এক্সক্লুসিভ প্রিমিয়াম মোড ও সোর্স ইউটিলিটি',
      'ইউজার রিভিউ ও প্রোফাইলে পার্মানেন্ট এলিট ব্যাজ',
    ],
  },
];

// -------------------------------------------------------------
// 2. PAYMENT GATEWAYS & ACCOUNTS
// -------------------------------------------------------------
export interface PaymentAccount {
  id: string;
  category: 'mfs' | 'crypto';
  provider: 'bkash' | 'nagad' | 'rocket' | 'upay' | 'crypto';
  label: string;
  labelBn: string;
  logoText: string;
  bgColor: string;
  borderColor: string;
  accentColor: string;
  typeNoteEn: string;
  typeNoteBn: string;
  numbersOrAddresses: Array<{
    title: string;
    value: string;
    network?: string;
  }>;
}

export const PAYMENT_ACCOUNTS: PaymentAccount[] = [
  {
    id: 'bkash',
    category: 'mfs',
    provider: 'bkash',
    label: 'bKash (বিকাশ)',
    labelBn: 'বিকাশ (Send Money)',
    logoText: 'bKash',
    bgColor: 'from-pink-600/20 to-pink-950/20',
    borderColor: 'border-pink-500/50',
    accentColor: 'text-pink-400',
    typeNoteEn: 'Send Money (Personal Account)',
    typeNoteBn: 'সেন্ড মানি করুন (পার্সোনাল একাউন্ট)',
    numbersOrAddresses: [
      { title: 'Primary Account (নাম্বার ১)', value: '01746006650' },
      { title: 'Secondary Account (নাম্বার ২)', value: '01320492275' },
    ],
  },
  {
    id: 'nagad',
    category: 'mfs',
    provider: 'nagad',
    label: 'Nagad (নগদ)',
    labelBn: 'নগদ (Send Money)',
    logoText: 'Nagad',
    bgColor: 'from-orange-600/20 to-orange-950/20',
    borderColor: 'border-orange-500/50',
    accentColor: 'text-orange-400',
    typeNoteEn: 'Send Money (Personal Account)',
    typeNoteBn: 'সেন্ড মানি করুন (পার্সোনাল একাউন্ট)',
    numbersOrAddresses: [
      { title: 'Official Account (নগদ নাম্বার)', value: '01320492275' },
    ],
  },
  {
    id: 'rocket',
    category: 'mfs',
    provider: 'rocket',
    label: 'Rocket (রকেট)',
    labelBn: 'রকেট (Send Money)',
    logoText: 'Rocket',
    bgColor: 'from-purple-600/20 to-purple-950/20',
    borderColor: 'border-purple-500/50',
    accentColor: 'text-purple-400',
    typeNoteEn: 'Send Money (Personal DBBL)',
    typeNoteBn: 'সেন্ড মানি করুন (পার্সোনাল একাউন্ট)',
    numbersOrAddresses: [
      { title: 'Primary Account (নাম্বার ১)', value: '01746006650' },
      { title: 'Secondary Account (নাম্বার ২)', value: '01643920399' },
    ],
  },
  {
    id: 'upay',
    category: 'mfs',
    provider: 'upay',
    label: 'Upay (উপায়)',
    labelBn: 'উপায় (Send Money)',
    logoText: 'Upay',
    bgColor: 'from-amber-600/20 to-amber-950/20',
    borderColor: 'border-amber-500/50',
    accentColor: 'text-amber-400',
    typeNoteEn: 'Send Money (Personal Account)',
    typeNoteBn: 'সেন্ড মানি করুন (পার্সোনাল একাউন্ট)',
    numbersOrAddresses: [
      { title: 'Official Account (উপায় নাম্বার)', value: '01320492275' },
    ],
  },
  {
    id: 'crypto',
    category: 'crypto',
    provider: 'crypto',
    label: 'Crypto (Web3 Deposit)',
    labelBn: 'ক্রিপ্টো ডিপোজিট (Multi-Chain)',
    logoText: 'Crypto',
    bgColor: 'from-cyan-600/20 to-emerald-950/20',
    borderColor: 'border-cyan-500/50',
    accentColor: 'text-cyan-400',
    typeNoteEn: 'Direct On-Chain Transfer (USDT / TON / SOL / ETH / POL)',
    typeNoteBn: 'অন-চেইন ট্রান্সফার (সঠিক নেটওয়ার্ক সিলেক্ট করে পাঠান)',
    numbersOrAddresses: [
      {
        title: 'TON (The Open Network)',
        network: 'TON',
        value: 'UQDRlCaYbuqJXHI0l04aq9vrPvlnIyfmQ4d-9vgS_E4eVBVR',
      },
      {
        title: 'TRC20 (TRON Network / USDT)',
        network: 'TRC',
        value: '0xf94710c72b9cdf037c5f86c6727fb9b056b6084a',
      },
      {
        title: 'POL (Polygon / MATIC / USDT)',
        network: 'POL',
        value: '0x6fd8b98a84dfd51dd3be4ee3e0ad0e4b920841d0',
      },
      {
        title: 'ERC20 (Ethereum / USDT)',
        network: 'ERC',
        value: '0x018abcfdbb25cad3afd426cca77ad9d64692a257',
      },
      {
        title: 'BEP20 (Binance Smart Chain / BNB / USDT)',
        network: 'BEP',
        value: 'F644ywMLzhYddj8dkxhWVQXMXMRXJ3XsjHuxxY6BUPp3',
      },
      {
        title: 'SOL (Solana Network)',
        network: 'SOL',
        value: '0x05a7be0be670b8dccc40f9bd00cfefed3785d314',
      },
      {
        title: 'ARB (Arbitrum One)',
        network: 'ARB',
        value: '0xe75b4bcac297fd40330fdadded50fec92394d625',
      },
      {
        title: 'ETH (Ethereum Native)',
        network: 'ETH',
        value: '0x018abcfdbb25cad3afd426cca77ad9d64692a257',
      },
    ],
  },
];

// Fallback Crypto Exchange Rates in USD
const DEFAULT_CRYPTO_RATES: Record<string, number> = {
  TON: 5.2,
  TRC: 1.0, // USDT
  POL: 0.45, // MATIC
  ERC: 1.0, // USDT
  BEP: 1.0, // USDT
  SOL: 185.0,
  ARB: 1.0, // USDT
  ETH: 3150.0,
};

export interface VipPaymentRequest {
  id: string;
  userId?: string | null;
  userEmail?: string | null;
  tierId: 'basic' | 'pro' | 'elite';
  tierName: string;
  method: string;
  accountUsed: string;
  senderAccount: string;
  trxId: string;
  amountExpected: string;
  amountSent?: string;
  cryptoNetwork?: string;
  status: 'pending' | 'verified' | 'rejected';
  issuedPromoCode?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt?: string;
}

export const PremiumModal: React.FC = () => {
  const {
    lang,
    theme,
    premiumModalOpen,
    setPremiumModalOpen,
    publicUser,
    setAuthModalOpen,
    navigate,
  } = useApp();

  const isDark = theme === 'dark';

  // Navigation steps: 'tiers' -> 'payment' -> 'history'
  const [currentStep, setCurrentStep] = useState<'tiers' | 'payment' | 'history'>('tiers');
  const [selectedTier, setSelectedTier] = useState<VipTier>(VIP_TIERS[1]); // Default Pro
  const [selectedMethodId, setSelectedMethodId] = useState<string>('bkash');
  const [selectedCryptoNetwork, setSelectedCryptoNetwork] = useState<string>('TON');

  // Form Fields
  const [senderAccount, setSenderAccount] = useState('');
  const [trxId, setTrxId] = useState('');
  const [amountSent, setAmountSent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState<VipPaymentRequest | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Copy toast & QR view
  const [copyToast, setCopyToast] = useState<string | null>(null);
  const [showQrForAddress, setShowQrForAddress] = useState<string | null>(null);

  // Live Crypto Prices & Real-Time CoinGecko Engine
  const [cryptoPrices, setCryptoPrices] = useState<Record<string, number>>(DEFAULT_CRYPTO_RATES);
  const [cryptoPriceChanges, setCryptoPriceChanges] = useState<Record<string, number>>({
    TON: 2.4,
    SOL: -1.1,
    ETH: 3.2,
    POL: 0.8,
    TRC: 0.0,
  });
  const [cryptoLastUpdated, setCryptoLastUpdated] = useState<number>(Date.now());
  const [cryptoSource, setCryptoSource] = useState<string>('CoinGecko API (Live)');
  const [fetchingPrices, setFetchingPrices] = useState(false);

  // Payment Requests History
  const [userRequests, setUserRequests] = useState<VipPaymentRequest[]>([]);
  const [activeTooltip, setActiveTooltip] = useState<string | null>(null);

  // Load User Requests History from LocalStorage
  const loadUserRequests = () => {
    try {
      const stored = localStorage.getItem('brother_store_vip_requests');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          // If user logged in, filter by user email/id or show all local device requests
          setUserRequests(parsed);
        }
      }
    } catch {}
  };

  useEffect(() => {
    if (premiumModalOpen) {
      loadUserRequests();
      fetchLiveCryptoPrices();
    }
  }, [premiumModalOpen]);

  // Fetch real-time crypto prices using CoinGecko API with proxy & direct fallback
  const fetchLiveCryptoPrices = async () => {
    setFetchingPrices(true);
    try {
      // 1. Fetch from our server proxy (cached, reliable, CORS-free)
      try {
        const proxyRes = await fetch('/api/crypto/prices');
        if (proxyRes.ok) {
          const data = await proxyRes.json();
          if (data.prices) {
            setCryptoPrices((prev) => ({ ...prev, ...data.prices }));
            if (data.changes) setCryptoPriceChanges(data.changes);
            if (data.source) setCryptoSource(data.source);
            setCryptoLastUpdated(data.lastUpdated || Date.now());
            return;
          }
        }
      } catch {}

      // 2. Direct client fallback to CoinGecko Simple Price API
      const res = await fetch(
        'https://api.coingecko.com/api/v3/simple/price?ids=the-open-network,solana,ethereum,matic-network,tether&vs_currencies=usd&include_24hr_change=true'
      );
      if (res.ok) {
        const data = await res.json();
        setCryptoPrices((prev) => ({
          ...prev,
          TON: data['the-open-network']?.usd || DEFAULT_CRYPTO_RATES.TON,
          SOL: data['solana']?.usd || DEFAULT_CRYPTO_RATES.SOL,
          ETH: data['ethereum']?.usd || DEFAULT_CRYPTO_RATES.ETH,
          POL: data['matic-network']?.usd || DEFAULT_CRYPTO_RATES.POL,
          TRC: 1.0,
          ERC: 1.0,
          BEP: 1.0,
          ARB: 1.0,
        }));
        setCryptoPriceChanges({
          TON: data['the-open-network']?.usd_24h_change || 0,
          SOL: data['solana']?.usd_24h_change || 0,
          ETH: data['ethereum']?.usd_24h_change || 0,
          POL: data['matic-network']?.usd_24h_change || 0,
          TRC: 0,
        });
        setCryptoLastUpdated(Date.now());
        setCryptoSource('CoinGecko API (Direct)');
      }
    } catch {
      // Use fallback defaults
    } finally {
      setFetchingPrices(false);
    }
  };

  // Copy handler with toast
  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopyToast(`${label} Copied: ${text.length > 20 ? text.slice(0, 10) + '...' + text.slice(-6) : text}`);
    setTimeout(() => setCopyToast(null), 2500);
  };

  const activeMethod = useMemo(() => {
    return (
      PAYMENT_ACCOUNTS.find((m) => m.id === selectedMethodId) ||
      PAYMENT_ACCOUNTS[0]
    );
  }, [selectedMethodId]);

  // For Crypto: Active Address & Network calculation
  const activeCryptoItem = useMemo(() => {
    if (activeMethod.category !== 'crypto') return null;
    return (
      activeMethod.numbersOrAddresses.find(
        (c) => c.network === selectedCryptoNetwork
      ) || activeMethod.numbersOrAddresses[0]
    );
  }, [activeMethod, selectedCryptoNetwork]);

  // Current token rate and 24h change for live display
  const currentTokenRate = useMemo(() => {
    if (!activeCryptoItem || !activeCryptoItem.network) return 1.0;
    return cryptoPrices[activeCryptoItem.network] || 1.0;
  }, [activeCryptoItem, cryptoPrices]);

  const currentTokenChange = useMemo(() => {
    if (!activeCryptoItem || !activeCryptoItem.network) return 0;
    return cryptoPriceChanges[activeCryptoItem.network] || 0;
  }, [activeCryptoItem, cryptoPriceChanges]);

  // Calculate required amount in BDT / Crypto
  const expectedCryptoAmount = useMemo(() => {
    if (!activeCryptoItem || !activeCryptoItem.network) return '5.00';
    const rate = cryptoPrices[activeCryptoItem.network] || 1.0;
    const requiredCrypto = selectedTier.priceUsd / rate;
    if (activeCryptoItem.network === 'TRC' || activeCryptoItem.network === 'BEP' || activeCryptoItem.network === 'ARB' || activeCryptoItem.network === 'ERC') {
      return `${selectedTier.priceUsd}.00 USDT`;
    }
    return `${requiredCrypto.toFixed(requiredCrypto < 0.1 ? 4 : 2)} ${activeCryptoItem.network}`;
  }, [activeCryptoItem, selectedTier.priceUsd, cryptoPrices]);

  // Handle Submit Payment Request
  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!publicUser) {
      setPremiumModalOpen(false);
      setAuthModalOpen(true);
      return;
    }

    if (!senderAccount.trim() || !trxId.trim()) {
      setFormError(lang === 'bn' ? 'অনুগ্রহ করে সেন্ডার একাউন্ট ও ট্রানজ্যাকশন আইডি (TrxID) প্রদান করুন।' : 'Please fill in your Sender Account and Transaction ID.');
      return;
    }

    setSubmitting(true);
    setFormError(null);

    const targetAccountUsed =
      activeMethod.category === 'crypto'
        ? activeCryptoItem?.value || 'Crypto Wallet'
        : activeMethod.numbersOrAddresses[0].value;

    const newRequest: VipPaymentRequest = {
      id: `VIP-${Math.floor(100000 + Math.random() * 900000)}`,
      userId: publicUser.id ? String(publicUser.id) : null,
      userEmail: publicUser.email || null,
      tierId: selectedTier.id,
      tierName: selectedTier.nameEn,
      method: activeMethod.label,
      accountUsed: targetAccountUsed,
      senderAccount: senderAccount.trim(),
      trxId: trxId.trim(),
      amountExpected:
        activeMethod.category === 'crypto'
          ? expectedCryptoAmount
          : `${selectedTier.priceBdt} BDT (${selectedTier.priceUsd} USD)`,
      amountSent: amountSent.trim() || undefined,
      cryptoNetwork: activeMethod.category === 'crypto' ? selectedCryptoNetwork : undefined,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    try {
      // 1. Save to LocalStorage
      const existing = [...userRequests];
      existing.unshift(newRequest);
      localStorage.setItem('brother_store_vip_requests', JSON.stringify(existing.slice(0, 50)));
      setUserRequests(existing);

      // 2. Post to Backend / Admin Verification Queue
      try {
        await fetch('/api/vip/deposit-request', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newRequest),
        });
      } catch {}

      setSubmittedRequest(newRequest);
      setSenderAccount('');
      setTrxId('');
      setAmountSent('');
      setCurrentStep('history');
    } catch (err: any) {
      setFormError(err.message || 'Failed to submit payment request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!premiumModalOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        key="premium-backdrop"
        variants={modalBackdropVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
        onClick={() => setPremiumModalOpen(false)}
      >
        <motion.div
          key="premium-dialog"
          variants={modalDialogVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={(e) => e.stopPropagation()}
          className={`relative w-full max-w-2xl rounded-[28px] overflow-hidden border shadow-2xl glass-4k-card my-auto ${
            isDark
              ? 'bg-gradient-to-b from-[#0F172A] via-[#0A0E1A] to-[#050811] border-amber-500/30 text-slate-100 shadow-amber-950/40'
              : 'bg-gradient-to-b from-amber-50 via-white to-amber-50/50 border-amber-300 text-slate-900 shadow-xl'
          }`}
        >
          {/* Glowing Ambient Top Glow */}
          <div className="absolute top-0 inset-x-0 h-40 bg-gradient-to-b from-amber-500/20 via-yellow-500/10 to-transparent pointer-events-none" />

          {/* Copy Toast Notification */}
          <AnimatePresence>
            {copyToast && (
              <motion.div
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="absolute top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-emerald-500 text-slate-950 font-bold text-xs shadow-xl flex items-center gap-2 border border-white/20"
              >
                <Check className="w-4 h-4" />
                <span>{copyToast}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Modal Header */}
          <div className="relative px-6 py-5 flex items-center justify-between border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-500 to-yellow-400 flex items-center justify-center text-slate-950 font-bold shadow-lg shadow-amber-500/30">
                <Crown className="w-6 h-6" />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-amber-400 font-bold">
                  <Sparkles className="w-3 h-3 text-yellow-300" />
                  <span>Brother Store VIP Cloud Pass</span>
                </div>
                <h2 className="text-xl font-bold font-display tracking-tight flex items-center gap-2">
                  <span>{lang === 'bn' ? 'ভিআইপি মেম্বারশিপ ও পেমেন্ট' : 'VIP Membership & Payment'}</span>
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Payment History Switcher */}
              <button
                type="button"
                onClick={() => setCurrentStep(currentStep === 'history' ? 'tiers' : 'history')}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 ${
                  currentStep === 'history'
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md'
                    : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-300'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'পেমেন্ট হিস্ট্রি' : 'Payment History'}</span>
                {userRequests.length > 0 && (
                  <span className="w-4 h-4 rounded-full bg-amber-400 text-slate-950 text-[10px] flex items-center justify-center font-bold">
                    {userRequests.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setPremiumModalOpen(false)}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Close VIP modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* ============================================================== */}
          {/* STEP 1: SELECT MEMBERSHIP TIER (Basic, Pro, Elite)             */}
          {/* ============================================================== */}
          {currentStep === 'tiers' && (
            <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
              <div className="text-center space-y-1">
                <h3 className="text-base sm:text-lg font-black font-display text-white">
                  {lang === 'bn' ? 'আপনার ভিআইপি মেম্বারশিপ টিয়ার সিলেক্ট করুন' : 'Choose Your VIP Membership Tier'}
                </h3>
                <p className="text-xs text-slate-400">
                  {lang === 'bn'
                    ? 'যেকোনো প্যাকেজ সিলেক্ট করে বিকাশ, নগদ, রকেট, উপায় বা ক্রিপ্টোতে সহজে পেমেন্ট করুন।'
                    : 'Select your preferred tier, then proceed to send money via bKash, Nagad, Rocket, Upay or Crypto.'}
                </p>
              </div>

              {/* 3 Tier Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {VIP_TIERS.map((tier) => {
                  const isSelected = selectedTier.id === tier.id;
                  return (
                    <div
                      key={tier.id}
                      onClick={() => setSelectedTier(tier)}
                      className={`relative p-4 sm:p-5 rounded-2xl border cursor-pointer transition-all duration-200 flex flex-col justify-between group ${
                        isSelected
                          ? 'border-amber-400 bg-amber-500/10 shadow-lg shadow-amber-500/20 scale-[1.02]'
                          : isDark
                          ? 'border-white/10 bg-white/5 hover:border-white/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      {tier.popular && (
                        <div className="absolute -top-2.5 right-3 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-[10px] uppercase tracking-wider shadow-md">
                          {tier.savings || 'Popular'}
                        </div>
                      )}

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase ${
                              isSelected
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-white/10 text-slate-300'
                            }`}
                          >
                            {lang === 'bn' ? tier.badgeBn : tier.badgeEn}
                          </span>
                          <div
                            className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
                              isSelected
                                ? 'border-amber-400 bg-amber-400 text-slate-950'
                                : 'border-slate-600'
                            }`}
                          >
                            {isSelected && <Check className="w-3.5 h-3.5" />}
                          </div>
                        </div>

                        <h4 className="text-base font-bold font-display text-white">
                          {lang === 'bn' ? tier.nameBn : tier.nameEn}
                        </h4>

                        {/* Price */}
                        <div className="mt-2.5 flex items-baseline gap-1.5">
                          <span className="text-2xl font-black font-mono text-amber-400">
                            ৳{tier.priceBdt}
                          </span>
                          <span className="text-xs text-slate-400 font-mono">
                            (${tier.priceUsd} USD)
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {lang === 'bn' ? tier.durationBn : tier.durationEn}
                        </div>

                        {/* Features list */}
                        <ul className="mt-3.5 space-y-1.5 text-xs text-slate-300 border-t border-white/10 pt-3">
                          {(lang === 'bn' ? tier.featuresBn : tier.featuresEn).map((feat, i) => (
                            <li key={i} className="flex items-start gap-1.5 text-[11px] leading-tight">
                              <Check className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTier(tier);
                          setCurrentStep('payment');
                        }}
                        className={`mt-4 w-full py-2.5 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 ${
                          isSelected
                            ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 shadow-md shadow-amber-500/30'
                            : 'bg-white/10 hover:bg-white/15 text-white'
                        }`}
                      >
                        <span>{lang === 'bn' ? 'পেমেন্ট করুন' : 'Proceed to Pay'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Next Step CTA */}
              <div className="pt-2 flex items-center justify-between">
                <div className="text-xs font-mono text-slate-400">
                  {lang === 'bn' ? 'নির্বাচিত টিয়ার:' : 'Selected Tier:'}{' '}
                  <span className="text-amber-400 font-bold">{selectedTier.nameEn} (৳{selectedTier.priceBdt} / ${selectedTier.priceUsd})</span>
                </div>

                <button
                  type="button"
                  onClick={() => setCurrentStep('payment')}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-slate-950 font-black text-xs inline-flex items-center gap-2 shadow-lg shadow-amber-500/25 hover:opacity-95 active:scale-95 transition-all"
                >
                  <span>{lang === 'bn' ? 'পেমেন্ট মেথড নির্বাচন করুন' : 'Continue to Payment Options'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* STEP 2: CATEGORIZED PAYMENT OPTIONS & SEND MONEY               */}
          {/* ============================================================== */}
          {currentStep === 'payment' && (
            <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
              {/* Back to Tiers Link */}
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <button
                  type="button"
                  onClick={() => setCurrentStep('tiers')}
                  className="text-xs font-bold text-slate-400 hover:text-white inline-flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'টিয়ার পরিবর্তন করুন' : 'Change Tier'}</span>
                </button>

                <div className="text-xs font-mono">
                  <span className="text-slate-400">{lang === 'bn' ? 'প্রদেয় অর্থ:' : 'Payable Amount:'} </span>
                  <span className="text-amber-400 font-bold text-sm">
                    ৳{selectedTier.priceBdt} BDT / ${selectedTier.priceUsd} USD
                  </span>
                </div>
              </div>

              {/* Payment Method Selector Tabs */}
              <div className="space-y-2">
                <label className="block text-xs font-bold font-mono uppercase text-slate-300">
                  {lang === 'bn' ? '১. পেমেন্ট মেথড নির্বাচন করুন' : '1. Choose Payment Method'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {PAYMENT_ACCOUNTS.map((acc) => {
                    const isSelected = selectedMethodId === acc.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setSelectedMethodId(acc.id)}
                        className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1.5 ${
                          isSelected
                            ? `${acc.borderColor} bg-gradient-to-b ${acc.bgColor} text-white shadow-md shadow-amber-500/10 scale-[1.03]`
                            : 'border-white/10 bg-white/5 hover:border-white/20 text-slate-300'
                        }`}
                      >
                        {/* Custom Method Pill Emblem */}
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs font-display shadow-sm ${
                            acc.id === 'bkash'
                              ? 'bg-[#E2136E] text-white'
                              : acc.id === 'nagad'
                              ? 'bg-[#F7941D] text-white'
                              : acc.id === 'rocket'
                              ? 'bg-[#8C3494] text-white'
                              : acc.id === 'upay'
                              ? 'bg-[#005BAC] text-[#FFD200]'
                              : 'bg-cyan-500 text-slate-950'
                          }`}
                        >
                          {acc.id === 'crypto' ? <Coins className="w-5 h-5" /> : acc.logoText[0]}
                        </div>
                        <span className="text-xs font-bold font-display truncate max-w-full">
                          {acc.logoText}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Crypto Network Selector & Real-Time CoinGecko Rate Engine */}
              {activeMethod.category === 'crypto' && (
                <div className="p-4 sm:p-5 rounded-2xl bg-cyan-950/30 border border-cyan-500/40 space-y-4 shadow-lg">
                  {/* Top Header with CoinGecko Live Feed Badge */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-cyan-500/20 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="relative flex items-center justify-center w-2.5 h-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                      </div>
                      <span className="text-xs font-mono font-bold text-cyan-300 flex items-center gap-1.5">
                        <Coins className="w-4 h-4 text-cyan-400" />
                        <span>CoinGecko Real-Time Price Engine</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        {cryptoSource}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <span className="text-[10px] font-mono text-slate-400">
                        {new Date(cryptoLastUpdated).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </span>
                      <button
                        type="button"
                        onClick={fetchLiveCryptoPrices}
                        disabled={fetchingPrices}
                        className="px-2.5 py-1 rounded-lg border border-cyan-500/40 bg-cyan-950/60 hover:bg-cyan-900/40 text-cyan-200 text-[11px] font-mono font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <RefreshCw
                          className={`w-3 h-3 ${fetchingPrices ? 'animate-spin' : ''}`}
                        />
                        <span>{fetchingPrices ? 'Fetching...' : 'Refresh Price'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Network Pills Grid with Live Token Prices */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-2">
                      {lang === 'bn'
                        ? 'ক্রিপ্টো নেটওয়ার্ক ও লাইভ টোকেন রেট (CoinGecko API):'
                        : 'Select Crypto Network & Live Token Value:'}
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {activeMethod.numbersOrAddresses.map((net) => {
                        const netCode = net.network || 'USDT';
                        const isNetSelected = selectedCryptoNetwork === netCode;
                        const rate = cryptoPrices[netCode];
                        const change = cryptoPriceChanges[netCode];
                        return (
                          <button
                            key={netCode}
                            type="button"
                            onClick={() => setSelectedCryptoNetwork(netCode)}
                            className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                              isNetSelected
                                ? 'bg-gradient-to-br from-cyan-500/30 via-teal-500/20 to-slate-900 border-cyan-400 ring-1 ring-cyan-400 shadow-md shadow-cyan-500/20'
                                : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-cyan-500/40'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono font-bold text-xs text-white">
                                {netCode}
                              </span>
                              {change !== undefined && change !== 0 && (
                                <span
                                  className={`text-[9px] font-mono font-bold ${
                                    change >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                  }`}
                                >
                                  {change >= 0 ? '+' : ''}
                                  {change.toFixed(1)}%
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-cyan-300 font-semibold mt-0.5">
                              {rate
                                ? rate >= 100
                                  ? `$${rate.toLocaleString()}`
                                  : `$${rate.toFixed(2)}`
                                : '$1.00'}
                              <span className="text-[9px] text-slate-400 ml-1">USD</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Real-Time Live Market Value & USD Equivalent Calculator */}
                  <div className="p-3.5 rounded-xl bg-slate-900/90 border border-cyan-500/30 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-2.5">
                      <div className="space-y-0.5">
                        <div className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-cyan-400" />
                          <span>CoinGecko Live Exchange Rate</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-base sm:text-lg font-black font-mono text-white">
                            1 {activeCryptoItem?.network} = $
                            {currentTokenRate >= 100
                              ? currentTokenRate.toLocaleString()
                              : currentTokenRate.toFixed(2)}{' '}
                            USD
                          </span>
                          {currentTokenChange !== 0 && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-0.5 ${
                                currentTokenChange >= 0
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-rose-500/20 text-rose-300'
                              }`}
                            >
                              {currentTokenChange >= 0 ? (
                                <TrendingUp className="w-3 h-3" />
                              ) : (
                                <TrendingDown className="w-3 h-3" />
                              )}
                              <span>
                                {currentTokenChange >= 0 ? '+' : ''}
                                {currentTokenChange.toFixed(2)}% (24h)
                              </span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-left sm:text-right">
                        <div className="text-[10px] font-mono uppercase text-slate-400">
                          Selected VIP Pass Price
                        </div>
                        <div className="text-sm font-black font-mono text-amber-400">
                          ${selectedTier.priceUsd}.00 USD ({selectedTier.priceBdt} ৳)
                        </div>
                      </div>
                    </div>

                    {/* Dynamic Crypto Equivalent Banner */}
                    <div className="p-3 rounded-lg bg-cyan-950/50 border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <span className="text-[11px] font-mono text-slate-300">
                          {lang === 'bn'
                            ? 'লাইভ রেট অনুযায়ী প্রয়োজনীয় পরিমাণ:'
                            : 'Live Crypto Deposit Requirement:'}
                        </span>
                        <div className="text-base sm:text-lg font-black font-mono text-cyan-300 flex items-center gap-2">
                          <span>{expectedCryptoAmount}</span>
                          <span className="text-xs font-normal text-slate-400">
                            (≈ ${selectedTier.priceUsd}.00 USD market value)
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const pureVal = expectedCryptoAmount.split(' ')[0];
                          handleCopy(pureVal, `${activeCryptoItem?.network} Amount`);
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 text-xs font-mono font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Exact Amount ({expectedCryptoAmount.split(' ')[0]})</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ============================================================== */}
              {/* DISPLAY NUMBERS / ADDRESSES WITH COPY & QR CODE                */}
              {/* ============================================================== */}
              <div className="space-y-3">
                <label className="block text-xs font-bold font-mono uppercase text-slate-300">
                  {lang === 'bn'
                    ? `২. এই নাম্বারে ${selectedTier.priceBdt} ৳ সেন্ড মানি করুন`
                    : `2. Send Money / Deposit to Official Account`}
                </label>

                {activeMethod.category === 'mfs' ? (
                  <div className="space-y-2.5">
                    {activeMethod.numbersOrAddresses.map((accItem, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-2xl bg-slate-900/90 border border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-[11px] font-mono text-slate-400">
                            {accItem.title} · {activeMethod.typeNoteBn}
                          </div>
                          <div className="text-base sm:text-lg font-black font-mono text-white tracking-wider mt-0.5 select-all">
                            {accItem.value}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 w-full sm:w-auto">
                          <button
                            type="button"
                            onClick={() => handleCopy(accItem.value, `${activeMethod.logoText} Number`)}
                            className="flex-1 sm:flex-initial px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>{lang === 'bn' ? 'কপি নাম্বার' : 'Copy Number'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setShowQrForAddress(showQrForAddress === accItem.value ? null : accItem.value)
                            }
                            className="p-2 rounded-xl border border-white/10 hover:bg-white/10 text-slate-300"
                            title="QR Code"
                          >
                            <QrCode className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  /* Crypto Address Card */
                  <div className="p-4 rounded-2xl bg-slate-900/90 border border-cyan-500/40 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-cyan-300">
                        {activeCryptoItem?.title}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setShowQrForAddress(
                            showQrForAddress === activeCryptoItem?.value ? null : activeCryptoItem?.value || null
                          )
                        }
                        className="text-xs font-mono text-slate-300 hover:text-white inline-flex items-center gap-1"
                      >
                        <QrCode className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{showQrForAddress === activeCryptoItem?.value ? 'Hide QR' : 'Show QR'}</span>
                      </button>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 break-all font-mono text-xs text-white tracking-wider select-all leading-relaxed">
                      {activeCryptoItem?.value}
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[11px] font-mono text-slate-400">
                        {lang === 'bn'
                          ? 'শুধুমাত্র নির্বাচিত চেইনে ক্রিপ্টো ট্রান্সফার করবেন।'
                          : 'Send only on the matching blockchain network.'}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          activeCryptoItem?.value &&
                          handleCopy(activeCryptoItem.value, `${activeCryptoItem.network} Address`)
                        }
                        className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 shadow-md shadow-cyan-500/20 hover:bg-cyan-400 transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'কপি অ্যাড্রেস' : 'Copy Address'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Optional QR Code Drawer */}
                {showQrForAddress && (
                  <div className="p-4 rounded-2xl bg-white text-slate-950 text-center space-y-2 border border-slate-300 animate-smooth-enter max-w-xs mx-auto">
                    <div className="font-bold font-mono text-xs text-slate-700">
                      Scan QR Code to Pay / Transfer
                    </div>
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
                        showQrForAddress
                      )}`}
                      alt="Payment QR Code"
                      className="w-44 h-44 mx-auto rounded-lg shadow-sm"
                    />
                    <div className="text-[10px] font-mono text-slate-500 break-all px-2">
                      {showQrForAddress}
                    </div>
                  </div>
                )}
              </div>

              {/* ============================================================== */}
              {/* STEP 3: TRANSACTION VERIFICATION FORM                          */}
              {/* ============================================================== */}
              <form onSubmit={handleSubmitPayment} className="space-y-3.5 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold font-mono uppercase text-slate-300">
                    {lang === 'bn'
                      ? '৩. টাকা পাঠানোর পর নিচের তথ্য পূরণ করে সাবমিট করুন'
                      : '3. Submit Transaction Details for Instant Verification'}
                  </label>
                  <span className="text-[11px] font-mono text-emerald-400">
                    ✓ Manual Admin Review
                  </span>
                </div>

                {formError && (
                  <div className="p-3 rounded-xl border border-red-500/40 bg-red-500/10 text-xs text-red-300 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      {lang === 'bn'
                        ? 'আপনার সেন্ডার নাম্বার / ওয়ালেট *'
                        : 'Your Sender Number / Wallet *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={senderAccount}
                      onChange={(e) => setSenderAccount(e.target.value)}
                      placeholder={
                        activeMethod.category === 'crypto'
                          ? 'e.g. 0x... or UQ... (Your Wallet)'
                          : 'যে নাম্বার থেকে টাকা পাঠিয়েছেন (017...)'
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-900/90 text-white text-xs font-mono focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      {lang === 'bn'
                        ? 'ট্রানজ্যাকশন আইডি (TrxID / TxHash) *'
                        : 'Transaction ID (TrxID / TxHash) *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={trxId}
                      onChange={(e) => setTrxId(e.target.value)}
                      placeholder={
                        activeMethod.category === 'crypto'
                          ? 'TxHash (e.g. 0xabc123...)'
                          : 'SMS এর TrxID (যেমন: BLK8927429)'
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-900/90 text-white text-xs font-mono focus:border-amber-400 focus:outline-none uppercase"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    {lang === 'bn' ? 'প্রেরিত টাকার পরিমাণ (ঐচ্ছিক)' : 'Sent Amount (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={amountSent}
                    onChange={(e) => setAmountSent(e.target.value)}
                    placeholder={`৳${selectedTier.priceBdt} or ${selectedTier.priceUsd} USD`}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-900/90 text-white text-xs font-mono focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-[11px] font-mono text-slate-400 max-w-sm">
                    {lang === 'bn'
                      ? 'সাবমিট করার পর অ্যাডমিন ভেরিফাই করে আপনাকে প্রোমো কোড পাঠিয়ে দেবেন; কোডটি কপি করলেই প্রো অ্যাক্টিভ হবে।'
                      : 'After verification, Admin issues an activation Promo Code to copy & activate.'}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPremiumModalOpen(false);
                        navigate('/pro-activation?tab=promo');
                      }}
                      className="px-4 py-3 rounded-xl border border-amber-400/50 bg-amber-500/15 text-amber-300 font-bold text-xs cursor-pointer hover:bg-amber-500/25"
                    >
                      {lang === 'bn' ? 'প্রোমো কোড আছে?' : 'Have Promo Code?'}
                    </button>

                    <button
                      type="submit"
                      disabled={submitting || !senderAccount.trim() || !trxId.trim()}
                      className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 text-slate-950 font-black text-xs inline-flex items-center gap-2 shadow-lg shadow-emerald-500/25 hover:opacity-95 active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {submitting
                          ? lang === 'bn' ? 'সাবমিট হচ্ছে...' : 'Submitting Request...'
                          : lang === 'bn' ? 'ডিপোজিট সাবমিট করুন' : 'Submit Payment Request'}
                      </span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* ============================================================== */}
          {/* STEP 3: PAYMENT REQUEST HISTORY & STATUS WITH TOOLTIPS         */}
          {/* ============================================================== */}
          {currentStep === 'history' && (
            <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <button
                  type="button"
                  onClick={() => setCurrentStep('tiers')}
                  className="text-xs font-bold text-slate-400 hover:text-white inline-flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'নতুন ভিআইপি প্যাকেজ কিনুন' : 'New VIP Subscription'}</span>
                </button>

                <div className="text-xs font-mono text-slate-400">
                  {lang === 'bn' ? 'মোট আবেদন:' : 'Total Requests:'} {userRequests.length}
                </div>
              </div>

              {submittedRequest && (
                <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 space-y-2 text-center animate-smooth-enter">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                  <h4 className="text-sm font-bold text-white font-display">
                    {lang === 'bn'
                      ? 'আপনার পেমেন্ট আবেদনটি সফলভাবে জমা হয়েছে!'
                      : 'Payment Request Submitted Successfully!'}
                  </h4>
                  <p className="text-xs text-slate-300 max-w-md mx-auto">
                    {lang === 'bn'
                      ? `আবেদন আইডি: ${submittedRequest.id}। অ্যাডমিন চেক করে আপনার প্রোমো কোড পাঠাবেন — কোডটি কপি করে বসালেই প্রো অ্যাক্টিভ হয়ে যাবে।`
                      : `Request ID: ${submittedRequest.id}. Admin will issue your activation Promo Code once verified.`}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPremiumModalOpen(false);
                      navigate('/pro-activation?tab=promo');
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs cursor-pointer"
                  >
                    {lang === 'bn' ? 'প্রোমো কোড পেজে যান →' : 'Open Promo Code Page →'}
                  </button>
                </div>
              )}

              {userRequests.length === 0 ? (
                <div className="p-8 text-center space-y-3 rounded-2xl border border-dashed border-white/10">
                  <Clock className="w-10 h-10 text-slate-600 mx-auto" />
                  <div className="text-sm font-bold text-slate-300">
                    {lang === 'bn' ? 'কোনো পূর্ববর্তী পেমেন্ট রেকর্ড পাওয়া যায়নি' : 'No Payment Requests Found'}
                  </div>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    {lang === 'bn'
                      ? 'ভিআইপি মেম্বারশিপ পেতে যেকোনো প্যাকেজ নির্বাচন করে সেন্ড মানি করুন।'
                      : 'Subscribe to a VIP pass to enjoy zero ads and unlimited high-speed downloads.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setCurrentStep('tiers')}
                    className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs"
                  >
                    {lang === 'bn' ? 'প্যাকেজ দেখুন' : 'Explore VIP Tiers'}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {userRequests.map((req) => {
                    const statusConfig = {
                      pending: {
                        labelEn: 'Pending Review',
                        labelBn: 'অপেক্ষমান (Pending)',
                        color: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
                        icon: Clock,
                        step: 2,
                        tooltip:
                          lang === 'bn'
                            ? 'আপনার ট্রানজ্যাকশনটি অ্যাডমিন ভেরিফিকেশনের জন্য অপেক্ষমান। সাধারণত ৫-১৫ মিনিটের মধ্যে সক্রিয় হয়।'
                            : 'Your transaction is queued for admin manual verification. Usually activated in 5-15 minutes.',
                      },
                      verified: {
                        labelEn: 'Verified & Active',
                        labelBn: 'সক্রিয় (Active VIP)',
                        color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
                        icon: CheckCircle2,
                        step: 3,
                        tooltip:
                          lang === 'bn'
                            ? 'পেমেন্ট সফলভাবে ভেরিফাই করা হয়েছে এবং আপনার ভিআইপি স্ট্যাটাস সক্রিয় রয়েছে।'
                            : 'Payment verified! Your VIP status is active with full high-speed access.',
                      },
                      rejected: {
                        labelEn: 'Verification Failed',
                        labelBn: 'বাতিল (Rejected)',
                        color: 'bg-red-500/20 text-red-300 border-red-500/40',
                        icon: XCircle,
                        step: 1,
                        tooltip:
                          lang === 'bn'
                            ? 'ট্রানজ্যাকশন আইডি মেলেনি বা ভুল পেমেন্ট তথ্য দেওয়া হয়েছে। সহায়তার জন্য ডেভেলপার সাপোর্টে যোগাযোগ করুন।'
                            : 'Transaction mismatch or incorrect deposit info. Contact support for assistance.',
                      },
                    }[req.status] || {
                      labelEn: 'Pending',
                      labelBn: 'অপেক্ষমান',
                      color: 'bg-slate-700 text-slate-300 border-slate-600',
                      icon: Clock,
                      step: 1,
                      tooltip: 'Under review',
                    };

                    const StatusIcon = statusConfig.icon;

                    return (
                      <div
                        key={req.id}
                        className="p-4 rounded-2xl bg-slate-900/80 border border-white/10 space-y-3 relative group"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-2.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-amber-400 font-bold">
                              #{req.id}
                            </span>
                            <span className="text-white font-bold text-sm">
                              {req.tierName}
                            </span>
                            <span className="text-xs font-mono text-slate-400">
                              · {req.method}
                            </span>
                          </div>

                          {/* Dynamic Status Indicator with Interactive Tooltip */}
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() =>
                                setActiveTooltip(activeTooltip === req.id ? null : req.id)
                              }
                              onMouseEnter={() => setActiveTooltip(req.id)}
                              onMouseLeave={() => setActiveTooltip(null)}
                              className={`px-3 py-1 rounded-full text-xs font-mono font-bold border inline-flex items-center gap-1.5 cursor-pointer ${statusConfig.color}`}
                            >
                              <StatusIcon className="w-3.5 h-3.5" />
                              <span>{lang === 'bn' ? statusConfig.labelBn : statusConfig.labelEn}</span>
                              <Info className="w-3 h-3 opacity-60 ml-0.5" />
                            </button>

                            {/* Tooltip Popover */}
                            {activeTooltip === req.id && (
                              <div className="absolute right-0 top-8 z-30 w-64 p-2.5 rounded-xl bg-slate-950 border border-white/20 text-slate-200 text-xs shadow-2xl animate-smooth-enter">
                                <div className="font-bold text-amber-300 mb-0.5 flex items-center gap-1">
                                  <Info className="w-3.5 h-3.5" />
                                  <span>{lang === 'bn' ? 'স্ট্যাটাস ব্যাখ্যা' : 'Status Details'}</span>
                                </div>
                                <p className="leading-relaxed text-[11px]">{statusConfig.tooltip}</p>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Visual Transaction Progress Steps */}
                        <div className="space-y-1.5 pt-1">
                          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                            <span>Step 1: Submitted</span>
                            <span>Step 2: Admin Review</span>
                            <span>Step 3: VIP Active</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden flex">
                            <div
                              className={`h-full transition-all duration-500 ${
                                req.status === 'verified'
                                  ? 'w-full bg-emerald-400'
                                  : req.status === 'rejected'
                                  ? 'w-1/3 bg-red-500'
                                  : 'w-2/3 bg-amber-400 animate-pulse'
                              }`}
                            />
                          </div>
                        </div>

                        {/* Details Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs font-mono">
                          <div>
                            <span className="text-slate-500 block text-[10px]">TrxID / Hash</span>
                            <span className="text-slate-200 font-bold truncate block select-all">
                              {req.trxId}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[10px]">Sender</span>
                            <span className="text-slate-200 truncate block select-all">
                              {req.senderAccount}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[10px]">Expected Amount</span>
                            <span className="text-amber-300 font-bold">
                              {req.amountExpected}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[10px]">Requested Date</span>
                            <span className="text-slate-400 text-[11px]">
                              {new Date(req.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
