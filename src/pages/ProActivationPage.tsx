import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Gift,
  Headphones,
  HelpCircle,
  Home,
  Image as ImageIcon,
  Loader2,
  Mic,
  MicOff,
  QrCode,
  RefreshCw,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Ticket,
  TrendingDown,
  TrendingUp,
  Upload,
  UserCheck,
  X,
  XCircle,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { VIP_TIERS, VipTier, PAYMENT_ACCOUNTS } from '../components/PremiumModal.tsx';
import {
  PaymentBrandLogo,
  PaymentBrandId,
  ORDERED_PAYMENT_BRAND_IDS,
} from '../components/PaymentBrandLogos.tsx';

interface AdminGatewayRecord {
  id: string;
  name: string;
  type: 'MFS' | 'CRYPTO';
  accountNumber?: string;
  accountType?: string;
  cryptoNetwork?: string;
  walletAddress?: string;
  instruction?: string;
  active?: boolean;
}

interface ProMessage {
  id: string;
  threadId: string;
  userEmail?: string;
  userName: string;
  senderRole: 'user' | 'admin';
  text?: string;
  promoCode?: string;
  imageDataUrl?: string;
  voiceDataUrl?: string;
  voiceDurationSec?: number;
  createdAt: string;
}

interface DepositRequestRecord {
  id: string;
  userEmail?: string | null;
  tierId: 'basic' | 'pro' | 'elite';
  tierName: string;
  method: string;
  accountUsed?: string;
  receiverAccount?: string;
  senderAccount: string;
  trxId: string;
  amount?: string;
  amountExpected?: string;
  amountSent?: string;
  currency?: string;
  cryptoNetwork?: string;
  network?: string;
  screenshotDataUrl?: string;
  status: 'pending' | 'verified' | 'rejected';
  issuedPromoCode?: string;
  promoRedeemedAt?: string;
  createdAt?: string;
  timestamp?: number;
}

interface MyPromoCodeItem {
  code: string;
  tierId: 'basic' | 'pro' | 'elite';
  planId: '7d' | '30d' | '365d';
  status: 'active' | 'used' | 'expired';
  maxUses: number;
  usedCount: number;
  expiresAt?: string;
  redeemedAt?: string;
  note?: string;
  createdAt: string;
}

const DEFAULT_CRYPTO_RATES: Record<string, number> = {
  TON: 5.2,
  TRC: 1.0,
  POL: 0.45,
  ERC: 1.0,
  BEP: 1.0,
  SOL: 185.0,
  ARB: 1.0,
  ETH: 3150.0,
};

const MFS_META: Record<
  Exclude<PaymentBrandId, 'crypto'>,
  {
    nameEn: string;
    nameBn: string;
    dialCode: string;
    appName: string;
    panelBg: string;
    panelBorder: string;
    buttonBg: string;
    tileAccent: string;
  }
> = {
  bkash: {
    nameEn: 'bKash',
    nameBn: 'বিকাশ',
    dialCode: '*247#',
    appName: 'bKash',
    panelBg: 'bg-[#D11063]',
    panelBorder: 'border-pink-400/50',
    buttonBg: 'bg-[#9E0849] hover:bg-[#82063B]',
    tileAccent: 'text-[#E2136E]',
  },
  nagad: {
    nameEn: 'Nagad',
    nameBn: 'নগদ',
    dialCode: '*167#',
    appName: 'NAGAD',
    panelBg: 'bg-[#D92027]',
    panelBorder: 'border-red-400/50',
    buttonBg: 'bg-[#9E1117] hover:bg-[#830D12]',
    tileAccent: 'text-[#E31E24]',
  },
  rocket: {
    nameEn: 'Rocket',
    nameBn: 'রকেট',
    dialCode: '*322#',
    appName: 'Rocket',
    panelBg: 'bg-[#8C3494]',
    panelBorder: 'border-purple-400/50',
    buttonBg: 'bg-[#681E6F] hover:bg-[#521558]',
    tileAccent: 'text-[#8C3494]',
  },
  upay: {
    nameEn: 'Upay',
    nameBn: 'উপায়',
    dialCode: '*268#',
    appName: 'Upay',
    panelBg: 'bg-[#005BAC]',
    panelBorder: 'border-blue-400/50',
    buttonBg: 'bg-[#003F7A] hover:bg-[#002F5C]',
    tileAccent: 'text-[#005BAC]',
  },
};

type SectionTab = 'checkout' | 'promo' | 'support' | 'status';

export const ProActivationPage: React.FC = () => {
  const {
    lang,
    setLang,
    theme,
    navigate,
    publicUser,
    isPremiumActive,
    userToken,
    setAuthModalOpen,
    refreshUserDownloads,
    updatePageSeo,
  } = useApp();

  const isDark = theme === 'dark';

  useEffect(() => {
    updatePageSeo({
      title: 'Pro & VIP Membership Activation | Brother Store RK',
      description:
        'Activate Brother Store Pro & VIP via bKash, Nagad, Rocket, Crypto (USDT/TON/SOL/ETH) or Admin Promo Code with instant approval tracking and support chat.',
      canonicalPath: '/pro-activation',
    });
  }, [updatePageSeo]);

  const [activeTab, setActiveTab] = useState<SectionTab>('checkout');
  const [faqOpen, setFaqOpen] = useState(false);

  // Plan & Payment Selection
  const [selectedTier, setSelectedTier] = useState<VipTier>(VIP_TIERS[1]); // Pro 30d
  const [selectedBrand, setSelectedBrand] = useState<PaymentBrandId>('bkash');
  const [selectedAccountIdx, setSelectedAccountIdx] = useState<number>(0);
  const [selectedCryptoNetwork, setSelectedCryptoNetwork] = useState<string>('TON');

  // Dynamic Admin-Configured Payment Methods
  const [adminGateways, setAdminGateways] = useState<AdminGatewayRecord[]>([]);

  // Payment Verification Form State
  const [trxId, setTrxId] = useState('');
  const [senderAccount, setSenderAccount] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [amountSent, setAmountSent] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string | null>(null);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Live CoinGecko Crypto Rates
  const [cryptoPrices, setCryptoPrices] = useState<Record<string, number>>(DEFAULT_CRYPTO_RATES);
  const [cryptoPriceChanges, setCryptoPriceChanges] = useState<Record<string, number>>({});
  const [cryptoSource, setCryptoSource] = useState('CoinGecko API (Live)');
  const [fetchingPrices, setFetchingPrices] = useState(false);
  const [showQr, setShowQr] = useState(false);

  // Copy Toast
  const [copyToast, setCopyToast] = useState<string | null>(null);

  // Promo Code State
  const [promoInput, setPromoInput] = useState('');
  const [redeemingPromo, setRedeemingPromo] = useState(false);
  const [promoFeedback, setPromoFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [myPromoCodes, setMyPromoCodes] = useState<MyPromoCodeItem[]>([]);
  const [promoFilter, setPromoFilter] = useState<'all' | 'active' | 'used' | 'expired'>('all');
  const [copiedPromoCode, setCopiedPromoCode] = useState<string | null>(null);

  // Request Status Tracker State
  const [requestsList, setRequestsList] = useState<DepositRequestRecord[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);

  // Persistent Thread ID for User <-> Admin Messaging
  const threadId = useMemo(() => {
    if (publicUser?.email) return publicUser.email.toLowerCase();
    try {
      const existing = localStorage.getItem('brother_store_support_thread_id');
      if (existing) return existing;
      const created = `guest-${Math.random().toString(36).slice(2, 9)}@visitor.local`;
      localStorage.setItem('brother_store_support_thread_id', created);
      return created;
    } catch {
      return 'guest-visitor@visitor.local';
    }
  }, [publicUser?.email]);

  // Messaging & Voice/Image Support State
  const [messages, setMessages] = useState<ProMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [msgText, setMsgText] = useState('');
  const [msgImageDataUrl, setMsgImageDataUrl] = useState<string | null>(null);
  const [sendingMsg, setSendingMsg] = useState(false);
  const [msgError, setMsgError] = useState<string | null>(null);

  // Browser Voice Recording State
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedVoiceUrl, setRecordedVoiceUrl] = useState<string | null>(null);
  const [recordedDurationSec, setRecordedDurationSec] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);

  const handleCopy = (val: string, label: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    if (label.toLowerCase().includes('promo')) {
      setCopiedPromoCode(val);
      window.setTimeout(() => setCopiedPromoCode((cur) => (cur === val ? null : cur)), 2000);
    }
    setCopyToast(`${label}: ${val.length > 22 ? val.slice(0, 12) + '...' + val.slice(-6) : val}`);
    setTimeout(() => setCopyToast(null), 2600);
  };

  useEffect(() => {
    if (publicUser?.email && !contactEmail) {
      setContactEmail(publicUser.email);
    }
  }, [publicUser?.email, contactEmail]);

  const fetchPaymentGateways = useCallback(async () => {
    try {
      const res = await fetch('/api/payment-methods');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.methods)) {
          setAdminGateways(data.methods);
        }
      }
    } catch {}
  }, []);

  const fetchLiveCryptoPrices = useCallback(async () => {
    setFetchingPrices(true);
    try {
      const proxyRes = await fetch('/api/crypto/prices');
      if (proxyRes.ok) {
        const data = await proxyRes.json();
        if (data.prices) {
          setCryptoPrices((prev) => ({ ...prev, ...data.prices }));
          if (data.changes) setCryptoPriceChanges(data.changes);
          if (data.source) setCryptoSource(data.source);
          return;
        }
      }
      const directRes = await fetch(
        'https://api.coingecko.com/api/v3/simple/price?ids=the-open-network,solana,ethereum,matic-network,tether&vs_currencies=usd&include_24hr_change=true'
      );
      if (directRes.ok) {
        const data = await directRes.json();
        setCryptoPrices((prev) => ({
          ...prev,
          TON: data['the-open-network']?.usd || DEFAULT_CRYPTO_RATES.TON,
          SOL: data['solana']?.usd || DEFAULT_CRYPTO_RATES.SOL,
          ETH: data['ethereum']?.usd || DEFAULT_CRYPTO_RATES.ETH,
          POL: data['matic-network']?.usd || DEFAULT_CRYPTO_RATES.POL,
        }));
        setCryptoSource('CoinGecko API (Direct)');
      }
    } catch {
      // Fallback already populated
    } finally {
      setFetchingPrices(false);
    }
  }, []);

  const requestsLoadedRef = useRef(false);
  const messagesLoadedRef = useRef(false);
  const isPremiumRef = useRef(isPremiumActive);
  isPremiumRef.current = isPremiumActive;

  const fetchMyRequests = useCallback(async () => {
    if (!requestsLoadedRef.current) {
      setLoadingRequests(true);
    }
    try {
      let localList: DepositRequestRecord[] = [];
      try {
        const raw = localStorage.getItem('brother_store_vip_requests');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) localList = parsed;
        }
      } catch {}

      const idsParam = localList.map((r) => r.id).slice(0, 20).join(',');
      const emailParam = publicUser?.email || contactEmail || '';
      const headers: Record<string, string> = {};
      if (userToken) headers.Authorization = `Bearer ${userToken}`;

      const res = await fetch(
        `/api/vip/my-requests?email=${encodeURIComponent(emailParam)}&ids=${encodeURIComponent(idsParam)}`,
        { headers }
      );
      if (res.ok) {
        const data = await res.json();
        const serverReqs: DepositRequestRecord[] = Array.isArray(data.requests) ? data.requests : [];
        const mergedMap = new Map<string, DepositRequestRecord>();
        for (const r of localList) mergedMap.set(r.id, r);
        for (const r of serverReqs) mergedMap.set(r.id, r);
        const merged = Array.from(mergedMap.values()).sort(
          (a, b) =>
            new Date(b.createdAt || b.timestamp || 0).getTime() -
            new Date(a.createdAt || a.timestamp || 0).getTime()
        );
        requestsLoadedRef.current = true;
        setRequestsList(merged);
        if (serverReqs.some((r) => r.status === 'verified') && userToken && !isPremiumRef.current) {
          refreshUserDownloads();
        }
      } else {
        setRequestsList(localList);
      }
    } catch {
      // Fallback to local
    } finally {
      setLoadingRequests(false);
    }
  }, [publicUser?.email, contactEmail, userToken, refreshUserDownloads]);

  const fetchMessages = useCallback(async () => {
    if (!messagesLoadedRef.current) {
      setLoadingMessages(true);
    }
    try {
      const headers: Record<string, string> = {};
      if (userToken) headers.Authorization = `Bearer ${userToken}`;
      const res = await fetch(`/api/pro/messages?threadId=${encodeURIComponent(threadId)}`, {
        headers,
      });
      if (res.ok) {
        const data = await res.json();
        messagesLoadedRef.current = true;
        setMessages(Array.isArray(data.messages) ? data.messages : []);
      }
    } catch {
      // Ignore transient poll errors
    } finally {
      setLoadingMessages(false);
    }
  }, [threadId, userToken]);

  const fetchMyPromoCodes = useCallback(async () => {
    try {
      let localIds: string[] = [];
      try {
        const raw = localStorage.getItem('brother_store_vip_requests');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            localIds = parsed.map((r: any) => r.id).filter(Boolean).slice(0, 25);
          }
        }
      } catch {}

      const headers: Record<string, string> = {};
      if (userToken) headers.Authorization = `Bearer ${userToken}`;
      const emailParam = publicUser?.email || contactEmail || '';
      const res = await fetch(
        `/api/pro/my-promo-codes?email=${encodeURIComponent(emailParam)}&threadId=${encodeURIComponent(
          threadId
        )}&requestIds=${encodeURIComponent(localIds.join(','))}`,
        { headers }
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.promoCodes)) {
          setMyPromoCodes(data.promoCodes);
        }
      }
    } catch {}
  }, [publicUser?.email, contactEmail, threadId, userToken]);

  useEffect(() => {
    fetchPaymentGateways();
    fetchLiveCryptoPrices();
    fetchMyRequests();
    fetchMessages();
    fetchMyPromoCodes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threadId, userToken]);

  useEffect(() => {
    try {
      const qs = new URLSearchParams(window.location.search);
      const tabParam = qs.get('tab');
      if (tabParam === 'promo' || tabParam === 'support' || tabParam === 'status') {
        setActiveTab(tabParam);
      }
    } catch {}
  }, []);

  // Build normalized ordered gateways (bKash -> Nagad -> Rocket -> Crypto -> Upay)
  const orderedGateways = useMemo(() => {
    return ORDERED_PAYMENT_BRAND_IDS.map((brandId) => {
      const base = PAYMENT_ACCOUNTS.find((a) => a.id === brandId) || PAYMENT_ACCOUNTS[0];
      if (brandId !== 'crypto') {
        const dynamicMatch = adminGateways.find((g) => g.id === brandId);
        const list = [...base.numbersOrAddresses];
        if (dynamicMatch?.accountNumber && dynamicMatch.accountNumber !== list[0]?.value) {
          list[0] = { ...list[0], value: dynamicMatch.accountNumber };
        }
        return {
          brandId,
          ...base,
          numbersOrAddresses: list,
        };
      }
      // Merge dynamic crypto wallet updates if Admin modified them
      const cryptoList = base.numbersOrAddresses.map((netItem) => {
        const match = adminGateways.find(
          (g) =>
            g.type === 'CRYPTO' &&
            g.cryptoNetwork &&
            (g.cryptoNetwork.toUpperCase().includes(netItem.network || '') ||
              netItem.title.toUpperCase().includes(g.cryptoNetwork.toUpperCase()))
        );
        if (match?.walletAddress) {
          return { ...netItem, value: match.walletAddress };
        }
        return netItem;
      });
      return {
        brandId,
        ...base,
        numbersOrAddresses: cryptoList,
      };
    });
  }, [adminGateways]);

  const activeGateway = useMemo(
    () => orderedGateways.find((g) => g.brandId === selectedBrand) || orderedGateways[0],
    [orderedGateways, selectedBrand]
  );

  useEffect(() => {
    setSelectedAccountIdx(0);
    setShowQr(false);
  }, [selectedBrand]);

  const activeMfsAccount =
    activeGateway.brandId !== 'crypto'
      ? activeGateway.numbersOrAddresses[selectedAccountIdx] || activeGateway.numbersOrAddresses[0]
      : null;

  const activeCryptoItem =
    activeGateway.brandId === 'crypto'
      ? activeGateway.numbersOrAddresses.find((c) => c.network === selectedCryptoNetwork) ||
        activeGateway.numbersOrAddresses[0]
      : null;

  const currentTokenRate = activeCryptoItem?.network
    ? cryptoPrices[activeCryptoItem.network] || 1.0
    : 1.0;

  const currentTokenChange = activeCryptoItem?.network
    ? cryptoPriceChanges[activeCryptoItem.network] || 0
    : 0;

  const expectedCryptoAmount = useMemo(() => {
    if (!activeCryptoItem?.network) return `${selectedTier.priceUsd}.00 USDT`;
    if (['TRC', 'BEP', 'ARB', 'ERC'].includes(activeCryptoItem.network)) {
      return `${selectedTier.priceUsd}.00 USDT`;
    }
    const amt = selectedTier.priceUsd / currentTokenRate;
    return `${amt.toFixed(amt < 0.1 ? 4 : 3)} ${activeCryptoItem.network}`;
  }, [activeCryptoItem, currentTokenRate, selectedTier.priceUsd]);

  // Helper: read & lightly compress image upload to DataURL
  const handleImageUpload = (
    file: File | undefined,
    onDone: (dataUrl: string) => void,
    onErr?: (msg: string) => void
  ) => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      onErr?.(lang === 'bn' ? 'ছবির সাইজ ৪ MB এর কম হতে হবে।' : 'Image must be under 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onDone(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Submit Deposit Verification Request
  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentMessage(null);

    if (!trxId.trim()) {
      setPaymentMessage({
        type: 'error',
        text:
          lang === 'bn'
            ? 'অনুগ্রহ করে আপনার ট্রানজেকশন আইডি (TrxID / TxHash) দিন।'
            : 'Please enter your Transaction ID (TrxID / TxHash).',
      });
      return;
    }
    if (!senderAccount.trim()) {
      setPaymentMessage({
        type: 'error',
        text:
          lang === 'bn'
            ? 'যে নাম্বার বা ওয়ালেট থেকে টাকা পাঠিয়েছেন সেটি দিন।'
            : 'Please enter the sender phone number or wallet address.',
      });
      return;
    }

    setSubmittingPayment(true);
    const receiverAccount =
      selectedBrand === 'crypto'
        ? activeCryptoItem?.value || 'Crypto Wallet'
        : activeMfsAccount?.value || '01746006650';

    const newReq: DepositRequestRecord = {
      id: `VIP-${Math.floor(100000 + Math.random() * 900000)}`,
      userEmail: publicUser?.email || contactEmail.trim() || 'guest@brotherstore.local',
      tierId: selectedTier.id,
      tierName: selectedTier.nameEn,
      method: activeGateway.label,
      accountUsed: receiverAccount,
      receiverAccount,
      senderAccount: senderAccount.trim(),
      trxId: trxId.trim(),
      amount:
        amountSent.trim() ||
        (selectedBrand === 'crypto' ? expectedCryptoAmount : `${selectedTier.priceBdt}`),
      amountExpected:
        selectedBrand === 'crypto'
          ? expectedCryptoAmount
          : `${selectedTier.priceBdt} BDT ($${selectedTier.priceUsd})`,
      amountSent: amountSent.trim() || undefined,
      currency: selectedBrand === 'crypto' ? selectedCryptoNetwork : 'BDT (৳)',
      cryptoNetwork: selectedBrand === 'crypto' ? selectedCryptoNetwork : undefined,
      network: selectedBrand === 'crypto' ? selectedCryptoNetwork : undefined,
      screenshotDataUrl: screenshotDataUrl || undefined,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    try {
      const payload = { ...newReq, threadId, userName: publicUser?.displayName || 'Visitor' };
      const res = await fetch('/api/vip/deposit-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to submit verification request.');
      }

      const data = await res.json();
      const saved: DepositRequestRecord = data.request || newReq;

      try {
        const raw = localStorage.getItem('brother_store_vip_requests');
        const prev = raw ? JSON.parse(raw) : [];
        const updated = [saved, ...(Array.isArray(prev) ? prev : [])].slice(0, 40);
        localStorage.setItem('brother_store_vip_requests', JSON.stringify(updated));
      } catch {}

      setTrxId('');
      setSenderAccount('');
      setAmountSent('');
      setScreenshotDataUrl(null);
      await Promise.all([fetchMyRequests(), fetchMyPromoCodes()]);
      setPaymentMessage({
        type: 'success',
        text:
          lang === 'bn'
            ? `আপনার পেমেন্ট রিকোয়েস্ট (#${saved.id}) সফলভাবে জমা হয়েছে! অ্যাডমিন যাচাই করে আপনার ইনবক্সে ও প্রোমো কোড সেকশনে অ্যাক্টিভেশন প্রোমো কোড পাঠিয়ে দেবেন।`
            : `Payment request (#${saved.id}) submitted! Admin will verify and issue your activation Promo Code shortly.`,
      });
      setActiveTab('status');
    } catch (err: any) {
      setPaymentMessage({
        type: 'error',
        text: err.message || 'Submission failed.',
      });
    } finally {
      setSubmittingPayment(false);
    }
  };

  // Redeem Promo Code
  const handleRedeemPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoFeedback(null);

    if (!publicUser || !userToken) {
      setPromoFeedback({
        type: 'error',
        text:
          lang === 'bn'
            ? 'প্রোমো কোড ব্যবহার করে আপনার একাউন্টে প্রো চালু করতে অনুগ্রহ করে আগে লগইন বা সাইন-আপ করুন।'
            : 'Please sign in or create an account first to bind the Pro VIP membership to your account.',
      });
      return;
    }

    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoFeedback({
        type: 'error',
        text: lang === 'bn' ? 'অ্যাডমিনের দেওয়া প্রোমো কোডটি লিখুন।' : 'Please enter your Promo Code.',
      });
      return;
    }

    setRedeemingPromo(true);
    try {
      const res = await fetch('/api/pro/promo-codes/redeem', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Invalid or expired promo code.');
      }

      await Promise.all([refreshUserDownloads(), fetchMyPromoCodes(), fetchMyRequests()]);
      try {
        localStorage.setItem('brother_store_vip_sync_ts', String(Date.now()));
      } catch {}
      setPromoInput('');
      setPromoFeedback({
        type: 'success',
        text:
          lang === 'bn'
            ? `অভিনন্দন! প্রোমো কোড (${data.promo?.code}) সফলভাবে অ্যাক্টিভ হয়েছে! আপনার প্রো/ভিআইপি মেম্বারশিপ এখন চালু।`
            : `Congratulations! Promo code ${data.promo?.code} redeemed! Your Pro VIP Pass is now active.`,
      });
    } catch (err: any) {
      setPromoFeedback({
        type: 'error',
        text: err.message || 'Failed to redeem promo code.',
      });
    } finally {
      setRedeemingPromo(false);
    }
  };

  // Voice Note Recording Helpers
  const startVoiceRecording = async () => {
    setMsgError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMsgError(
        lang === 'bn'
          ? 'আপনার ব্রাউজারে মাইক্রোফোন রেকর্ডিং সাপোর্ট করছে না। আপনি নিচে থেকে অডিও ফাইল আপলোড করতে পারবেন।'
          : 'Microphone recording is not supported in this browser. Use the audio upload button instead.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setRecordedVoiceUrl(reader.result);
          }
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecordingVoice(true);
      setRecordingSeconds(0);
      setRecordedDurationSec(0);
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => {
          const next = s + 1;
          setRecordedDurationSec(next);
          if (next >= 60) {
            stopVoiceRecording();
          }
          return next;
        });
      }, 1000);
    } catch {
      setMsgError(
        lang === 'bn'
          ? 'মাইক্রোফোন পারমিশন পাওয়া যায়নি। ব্রাউজার সেটিংস থেকে Mic Allow করুন অথবা অডিও ফাইল আপলোড করুন।'
          : 'Microphone permission denied. Please allow mic access or upload an audio clip.'
      );
    }
  };

  const stopVoiceRecording = () => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecordingVoice(false);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsgError(null);
    if (!msgText.trim() && !msgImageDataUrl && !recordedVoiceUrl) {
      return;
    }
    setSendingMsg(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (userToken) headers.Authorization = `Bearer ${userToken}`;
      const res = await fetch('/api/pro/messages', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          threadId,
          userName: publicUser?.displayName || contactEmail || 'Brother Store Visitor',
          text: msgText.trim() || undefined,
          imageDataUrl: msgImageDataUrl || undefined,
          voiceDataUrl: recordedVoiceUrl || undefined,
          voiceDurationSec: recordedDurationSec || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send message.');

      setMessages((prev) => [...prev, data.message]);
      setMsgText('');
      setMsgImageDataUrl(null);
      setRecordedVoiceUrl(null);
      setRecordedDurationSec(0);
    } catch (err: any) {
      setMsgError(err.message || 'Could not send message.');
    } finally {
      setSendingMsg(false);
    }
  };

  const applyPromoFromMessage = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setPromoInput(code);
    setCopyToast(`Promo Code Copied & Ready: ${code}`);
    setTimeout(() => setCopyToast(null), 2600);
    setActiveTab('promo');
  };

  const selectedMfsMeta =
    selectedBrand !== 'crypto' ? MFS_META[selectedBrand] : null;

  return (
    <div
      className={`min-h-screen pb-16 pt-4 px-3 sm:px-6 transition-colors ${
        isDark ? 'text-slate-100' : 'text-slate-900'
      }`}
    >
      {/* Floating Copy Notification */}
      {copyToast && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{copyToast}</span>
        </div>
      )}

      <div className="max-w-5xl mx-auto space-y-5">
        {/* TOP CHECKOUT HEADER BAR (Matched to Reference Screenshots) */}
        <div
          className={`rounded-2xl border p-4 sm:p-5 shadow-sm transition-colors ${
            isDark ? 'bg-[#0F1626] border-slate-800' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Left: Store Home + Merchant Title */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/')}
                className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-slate-900 border-slate-700 text-slate-200 hover:border-emerald-400'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
                title={lang === 'bn' ? 'হোম পেজে ফিরুন' : 'Back to Store Home'}
              >
                <Home className="w-4 h-4" />
              </button>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Crown className="w-5 h-5 text-amber-500 fill-amber-400" />
                  <h1 className="text-lg sm:text-xl font-bold font-display tracking-tight">
                    {lang === 'bn'
                      ? 'Brother Store RK — প্রো / ভিআইপি অ্যাক্টিভেশন'
                      : 'Brother Store RK — Pro & VIP Activation'}
                  </h1>
                  {isPremiumActive && (
                    <span className="text-xs font-bold text-emerald-500">
                      · {lang === 'bn' ? 'প্রো সক্রিয় ✓' : `Active (${publicUser?.premiumPlan || 'VIP'}) ✓`}
                    </span>
                  )}
                </div>
                <p
                  className={`text-xs mt-0.5 ${
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {lang === 'bn'
                    ? 'পেমেন্ট করে অ্যাডমিন অ্যাপ্রুভাল নিন অথবা অ্যাডমিনের দেওয়া প্রোমো কোড দিয়ে তাৎক্ষণিক প্রো চালু করুন'
                    : 'Complete payment for Admin verification or activate instantly using an Admin-issued Promo Code'}
                </p>
              </div>
            </div>

            {/* Right: En | Bn Switcher + Quick Exit */}
            <div className="flex items-center gap-2.5">
              <div
                className={`inline-flex items-center p-1 rounded-xl border text-xs font-bold ${
                  isDark
                    ? 'bg-slate-900 border-slate-700'
                    : 'bg-slate-100 border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                    lang === 'en'
                      ? 'bg-[#006A4E] text-white shadow-xs'
                      : isDark
                      ? 'text-slate-300 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  En
                </button>
                <button
                  type="button"
                  onClick={() => setLang('bn')}
                  className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                    lang === 'bn'
                      ? 'bg-[#006A4E] text-white shadow-xs'
                      : isDark
                      ? 'text-slate-300 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Bn
                </button>
              </div>

              <button
                type="button"
                onClick={() => navigate('/')}
                className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                  isDark
                    ? 'border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800'
                    : 'border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                }`}
                aria-label="Close Pro Checkout"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 4-Icon Quick Strip (Matched to Screenshot 4: Support, FAQ, Offers/Promo, Login) */}
          <div
            className={`grid grid-cols-4 gap-2 mt-4 pt-4 border-t ${
              isDark ? 'border-slate-800' : 'border-slate-200'
            }`}
          >
            <button
              type="button"
              onClick={() => setActiveTab('support')}
              className={`flex flex-col items-center justify-center gap-1 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'support'
                  ? 'bg-emerald-500/15 text-emerald-500'
                  : isDark
                  ? 'text-slate-300 hover:bg-slate-800/70'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Headphones className="w-5 h-5 text-emerald-500" />
              <span>{lang === 'bn' ? 'সাপোর্ট চ্যাট' : 'Support'}</span>
            </button>

            <button
              type="button"
              onClick={() => setFaqOpen((v) => !v)}
              className={`flex flex-col items-center justify-center gap-1 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                faqOpen
                  ? 'bg-cyan-500/15 text-cyan-500'
                  : isDark
                  ? 'text-slate-300 hover:bg-slate-800/70'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <HelpCircle className="w-5 h-5 text-cyan-500" />
              <span>{lang === 'bn' ? 'নিয়মাবলি' : 'FAQ'}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('promo')}
              className={`flex flex-col items-center justify-center gap-1 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'promo'
                  ? 'bg-amber-500/15 text-amber-500'
                  : isDark
                  ? 'text-slate-300 hover:bg-slate-800/70'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Gift className="w-5 h-5 text-amber-500" />
              <span>{lang === 'bn' ? 'প্রোমো কোড' : 'Promo Code'}</span>
            </button>

            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className={`flex flex-col items-center justify-center gap-1 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                isDark
                  ? 'text-slate-300 hover:bg-slate-800/70'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <UserCheck
                className={`w-5 h-5 ${
                  publicUser ? 'text-emerald-500' : 'text-slate-400'
                }`}
              />
              <span className="truncate max-w-[90px]">
                {publicUser
                  ? publicUser.displayName.split(' ')[0]
                  : lang === 'bn'
                  ? 'লগইন'
                  : 'Login'}
              </span>
            </button>
          </div>
        </div>

        {/* Collapsible FAQ Accordion */}
        {faqOpen && (
          <div
            className={`rounded-2xl border p-5 space-y-2.5 text-xs leading-relaxed ${
              isDark
                ? 'bg-[#0F1626] border-slate-800 text-slate-300'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">
                {lang === 'bn' ? 'পেমেন্ট ও প্রোমো কোড নির্দেশিকা' : 'Payment & Promo Code FAQ'}
              </h2>
              <button
                type="button"
                onClick={() => setFaqOpen(false)}
                className="text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p>
              <strong>১. পেমেন্ট ও প্রোমো কোড ইস্যু:</strong> বিকাশ, নগদ, রকেট বা উপায় থেকে <strong>Send Money</strong> করে ট্রানজেকশন আইডি (TrxID) সাবমিট করুন। অ্যাডমিন যাচাই করে আপনাকে একটি <strong>প্রোমো কোড</strong> পাঠাবেন।
            </p>
            <p>
              <strong>২. প্রোমো কোড কপি ও অ্যাক্টিভ:</strong> ইনবক্স বা "প্রোমো কোড" সেকশনে থাকা কোডটির পাশের <strong>Copy</strong> বাটনে ক্লিক করে কোডটি বসিয়ে ক্লিক করলেই সাথে সাথে প্রো অ্যাক্টিভ হয়ে যাবে।
            </p>
          </div>
        )}

        {/* Active Pro Banner if User is Already Premium */}
        {isPremiumActive && publicUser && (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center">
                <Crown className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-emerald-500">
                  {lang === 'bn'
                    ? 'আপনার ব্রাদার স্টোর প্রো / ভিআইপি মেম্বারশিপ সক্রিয় আছে!'
                    : 'Your Brother Store Pro VIP Membership is Active!'}
                </div>
                <div className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  Plan: <strong className="uppercase">{publicUser.premiumPlan || 'VIP'}</strong>
                  {publicUser.premiumExpiresAt && (
                    <>
                      {' · '}Valid until{' '}
                      {new Date(publicUser.premiumExpiresAt).toLocaleDateString()}
                    </>
                  )}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
            >
              {lang === 'bn' ? 'অ্যাড-ফ্রি স্টোর দেখুন' : 'Browse Ad-Free Store'}
            </button>
          </div>
        )}

        {/* Primary Section Switcher */}
        <div
          className={`grid grid-cols-2 sm:grid-cols-4 gap-2 p-1.5 rounded-2xl border ${
            isDark ? 'bg-[#0F1626] border-slate-800' : 'bg-white border-slate-200'
          }`}
        >
          {(
            [
              {
                id: 'checkout',
                labelBn: '১. পেমেন্ট ও অ্যাক্টিভেশন',
                labelEn: '1. Checkout & Pay',
              },
              {
                id: 'promo',
                labelBn: '২. প্রোমো কোড বসিয়ে প্রো',
                labelEn: '2. Redeem Promo Code',
              },
              {
                id: 'support',
                labelBn: `৩. অ্যাডমিন মেসেজ / ভয়েস (${messages.length})`,
                labelEn: `3. Admin Chat & Voice (${messages.length})`,
              },
              {
                id: 'status',
                labelBn: `৪. রিকোয়েস্ট স্ট্যাটাস (${requestsList.length})`,
                labelEn: `4. Request Status (${requestsList.length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap truncate ${
                activeTab === tab.id
                  ? 'bg-[#004EB3] text-white shadow-sm'
                  : isDark
                  ? 'text-slate-300 hover:bg-slate-800'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {lang === 'bn' ? tab.labelBn : tab.labelEn}
            </button>
          ))}
        </div>

        {/* ================================================================ */}
        {/* TAB 1: PAYMENT CHECKOUT & ORDERED COLORFUL PAYMENT GATEWAYS     */}
        {/* ================================================================ */}
        {activeTab === 'checkout' && (
          <div className="space-y-5">
            {/* Step 1: Select VIP Tier */}
            <div
              className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
                isDark ? 'bg-[#0F1626] border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="text-sm sm:text-base font-bold">
                  {lang === 'bn'
                    ? 'আপনার পছন্দের প্রো প্যাকেজ নির্বাচন করুন'
                    : 'Choose Your Pro Membership Package'}
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('promo')}
                  className="text-xs font-bold text-amber-500 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Ticket className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'bn'
                      ? 'প্রোমো কোড আছে? এখানে ক্লিক করুন'
                      : 'Have a Promo Code? Activate here'}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {VIP_TIERS.map((tier) => {
                  const isSel = selectedTier.id === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setSelectedTier(tier)}
                      className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                        isSel
                          ? isDark
                            ? 'border-emerald-400 bg-emerald-500/10'
                            : 'border-[#004EB3] bg-blue-50/70 shadow-sm'
                          : isDark
                          ? 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
                          : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold">
                          {lang === 'bn' ? tier.nameBn : tier.nameEn}
                        </span>
                        <span
                          className={`text-xs font-semibold ${
                            isSel ? 'text-emerald-500' : 'text-slate-400'
                          }`}
                        >
                          {lang === 'bn' ? tier.badgeBn : tier.badgeEn}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-2 tabular-nums">
                        <span className="text-2xl font-extrabold">৳{tier.priceBdt}</span>
                        <span className="text-xs text-slate-400 font-semibold">
                          (${tier.priceUsd} USD)
                        </span>
                      </div>
                      <ul
                        className={`text-[11px] space-y-1 ${
                          isDark ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        {(lang === 'bn' ? tier.featuresBn : tier.featuresEn)
                          .slice(0, 3)
                          .map((f, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                              <span>{f}</span>
                            </li>
                          ))}
                      </ul>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Blue Bar "পেমেন্ট মেথড" + Full-Color Ordered Wallets Grid */}
            <div
              className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${
                isDark ? 'bg-[#0F1626] border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              {/* Screenshot-Matched Solid Blue Header Bar */}
              <div className="w-full py-2.5 px-4 rounded-xl bg-[#004EB3] text-white text-center font-bold text-sm sm:text-base shadow-sm">
                {lang === 'bn' ? 'পেমেন্ট মেথড নির্বাচন করুন' : 'Payment Methods (পেমেন্ট মেথড)'}
              </div>

              {/* 5 Ordered Full-Color Gateway Cards: bKash -> Nagad -> Rocket -> Crypto -> Upay */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {orderedGateways.map((gw, idx) => {
                  const isActive = gw.brandId === selectedBrand;
                  const ringMap: Record<PaymentBrandId, string> = {
                    bkash: 'border-[#E2136E] ring-2 ring-[#E2136E]/30',
                    nagad: 'border-[#F7941D] ring-2 ring-[#E31E24]/30',
                    rocket: 'border-[#8C3494] ring-2 ring-[#8C3494]/30',
                    crypto: 'border-cyan-500 ring-2 ring-cyan-500/30',
                    upay: 'border-[#005BAC] ring-2 ring-[#FFD200]/50',
                  };
                  const labelMap: Record<PaymentBrandId, { en: string; bn: string }> = {
                    bkash: { en: 'bKash', bn: 'বিকাশ' },
                    nagad: { en: 'Nagad', bn: 'নগদ' },
                    rocket: { en: 'Rocket', bn: 'রকেট' },
                    crypto: { en: 'Crypto', bn: 'ক্রিপ্টো' },
                    upay: { en: 'Upay', bn: 'উপায়' },
                  };

                  return (
                    <button
                      key={gw.brandId}
                      type="button"
                      onClick={() => setSelectedBrand(gw.brandId)}
                      className={`p-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer ${
                        isActive
                          ? `${ringMap[gw.brandId]} ${
                              isDark ? 'bg-slate-800/80' : 'bg-white shadow-md'
                            }`
                          : isDark
                          ? 'border-slate-800 bg-slate-900/60 hover:border-slate-600'
                          : 'border-slate-200 bg-slate-50/70 hover:bg-white hover:border-slate-300'
                      }`}
                    >
                      <PaymentBrandLogo brand={gw.brandId} size="md" />
                      <div className="text-center">
                        <div className="text-xs font-extrabold">
                          {idx + 1}. {lang === 'bn' ? labelMap[gw.brandId].bn : labelMap[gw.brandId].en}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {gw.brandId === 'crypto' ? 'USDT / TON / SOL' : 'Send Money'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Payable Banner Button (Matched to Screenshot 1) */}
              <div className="w-full py-2.5 px-4 rounded-xl bg-[#D9E8FB] text-[#004EB3] font-bold text-center text-sm tabular-nums">
                {lang === 'bn'
                  ? `পে করুন ৳${selectedTier.priceBdt}.00 (${selectedBrand === 'crypto' ? expectedCryptoAmount : `$${selectedTier.priceUsd} USD`})`
                  : `Pay BDT ${selectedTier.priceBdt}.00 (${selectedBrand === 'crypto' ? expectedCryptoAmount : `$${selectedTier.priceUsd} USD`})`}
              </div>
            </div>

            {/* Step 3: Provider-Themed Verification Container (Matched to Screenshots 2, 5, 6) */}
            {selectedBrand !== 'crypto' && selectedMfsMeta ? (
              <form
                onSubmit={handleVerifySubmit}
                className={`rounded-3xl p-4 sm:p-6 text-white shadow-xl border ${selectedMfsMeta.panelBg} ${selectedMfsMeta.panelBorder} space-y-5`}
              >
                {/* White 4-Tile Verification Header: সেন্ড মানি ✓ vs ক্যাশ আউট ✕ / রিচার্জ ✕ / অ্যাড মানি ✕ */}
                <div className="bg-white rounded-2xl p-3.5 sm:p-4 text-slate-900 shadow-md space-y-3">
                  <div className="grid grid-cols-4 gap-2 text-center">
                    {/* Tile 1: Active Send Money */}
                    <div className="p-2 rounded-xl border-2 border-amber-400 bg-amber-50 relative flex flex-col items-center justify-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center absolute -top-2 -right-1 shadow-xs">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                      <Smartphone className={`w-6 h-6 ${selectedMfsMeta.tileAccent}`} />
                      <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-extrabold text-[10px] sm:text-xs whitespace-nowrap">
                        সেন্ড মানি
                      </span>
                    </div>

                    {/* Tiles 2-4: Disabled */}
                    {[
                      { label: 'ক্যাশ আউট' },
                      { label: 'মোবাইল রিচার্জ' },
                      { label: 'অ্যাড মানি' },
                    ].map((tile) => (
                      <div
                        key={tile.label}
                        className="p-2 rounded-xl border border-slate-200 bg-slate-50 relative flex flex-col items-center justify-center gap-1.5 opacity-60"
                      >
                        <span className="w-5 h-5 rounded-full bg-slate-400 text-white flex items-center justify-center absolute -top-2 -right-1">
                          <X className="w-3 h-3 stroke-[3]" />
                        </span>
                        <Smartphone className="w-6 h-6 text-slate-400" />
                        <span className="text-[10px] sm:text-xs font-bold text-slate-500">
                          {tile.label}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Gold Gradient Notice Pill (Exact Bengali Text from Screenshot 5) */}
                  <div className="flex items-center justify-center">
                    <div className="px-6 py-1.5 rounded-full bg-gradient-to-r from-[#E6B83A] via-[#FCE28A] to-[#DFA72C] text-slate-950 font-extrabold text-xs sm:text-sm shadow-xs text-center">
                      সেন্ড মানি (SendMoney) নির্বাচন করুন
                    </div>
                  </div>
                </div>

                {/* Multiple Receiving Numbers Selector if bKash or Rocket has 2 numbers */}
                {activeGateway.numbersOrAddresses.length > 1 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-white/90">
                      {lang === 'bn' ? 'রিসিভার নাম্বার বাছাই করুন:' : 'Select Receiver Number:'}
                    </span>
                    {activeGateway.numbersOrAddresses.map((item, idx) => (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => setSelectedAccountIdx(idx)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          selectedAccountIdx === idx
                            ? 'bg-amber-300 text-slate-950'
                            : 'bg-black/25 text-white hover:bg-black/40'
                        }`}
                      >
                        {item.value}
                      </button>
                    ))}
                  </div>
                )}

                {/* Transaction ID + Sender Info Inputs */}
                <div className="space-y-3">
                  <div className="text-center text-sm sm:text-base font-bold">
                    ট্রানজেকশন আইডি দিন
                  </div>

                  <input
                    type="text"
                    required
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value)}
                    placeholder="ট্রানজেকশন আইডি দিন (যেমন: BLH92X84K)"
                    className="w-full px-4 py-3.5 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 font-semibold text-sm shadow-inner focus:outline-none focus:ring-2 focus:ring-amber-300"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={senderAccount}
                      onChange={(e) => setSenderAccount(e.target.value)}
                      placeholder={
                        lang === 'bn'
                          ? 'আপনার সেন্ডার নাম্বার (যেমন: 017XXXXXXXX)'
                          : 'Your Sender Number (e.g. 017XXXXXXXX)'
                      }
                      className="w-full px-4 py-3 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 font-medium text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                    />
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder={
                        lang === 'bn'
                          ? 'আপনার ইমেইল (প্রো একাউন্টের জন্য)'
                          : 'Account Email (for Pro activation)'
                      }
                      className="w-full px-4 py-3 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 font-medium text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                    />
                  </div>

                  {/* Optional Screenshot Upload */}
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-black/20 rounded-xl p-3">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer hover:underline">
                      <Upload className="w-4 h-4 text-amber-300" />
                      <span>
                        {screenshotDataUrl
                          ? lang === 'bn'
                            ? 'পেমেন্ট স্ক্রিনশট যুক্ত হয়েছে ✓'
                            : 'Payment Screenshot Attached ✓'
                          : lang === 'bn'
                          ? 'পেমেন্ট স্ক্রিনশট আপলোড করুন (ঐচ্ছিক)'
                          : 'Upload Payment Screenshot (Optional)'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleImageUpload(e.target.files?.[0], (url) => setScreenshotDataUrl(url))
                        }
                      />
                    </label>
                    {screenshotDataUrl && (
                      <button
                        type="button"
                        onClick={() => setScreenshotDataUrl(null)}
                        className="text-xs text-amber-200 hover:text-white cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {/* Screenshot-Matched Bengali Step Instructions List */}
                <ul className="space-y-3 text-xs sm:text-sm border-t border-white/20 pt-4">
                  <li className="flex items-start gap-2.5">
                    <span className="w-2 h-2 rounded-full bg-white mt-2 shrink-0" />
                    <span>
                      <strong>{selectedMfsMeta.dialCode}</strong> ডায়াল করে আপনার{' '}
                      {selectedMfsMeta.appName} মোবাইল মেনুতে যান অথবা{' '}
                      {selectedMfsMeta.appName} অ্যাপে যান।
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 border-t border-white/15 pt-2.5">
                    <span className="w-2 h-2 rounded-full bg-white mt-2 shrink-0" />
                    <span>
                      <strong>Send Money</strong> -এ ক্লিক করুন।
                    </span>
                  </li>
                  <li className="flex flex-wrap items-center gap-2.5 border-t border-white/15 pt-2.5">
                    <span className="w-2 h-2 rounded-full bg-white shrink-0" />
                    <span>এই নম্বরে টাকা পাঠান:</span>
                    <span className="font-mono font-extrabold text-amber-300 text-base tabular-nums">
                      {activeMfsAccount?.value}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(activeMfsAccount?.value || '', selectedMfsMeta.nameEn)
                      }
                      className="px-3 py-1 rounded-lg bg-black/35 hover:bg-black/55 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>কপি</span>
                    </button>
                  </li>
                  <li className="flex items-center gap-2.5 border-t border-white/15 pt-2.5">
                    <span className="w-2 h-2 rounded-full bg-white shrink-0" />
                    <span>
                      টাকার পরিমাণ:{' '}
                      <strong className="text-amber-300 text-base tabular-nums">
                        {selectedTier.priceBdt} টাকা
                      </strong>
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 border-t border-white/15 pt-2.5">
                    <span className="w-2 h-2 rounded-full bg-white mt-2 shrink-0" />
                    <span>
                      নিশ্চিত করতে এখন আপনার {selectedMfsMeta.appName} মোবাইল মেনু PIN লিখুন এবং প্রাপক ট্রানজেকশন আইডি (TrxID) উপরের ঘরে দিন।
                    </span>
                  </li>
                </ul>

                {paymentMessage && (
                  <div
                    className={`p-3 rounded-xl text-xs font-bold ${
                      paymentMessage.type === 'success'
                        ? 'bg-emerald-950/80 text-emerald-200 border border-emerald-400/50'
                        : 'bg-black/40 text-amber-200 border border-amber-300/40'
                    }`}
                  >
                    {paymentMessage.text}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingPayment}
                  className={`w-full py-3.5 rounded-xl font-extrabold text-sm sm:text-base text-white shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 ${selectedMfsMeta.buttonBg}`}
                >
                  {submittingPayment ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-5 h-5" />
                  )}
                  <span>{lang === 'bn' ? 'ভেরিফাই' : 'Verify Payment'}</span>
                </button>
              </form>
            ) : (
              /* CRYPTO WEB3 DEPOSIT PANEL (With Live CoinGecko Rates) */
              <form
                onSubmit={handleVerifySubmit}
                className="rounded-3xl p-4 sm:p-6 bg-[#0B1B2B] text-white border border-cyan-500/40 shadow-xl space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <PaymentBrandLogo brand="crypto" size="sm" />
                    <div>
                      <h3 className="font-bold text-sm sm:text-base">
                        Web3 Crypto Deposit (Live CoinGecko USD Rate)
                      </h3>
                      <p className="text-[11px] text-cyan-300">{cryptoSource}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={fetchLiveCryptoPrices}
                    disabled={fetchingPrices}
                    className="px-3 py-1.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${fetchingPrices ? 'animate-spin' : ''}`} />
                    <span>Refresh Rate</span>
                  </button>
                </div>

                {/* Network Selector Pills */}
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {activeGateway.numbersOrAddresses.map((net) => {
                    const isNet = net.network === selectedCryptoNetwork;
                    return (
                      <button
                        key={net.network}
                        type="button"
                        onClick={() => net.network && setSelectedCryptoNetwork(net.network)}
                        className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          isNet
                            ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-sm'
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-cyan-500/50'
                        }`}
                      >
                        {net.network}
                      </button>
                    );
                  })}
                </div>

                {/* Live Exchange Rate & Exact Amount Box */}
                {activeCryptoItem && (
                  <div className="rounded-2xl bg-slate-900/90 border border-cyan-500/30 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-cyan-300">{activeCryptoItem.title}</span>
                      <span className="inline-flex items-center gap-1 tabular-nums font-bold">
                        1 {activeCryptoItem.network} = ${currentTokenRate.toLocaleString(undefined, { maximumFractionDigits: 3 })} USD
                        {currentTokenChange !== 0 && (
                          <span
                            className={`inline-flex items-center ${
                              currentTokenChange >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {currentTokenChange >= 0 ? (
                              <TrendingUp className="w-3.5 h-3.5 ml-1" />
                            ) : (
                              <TrendingDown className="w-3.5 h-3.5 ml-1" />
                            )}
                            {Math.abs(currentTokenChange).toFixed(1)}%
                          </span>
                        )}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 bg-black/40 p-3 rounded-xl">
                      <div>
                        <div className="text-[11px] text-slate-400">
                          {lang === 'bn' ? 'পাঠাতে হবে (Exact Deposit):' : 'Exact Amount Due:'}
                        </div>
                        <div className="text-lg font-extrabold text-amber-300 tabular-nums">
                          {expectedCryptoAmount}{' '}
                          <span className="text-xs text-slate-400 font-normal">
                            (${selectedTier.priceUsd}.00 USD)
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowQr((v) => !v)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <QrCode className="w-4 h-4 text-cyan-400" />
                        <span>{showQr ? 'Hide QR' : 'Show QR'}</span>
                      </button>
                    </div>

                    {showQr && (
                      <div className="flex justify-center p-3 bg-white rounded-xl w-fit mx-auto">
                        <img
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
                            activeCryptoItem.value
                          )}`}
                          alt="Wallet QR Code"
                          className="w-36 h-36"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
                      <span className="font-mono text-xs text-emerald-300 break-all">
                        {activeCryptoItem.value}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(activeCryptoItem.value, activeCryptoItem.network || 'Wallet')
                        }
                        className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shrink-0 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>কপি</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  <input
                    type="text"
                    required
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value)}
                    placeholder="TxID / Transaction Hash দিন"
                    className="w-full px-4 py-3.5 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 font-semibold text-sm"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={senderAccount}
                      onChange={(e) => setSenderAccount(e.target.value)}
                      placeholder="আপনার সেন্ডার ওয়ালেট এড্রেস"
                      className="w-full px-4 py-3 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 font-medium text-xs sm:text-sm"
                    />
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="Account Email (অপশনাল)"
                      className="w-full px-4 py-3 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 font-medium text-xs sm:text-sm"
                    />
                  </div>
                </div>

                {paymentMessage && (
                  <div
                    className={`p-3 rounded-xl text-xs font-bold ${
                      paymentMessage.type === 'success'
                        ? 'bg-emerald-950 text-emerald-200 border border-emerald-500/40'
                        : 'bg-rose-950 text-rose-200 border border-rose-500/40'
                    }`}
                  >
                    {paymentMessage.text}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingPayment}
                  className="w-full py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-sm sm:text-base transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {submittingPayment ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-5 h-5" />
                  )}
                  <span>{lang === 'bn' ? 'ভেরিফাই' : 'Verify Crypto Payment'}</span>
                </button>
              </form>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2: PROMO CODE ACTIVATION SYSTEM                              */}
        {/* ================================================================ */}
        {activeTab === 'promo' && (
          <div
            className={`rounded-3xl border p-6 sm:p-8 space-y-5 shadow-sm ${
              isDark ? 'bg-[#0F1626] border-slate-800' : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-amber-500 font-bold text-xs">
                  <Sparkles className="w-4 h-4" />
                  <span>Instant Pro Activation</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-display">
                  {lang === 'bn'
                    ? 'প্রোমো কোড বসিয়ে সাথে সাথে প্রো অ্যাক্টিভ করুন'
                    : 'Activate Pro Instantly With Promo Code'}
                </h2>
                <p className={`text-xs sm:text-sm max-w-xl ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {lang === 'bn'
                    ? 'অ্যাডমিন মেসেজ বা ভয়েস সাপোর্ট থেকে পাওয়া প্রোমো কোডটি কপি করে নিচের ঘরে বসান এবং "অ্যাক্টিভেট করুন" বাটনে চাপ দিন।'
                    : 'Copy the Promo Code sent by the Admin in Support Chat, paste it below, and click Activate Pro.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('support')}
                className="px-4 py-2 rounded-xl bg-amber-500/15 text-amber-500 border border-amber-500/30 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Headphones className="w-4 h-4" />
                <span>{lang === 'bn' ? 'অ্যাডমিনের কাছ থেকে কোড নিন' : 'Ask Admin for Code'}</span>
              </button>
            </div>

            {!publicUser && (
              <div className="p-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-medium">
                  {lang === 'bn'
                    ? 'প্রোমো কোড আপনার একাউন্টে সেভ করার জন্য আগে সাইন-ইন বা রেজিস্টার করে নিন।'
                    : 'Sign in or create an account so your Pro VIP pass saves to your profile.'}
                </div>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  {lang === 'bn' ? 'লগইন / অ্যাকাউন্ট খুলুন' : 'Login / Sign Up'}
                </button>
              </div>
            )}

            <form onSubmit={handleRedeemPromo} className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder="যেমন: BRTR-PRO-9A4F"
                  className={`flex-1 px-4 py-3.5 rounded-xl border font-mono text-base font-bold tracking-wider uppercase ${
                    isDark
                      ? 'bg-[#080C16] border-slate-700 text-white placeholder:text-slate-500'
                      : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const clip = await navigator.clipboard.readText();
                      if (clip) setPromoInput(clip.trim().toUpperCase());
                    } catch {}
                  }}
                  className={`px-4 py-3 rounded-xl border text-xs font-bold cursor-pointer ${
                    isDark
                      ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                      : 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Paste
                </button>
                <button
                  type="submit"
                  disabled={redeemingPromo}
                  className="px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 cursor-pointer disabled:opacity-60"
                >
                  {redeemingPromo ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Crown className="w-4 h-4" />
                  )}
                  <span>{lang === 'bn' ? 'প্রো অ্যাক্টিভেট করুন' : 'Activate Pro'}</span>
                </button>
              </div>
            </form>

            {promoFeedback && (
              <div
                className={`p-4 rounded-xl border text-xs sm:text-sm font-bold flex items-start gap-2.5 ${
                  promoFeedback.type === 'success'
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                    : 'bg-rose-500/15 border-rose-500/40 text-rose-500'
                }`}
              >
                {promoFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                ) : (
                  <AlertCircle className="w-5 h-5 shrink-0" />
                )}
                <span>{promoFeedback.text}</span>
              </div>
            )}

            {/* User's Issued Promo Codes Copy Vault + Status Categories */}
            <div
              className={`pt-5 border-t space-y-4 ${
                isDark ? 'border-slate-800' : 'border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm sm:text-base font-bold flex items-center gap-2">
                    <Ticket className="w-4 h-4 text-amber-500" />
                    <span>
                      {lang === 'bn'
                        ? 'আপনার পাওয়া প্রোমো কোড সমূহ (কপি ও ব্যবহার করুন)'
                        : 'Your Issued Promo Codes (Copy & Use It)'}
                    </span>
                  </h3>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {lang === 'bn'
                      ? 'ডান পাশের Copy বাটনে ক্লিক করে কোডটি কপি করুন অথবা সরাসরি Use It চাপুন।'
                      : 'Click the Copy button on the side to copy your promo code, or click Use It to fill it.'}
                  </p>
                </div>

                {/* Status Filter Category Tabs */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(
                    [
                      { id: 'all', labelBn: 'সবগুলো', labelEn: 'All', count: myPromoCodes.length },
                      {
                        id: 'active',
                        labelBn: 'ব্যবহারযোগ্য (Use It)',
                        labelEn: 'Use It',
                        count: myPromoCodes.filter((c) => c.status === 'active').length,
                      },
                      {
                        id: 'used',
                        labelBn: 'ব্যবহৃত (Used)',
                        labelEn: 'Used',
                        count: myPromoCodes.filter((c) => c.status === 'used').length,
                      },
                      {
                        id: 'expired',
                        labelBn: 'মেয়াদোত্তীর্ণ (Expired)',
                        labelEn: 'Expired',
                        count: myPromoCodes.filter((c) => c.status === 'expired').length,
                      },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setPromoFilter(cat.id)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        promoFilter === cat.id
                          ? 'bg-emerald-500 text-slate-950'
                          : isDark
                          ? 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700'
                          : 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      {lang === 'bn' ? cat.labelBn : cat.labelEn} ({cat.count})
                    </button>
                  ))}
                </div>
              </div>

              {myPromoCodes.filter((c) => promoFilter === 'all' || c.status === promoFilter).length === 0 ? (
                <div
                  className={`p-6 rounded-2xl border border-dashed text-center text-xs ${
                    isDark ? 'border-slate-800 text-slate-400' : 'border-slate-300 text-slate-500'
                  }`}
                >
                  {lang === 'bn'
                    ? 'এই ক্যাটাগরিতে এখনো কোনো প্রোমো কোড নেই। পেমেন্ট ভেরিফাই বা সাপোর্টে মেসেজ করলে অ্যাডমিন কোড পাঠাবেন।'
                    : 'No promo codes in this category yet. Submit a payment or ask Admin in Support Chat.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {myPromoCodes
                    .filter((c) => promoFilter === 'all' || c.status === promoFilter)
                    .map((pc) => {
                      const isActiveCode = pc.status === 'active';
                      const isUsedCode = pc.status === 'used';
                      return (
                        <div
                          key={pc.code}
                          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                            isActiveCode
                              ? isDark
                                ? 'bg-emerald-500/10 border-emerald-500/40'
                                : 'bg-emerald-50/70 border-emerald-300'
                              : isUsedCode
                              ? isDark
                                ? 'bg-slate-900/70 border-cyan-500/30 opacity-85'
                                : 'bg-cyan-50/50 border-cyan-200 opacity-90'
                              : isDark
                              ? 'bg-slate-900/50 border-rose-500/30 opacity-70'
                              : 'bg-rose-50/50 border-rose-200 opacity-75'
                          }`}
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`font-mono text-sm sm:text-base font-extrabold tracking-wide select-all ${
                                  isActiveCode
                                    ? isDark
                                      ? 'text-emerald-300'
                                      : 'text-emerald-700'
                                    : isUsedCode
                                    ? isDark
                                      ? 'text-cyan-300 line-through'
                                      : 'text-cyan-700 line-through'
                                    : 'text-rose-400 line-through'
                                }`}
                              >
                                {pc.code}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                  isActiveCode
                                    ? 'bg-emerald-500 text-slate-950'
                                    : isUsedCode
                                    ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
                                    : 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                                }`}
                              >
                                {isActiveCode ? 'Use It' : isUsedCode ? 'Used' : 'Expired'}
                              </span>
                            </div>
                            <div className={`text-[11px] font-mono ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                              {pc.tierId.toUpperCase()} ({pc.planId}) · Uses {pc.usedCount}/{pc.maxUses}
                            </div>
                          </div>

                          {/* Side Copy & Use It Controls */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleCopy(pc.code, 'Promo Code')}
                              className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                                copiedPromoCode === pc.code
                                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                                  : isDark
                                  ? 'bg-slate-800 border-slate-700 text-slate-100 hover:border-emerald-400'
                                  : 'bg-white border-slate-300 text-slate-800 hover:border-emerald-500'
                              }`}
                              title="Copy Promo Code"
                            >
                              {copiedPromoCode === pc.code ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>{copiedPromoCode === pc.code ? 'Copied' : 'Copy'}</span>
                            </button>

                            {isActiveCode && (
                              <button
                                type="button"
                                onClick={() => setPromoInput(pc.code)}
                                className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer whitespace-nowrap"
                              >
                                Use It
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 3: USER <-> ADMIN MESSAGING (TEXT, VOICE NOTE, IMAGE, PROMO) */}
        {/* ================================================================ */}
        {activeTab === 'support' && (
          <div
            className={`rounded-3xl border overflow-hidden shadow-sm ${
              isDark ? 'bg-[#0F1626] border-slate-800' : 'bg-white border-slate-200'
            }`}
          >
            <div
              className={`p-4 sm:p-5 border-b flex items-center justify-between gap-3 ${
                isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div>
                <h2 className="text-base sm:text-lg font-bold">
                  {lang === 'bn'
                    ? 'অ্যাডমিন লাইভ চ্যাট — মেসেজ, ভয়েস ও ছবি পাঠান'
                    : 'Direct Admin Support — Text, Voice Note & Image'}
                </h2>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {lang === 'bn'
                    ? 'এখানে মেসেজ বা ভয়েস দিয়ে অ্যাডমিনের কাছ থেকে সরাসরি প্রোমো কোড ও সাপোর্ট নিন।'
                    : 'Message or send a voice note/screenshot to Admin and receive your Promo Code directly here.'}
                </p>
              </div>
              <button
                type="button"
                onClick={fetchMessages}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  isDark
                    ? 'border-slate-700 bg-slate-800 text-slate-200'
                    : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingMessages ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {/* Message Thread */}
            <div className="p-4 sm:p-6 space-y-4 max-h-[440px] overflow-y-auto">
              {messages.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400 space-y-2">
                  <Headphones className="w-10 h-10 mx-auto text-slate-500 opacity-60" />
                  <p>
                    {lang === 'bn'
                      ? 'এখনো কোনো মেসেজ নেই। নিচে লিখে, ছবি দিয়ে অথবা ভয়েস রেকর্ড করে অ্যাডমিনকে মেসেজ পাঠান।'
                      : 'No messages yet. Write a message, upload a screenshot, or record a voice note below.'}
                  </p>
                </div>
              ) : (
                messages.map((m) => {
                  const isAdmin = m.senderRole === 'admin';
                  return (
                    <div
                      key={m.id}
                      className={`flex ${isAdmin ? 'justify-start' : 'justify-end'}`}
                    >
                      <div
                        className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-3.5 space-y-2 text-xs sm:text-sm ${
                          isAdmin
                            ? isDark
                              ? 'bg-slate-800 text-slate-100 border border-slate-700'
                              : 'bg-slate-100 text-slate-900 border border-slate-200'
                            : 'bg-[#004EB3] text-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 text-[10px] opacity-75 font-semibold">
                          <span>{isAdmin ? 'Admin Support' : m.userName}</span>
                          <span>{new Date(m.createdAt).toLocaleTimeString()}</span>
                        </div>

                        {m.text && <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>}

                        {m.imageDataUrl && (
                          <img
                            src={m.imageDataUrl}
                            alt="Attachment"
                            className="rounded-xl max-h-56 w-auto object-contain border border-white/10"
                          />
                        )}

                        {m.voiceDataUrl && (
                          <div className="pt-1">
                            <audio controls src={m.voiceDataUrl} className="w-56 sm:w-64 h-9" />
                          </div>
                        )}

                        {m.promoCode && (
                          <div
                            className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                              isDark
                                ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                                : 'bg-amber-50 border-amber-300 text-amber-900'
                            }`}
                          >
                            <div>
                              <div className="text-[10px] font-bold uppercase">
                                {lang === 'bn' ? 'প্রোমো কোড গিফট' : 'Promo Code'}
                              </div>
                              <div className="font-mono text-sm font-extrabold select-all">{m.promoCode}</div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleCopy(m.promoCode!, 'Promo Code')}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Copy className="w-3 h-3" />
                                <span>Copy</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => applyPromoFromMessage(m.promoCode!)}
                                className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer"
                              >
                                {lang === 'bn' ? 'ব্যবহার করুন' : 'Use It'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSendMessage}
              className={`p-4 border-t space-y-3 ${
                isDark ? 'border-slate-800 bg-slate-900/40' : 'border-slate-200 bg-slate-50'
              }`}
            >
              {(msgImageDataUrl || recordedVoiceUrl) && (
                <div className="flex flex-wrap items-center gap-3">
                  {msgImageDataUrl && (
                    <div className="relative">
                      <img
                        src={msgImageDataUrl}
                        alt="Preview"
                        className="h-16 rounded-lg border border-slate-600"
                      />
                      <button
                        type="button"
                        onClick={() => setMsgImageDataUrl(null)}
                        className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center text-xs cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  )}
                  {recordedVoiceUrl && (
                    <div className="flex items-center gap-2 bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 rounded-xl">
                      <audio controls src={recordedVoiceUrl} className="h-8 w-44" />
                      <button
                        type="button"
                        onClick={() => setRecordedVoiceUrl(null)}
                        className="text-xs text-rose-500 font-bold cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              )}

              {msgError && (
                <div className="text-xs text-rose-500 font-semibold">{msgError}</div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={msgText}
                  onChange={(e) => setMsgText(e.target.value)}
                  placeholder={
                    lang === 'bn'
                      ? 'মেসেজ লিখুন (যেমন: প্রো অ্যাক্টিভ করার কোড দিন)...'
                      : 'Write a message to Admin...'
                  }
                  className={`flex-1 min-w-[180px] px-4 py-2.5 rounded-xl border text-xs sm:text-sm ${
                    isDark
                      ? 'bg-[#080C16] border-slate-700 text-white'
                      : 'bg-white border-slate-300 text-slate-900'
                  }`}
                />

                {/* Upload Photo */}
                <label
                  className={`p-2.5 rounded-xl border cursor-pointer ${
                    isDark
                      ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                  title={lang === 'bn' ? 'ছবি যুক্ত করুন' : 'Attach Image'}
                >
                  <ImageIcon className="w-4 h-4" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleImageUpload(
                        e.target.files?.[0],
                        (url) => setMsgImageDataUrl(url),
                        (err) => setMsgError(err)
                      )
                    }
                  />
                </label>

                {/* Record Voice Note */}
                {isRecordingVoice ? (
                  <button
                    type="button"
                    onClick={stopVoiceRecording}
                    className="px-3 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <MicOff className="w-4 h-4" />
                    <span>Stop ({recordingSeconds}s)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startVoiceRecording}
                    className={`p-2.5 rounded-xl border cursor-pointer ${
                      isDark
                        ? 'border-slate-700 bg-slate-800 text-emerald-400 hover:bg-slate-700'
                        : 'border-slate-300 bg-white text-emerald-600 hover:bg-slate-100'
                    }`}
                    title={lang === 'bn' ? 'ভয়েস রেকর্ড করুন' : 'Record Voice Note'}
                  >
                    <Mic className="w-4 h-4" />
                  </button>
                )}

                <button
                  type="submit"
                  disabled={sendingMsg}
                  className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {sendingMsg ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>{lang === 'bn' ? 'পাঠান' : 'Send'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 4: LIVE PAYMENT REQUEST TRACKING                             */}
        {/* ================================================================ */}
        {activeTab === 'status' && (
          <div
            className={`rounded-3xl border p-5 sm:p-6 space-y-4 ${
              isDark ? 'bg-[#0F1626] border-slate-800' : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold">
                {lang === 'bn'
                  ? 'আপনার পেমেন্ট ও ভেরিফিকেশন হিস্ট্রি'
                  : 'Your Payment Requests & Approval Status'}
              </h2>
              <button
                type="button"
                onClick={fetchMyRequests}
                disabled={loadingRequests}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  isDark
                    ? 'border-slate-700 bg-slate-800 text-slate-200'
                    : 'border-slate-300 bg-slate-50 text-slate-700'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingRequests ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {requestsList.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400 space-y-2">
                <Clock className="w-9 h-9 mx-auto opacity-50" />
                <p>
                  {lang === 'bn'
                    ? 'আপনি এখনো কোনো পেমেন্ট রিকোয়েস্ট পাঠাননি।'
                    : 'You have not submitted any payment requests yet.'}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('checkout')}
                  className="px-4 py-2 rounded-xl bg-[#004EB3] text-white font-bold text-xs cursor-pointer"
                >
                  {lang === 'bn' ? 'পেমেন্ট পেজে যান' : 'Go to Payment Checkout'}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {requestsList.map((r) => {
                  const isVerified = r.status === 'verified';
                  const isRejected = r.status === 'rejected';
                  return (
                    <div
                      key={r.id}
                      className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isVerified
                          ? 'border-emerald-500/40 bg-emerald-500/5'
                          : isRejected
                          ? 'border-rose-500/40 bg-rose-500/5'
                          : isDark
                          ? 'border-amber-500/30 bg-slate-900/60'
                          : 'border-amber-300 bg-amber-50/50'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap text-xs sm:text-sm font-bold">
                          <span className="font-mono text-amber-500">#{r.id}</span>
                          <span>· {r.tierName}</span>
                          <span className="text-xs font-normal opacity-75">
                            ({r.method})
                          </span>
                        </div>
                        <div className="text-xs opacity-80 font-mono">
                          TrxID: <strong>{r.trxId}</strong> · Amount:{' '}
                          <strong>{r.amount || r.amountExpected}</strong>
                        </div>
                      </div>

                      <div className="flex flex-col items-start sm:items-end gap-2 font-bold text-xs shrink-0">
                        {isVerified ? (
                          <span className="text-emerald-500 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                              {r.promoRedeemedAt
                                ? lang === 'bn'
                                  ? 'প্রোমো কোড ব্যবহৃত ও প্রো সক্রিয়'
                                  : 'Promo Redeemed & Active'
                                : lang === 'bn'
                                ? 'অনুমোদিত — প্রোমো কোড পাঠানো হয়েছে'
                                : 'Approved — Promo Code Issued'}
                            </span>
                          </span>
                        ) : isRejected ? (
                          <span className="text-rose-500 inline-flex items-center gap-1">
                            <XCircle className="w-4 h-4" />
                            <span>{lang === 'bn' ? 'বাতিল হয়েছে' : 'Rejected'}</span>
                          </span>
                        ) : (
                          <span className="text-amber-500 inline-flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            <span>{lang === 'bn' ? 'অ্যাডমিন রিভিউতে' : 'Pending Admin Review'}</span>
                          </span>
                        )}

                        {isVerified && r.issuedPromoCode && (
                          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40">
                            <span className="font-mono text-xs font-extrabold text-amber-400 select-all">
                              {r.issuedPromoCode}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(r.issuedPromoCode!, 'Promo Code')}
                              className="px-2 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-slate-800"
                            >
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </button>
                            {!r.promoRedeemedAt && (
                              <button
                                type="button"
                                onClick={() => applyPromoFromMessage(r.issuedPromoCode!)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[11px] font-extrabold cursor-pointer hover:bg-emerald-400"
                              >
                                Use It
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Back to Store Footer Link */}
        <div className="flex items-center justify-center pt-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className={`inline-flex items-center gap-2 text-xs font-bold hover:underline cursor-pointer ${
              isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{lang === 'bn' ? 'স্টোরে ফিরে যান' : 'Return to Brother Store RK'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
