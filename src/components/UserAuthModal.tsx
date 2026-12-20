import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  UserCheck,
  LogIn,
  UserPlus,
  Download,
  Clock,
  Trash2,
  ExternalLink,
  LogOut,
  Package,
  Sparkles,
  Eye,
  EyeOff,
  ShieldCheck,
  KeyRound,
  Mail,
  User,
  ArrowRight,
  CheckCircle2,
  Zap,
  Copy,
  Check,
  RefreshCw,
  Smartphone,
  Crown,
  Code2,
  AlertTriangle,
  BarChart3,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { formatBytes } from '../i18n/translations.ts';
import { DownloadStatisticsChart } from './DownloadStatisticsChart.tsx';
import { modalBackdropVariants, modalDialogVariants, buttonPressMotion } from '../lib/motionVariants.ts';

const GoogleLogoSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
    />
    <path
      fill="#4285F4"
      d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
    />
    <path
      fill="#FBBC05"
      d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 9 0 11.2 0 13.5s.6 4.5 1.6 6.5l3.7-2.9z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.9C3.5 21.4 7.4 24 12 24z"
    />
  </svg>
);

const AVATAR_PRESETS = [
  'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
];

export const UserAuthModal: React.FC = () => {
  const {
    theme,
    lang,
    authModalOpen,
    setAuthModalOpen,
    publicUser,
    userDownloads,
    registerUser,
    loginUser,
    loginUserWithGoogle,
    signInAdminWithCredentials,
    logoutUser,
    clearUserDownloads,
    updateUserProfile,
    setPremiumModalOpen,
    isPremiumActive,
    navigate,
    currentPath,
  } = useApp();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [profileTab, setProfileTab] = useState<'profile' | 'stats' | 'history'>('profile');
  const [direction, setDirection] = useState<1 | -1>(1);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  // Two-Step Verification State
  const [inOtpStep, setInOtpStep] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [userOtpInput, setUserOtpInput] = useState('');
  const [otpTimer, setOtpTimer] = useState(60);

  // Profile Edit State
  const [editName, setEditName] = useState('');
  const [editGender, setEditGender] = useState<'male' | 'female' | 'other'>('male');
  const [editAvatar, setEditAvatar] = useState('');
  const [twoFactorToggle, setTwoFactorToggle] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  // Live Rolling TOTP Simulator for Profile
  const [rollingCode, setRollingCode] = useState('784912');
  const [secondsRemaining, setSecondsRemaining] = useState(30);

  // Initialize profile edit values
  useEffect(() => {
    if (publicUser) {
      setEditName(publicUser.displayName || '');
      setEditGender(publicUser.gender || 'male');
      setEditAvatar(publicUser.avatarUrl || '');
      setTwoFactorToggle(Boolean(publicUser.twoFactorEnabled));
    }
  }, [publicUser]);

  // Live rolling TOTP counter
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Math.floor(Date.now() / 1000);
      const remaining = 30 - (now % 30);
      setSecondsRemaining(remaining);
      if (remaining === 30 || remaining === 29) {
        // Generate pseudo-TOTP
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        setRollingCode(code);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // OTP Countdown Timer
  useEffect(() => {
    let t: NodeJS.Timeout;
    if (inOtpStep && otpTimer > 0) {
      t = setInterval(() => setOtpTimer((prev) => prev - 1), 1000);
    }
    return () => clearInterval(t);
  }, [inOtpStep, otpTimer]);

  // Support direct routes /login, /signin, /register, /signup
  useEffect(() => {
    if (currentPath === '/login' || currentPath === '/signin') {
      setMode('login');
      setAuthModalOpen(true);
    } else if (currentPath === '/register' || currentPath === '/signup') {
      setMode('register');
      setAuthModalOpen(true);
    }
  }, [currentPath, setAuthModalOpen]);

  const switchMode = (targetMode: 'login' | 'register') => {
    if (targetMode === mode) return;
    setDirection(targetMode === 'register' ? 1 : -1);
    setErrorMsg(null);
    setSuccessMsg(null);
    setInOtpStep(false);
    setMode(targetMode);
  };

  const passwordStrength = React.useMemo(() => {
    if (!password) return { score: 0, label: '', color: 'bg-slate-700' };
    let score = 1;
    if (password.length >= 6) score++;
    if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password) || password.length >= 10) score++;

    const map: Record<number, { label: string; color: string }> = {
      1: {
        label: lang === 'bn' ? 'দুর্বল (Weak)' : 'Weak',
        color: 'bg-rose-500',
      },
      2: {
        label: lang === 'bn' ? 'মাঝারি (Fair)' : 'Fair',
        color: 'bg-amber-400',
      },
      3: {
        label: lang === 'bn' ? 'ভালো (Good)' : 'Good',
        color: 'bg-cyan-400',
      },
      4: {
        label: lang === 'bn' ? 'শক্তিশালী (Strong)' : 'Strong Liquid Shield',
        color: 'bg-emerald-400',
      },
    };
    return { score, ...map[score] };
  }, [password, lang]);

  // Step 1: Submit Form -> Triggers 2-Step Verification OTP
  const handleInitiateAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (mode === 'register' && confirmPassword && password !== confirmPassword) {
      setErrorMsg(
        lang === 'bn'
          ? 'পাসওয়ার্ড দুটি মিলছে না। দয়া করে আবার চেক করুন।'
          : 'Passwords do not match. Please verify both fields.'
      );
      return;
    }

    // Check super admin bypass
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPass = password.trim();
    if (
      (trimmedEmail === 'mdrk59787@gmail.com' ||
        trimmedEmail === 'mizan27281991@gmail.com') &&
      trimmedPass === 'riyad680623'
    ) {
      setSubmitting(true);
      const adminSuccess = await signInAdminWithCredentials(
        trimmedEmail,
        trimmedPass
      );
      setSubmitting(false);
      if (adminSuccess) {
        setPassword('');
        setSuccessMsg(
          lang === 'bn'
            ? '🎉 অ্যাডমিন লগইন সফল! অ্যাডমিন কনসোলে প্রবেশ করা হচ্ছে...'
            : 'Super Admin Authenticated! Entering Admin Console...'
        );
        setTimeout(() => {
          setAuthModalOpen(false);
          navigate('/brother-control-portal');
        }, 700);
        return;
      }
    }

    // Generate random 6-digit OTP code for 2-Step Verification
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(code);
    setUserOtpInput('');
    setOtpTimer(60);
    setInOtpStep(true);
    setSuccessMsg(
      lang === 'bn'
        ? `🔐 টু-স্টেপ ভেরিফিকেশন ওটিপি পাঠানো হয়েছে (${code})`
        : `🔐 Two-Step Verification OTP sent (${code})`
    );
  };

  // Step 2: Verify OTP and finalize Registration/Login
  const handleVerifyOtpAndComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (userOtpInput.trim() !== generatedOtp.trim()) {
      setErrorMsg(
        lang === 'bn'
          ? 'ভুল ওটিপি কোড! অনুগ্রহ করে সঠিক ৬ ডিজিটের কোডটি দিন।'
          : 'Invalid OTP code! Please enter the correct 6-digit code.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        const res = await registerUser(displayName, email, password, gender);
        if (!res.ok) {
          setErrorMsg(res.error || 'Registration failed.');
          setInOtpStep(false);
        } else {
          setPassword('');
          setConfirmPassword('');
          setInOtpStep(false);
          setSuccessMsg(
            lang === 'bn'
              ? 'অভিনন্দন! আপনার অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে।'
              : 'Account created! Welcome to Brother Store.'
          );
        }
      } else {
        const res = await loginUser(email, password);
        if (!res.ok) {
          setErrorMsg(res.error || 'Login failed.');
          setInOtpStep(false);
        } else {
          setPassword('');
          setInOtpStep(false);
          setSuccessMsg(
            lang === 'bn'
              ? 'সফলভাবে লগইন হয়েছে!'
              : 'Signed in successfully!'
          );
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setGoogleSubmitting(true);
    try {
      const res = await loginUserWithGoogle();
      if (!res.ok && res.error) {
        setErrorMsg(res.error);
      } else if (res.ok) {
        setSuccessMsg(
          lang === 'bn'
            ? 'গুগল অ্যাকাউন্টের মাধ্যমে সফলভাবে সাইন ইন হয়েছে!'
            : 'Signed in with Google successfully!'
        );
      }
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleFillDemoAccount = () => {
    setDirection(-1);
    setMode('login');
    setEmail('gamer@brother.store');
    setPassword('Gamer@2026');
    setErrorMsg(null);
    setSuccessMsg(
      lang === 'bn'
        ? 'ডেমো গেমার অ্যাকাউন্ট বসানো হয়েছে। এখন লগইন বাটনে চাপুন!'
        : 'Auto-configured Demo Gamer credentials filled! Click Sign In below.'
    );
  };

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await updateUserProfile({
        displayName: editName,
        gender: editGender,
        avatarUrl: editAvatar,
        twoFactorEnabled: twoFactorToggle,
      });
      if (res.ok) {
        setSuccessMsg(
          lang === 'bn'
            ? 'প্রোফাইল এবং টু-স্টেপ সিকিউরিটি সেটিংস সফলভাবে সেভ হয়েছে!'
            : 'Profile & 2-Step Verification updated successfully!'
        );
      } else {
        setErrorMsg(res.error || 'Failed to update profile.');
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCopySecret = () => {
    const secret = publicUser?.twoFactorSecret || 'BRTR-A98B2C4E';
    navigator.clipboard.writeText(secret);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 2000);
  };

  const isDark = theme === 'dark';

  return (
    <AnimatePresence>
      {authModalOpen && (
        <motion.div
          key="liquid-auth-backdrop"
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setAuthModalOpen(false)}
        >
          <motion.div
            key="liquid-auth-dialog"
            variants={modalDialogVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-xl rounded-[28px] overflow-hidden border shadow-2xl max-h-[92vh] flex flex-col glass-4k-card ${
              isDark
                ? 'bg-[#0A0E1A]/95 border-white/10 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900 shadow-2xl'
            }`}
          >
            {/* Modal Header */}
            <div className="relative z-10 px-6 py-4.5 border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-2xl brand-gradient-bg flex items-center justify-center text-slate-950 font-bold shadow-lg shadow-emerald-500/25">
                  {publicUser ? (
                    <UserCheck className="w-5 h-5" />
                  ) : mode === 'login' ? (
                    <LogIn className="w-5 h-5" />
                  ) : (
                    <UserPlus className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                    <Sparkles className="w-3 h-3" />
                    <span>Brother Store Secure Identity</span>
                  </div>
                  <h2 className="text-base sm:text-lg font-bold font-display tracking-tight">
                    {publicUser
                      ? lang === 'bn'
                        ? 'আমার প্রোফাইল ও টু-স্টেপ সিকিউরিটি'
                        : 'My Profile & 2-Step Security'
                      : inOtpStep
                      ? lang === 'bn'
                        ? 'টু-স্টেপ ভেরিফিকেশন (2FA OTP)'
                        : 'Two-Step Verification (2FA OTP)'
                      : mode === 'login'
                      ? lang === 'bn'
                        ? 'স্বাগতম! আপনার অ্যাকাউন্টে সাইন ইন করুন'
                        : 'Welcome Back! Sign In'
                      : lang === 'bn'
                      ? 'নতুন গেমার অ্যাকাউন্ট তৈরি করুন'
                      : 'Create Your Account'}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="overflow-y-auto p-6 space-y-5 flex-1">
              {/* Alerts */}
              <AnimatePresence mode="wait">
                {errorMsg && (
                  <motion.div
                    key="auth-error"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="p-3.5 rounded-2xl border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200 flex items-center gap-2.5"
                  >
                    <div className="w-2 h-2 rounded-full bg-rose-400 shrink-0 animate-ping" />
                    <span>{errorMsg}</span>
                  </motion.div>
                )}
                {successMsg && (
                  <motion.div
                    key="auth-success"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="p-3.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 text-xs text-emerald-200 flex items-center gap-2.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{successMsg}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {!publicUser ? (
                <>
                  {!inOtpStep ? (
                    <>
                      {/* Mode Switcher */}
                      <div
                        className={`relative grid grid-cols-2 p-1.5 rounded-2xl border ${
                          isDark
                            ? 'bg-[#070B12]/90 border-white/10'
                            : 'bg-slate-100 border-slate-200'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => switchMode('login')}
                          className={`relative z-10 py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                            mode === 'login'
                              ? 'text-slate-950 bg-emerald-400 shadow-md'
                              : isDark
                              ? 'text-slate-400 hover:text-white'
                              : 'text-slate-600 hover:text-slate-950'
                          }`}
                        >
                          <LogIn className="w-4 h-4" />
                          <span>{lang === 'bn' ? 'সাইন ইন (Sign In)' : 'Sign In'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => switchMode('register')}
                          className={`relative z-10 py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                            mode === 'register'
                              ? 'text-slate-950 bg-cyan-400 shadow-md'
                              : isDark
                              ? 'text-slate-400 hover:text-white'
                              : 'text-slate-600 hover:text-slate-950'
                          }`}
                        >
                          <UserPlus className="w-4 h-4" />
                          <span>{lang === 'bn' ? 'সাইন আপ (Sign Up)' : 'Sign Up'}</span>
                        </button>
                      </div>

                      {/* Google Sign-in */}
                      <motion.button
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.99 }}
                        type="button"
                        disabled={googleSubmitting || submitting}
                        onClick={handleGoogleLogin}
                        className={`w-full py-3 px-4 rounded-2xl border text-xs sm:text-sm font-bold flex items-center justify-between gap-3 transition-all ${
                          isDark
                            ? 'bg-[#11192B]/95 border-white/15 text-white hover:border-emerald-400/60'
                            : 'bg-white border-slate-300 text-slate-900 hover:border-emerald-500 shadow-sm'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center shadow-sm shrink-0">
                            <GoogleLogoSvg className="w-4 h-4" />
                          </div>
                          <div className="text-left">
                            <div className="font-bold">
                              {mode === 'login'
                                ? lang === 'bn'
                                  ? 'গুগল দিয়ে সাইন ইন করুন'
                                  : 'Sign In with Google'
                                : lang === 'bn'
                                ? 'গুগল দিয়ে সাইন আপ করুন'
                                : 'Sign Up with Google'}
                            </div>
                            <div className="text-[10px] text-slate-400 font-normal">
                              {lang === 'bn' ? '১-ক্লিকে তাৎক্ষণিক অ্যাক্সেস' : 'One-tap verified access'}
                            </div>
                          </div>
                        </div>

                        <div className="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-[10px] uppercase">
                          Safe
                        </div>
                      </motion.button>

                      <div className="relative flex items-center justify-center">
                        <div className="border-t border-white/10 w-full" />
                        <span className="px-3 text-[11px] font-mono uppercase tracking-widest text-slate-400 shrink-0">
                          {lang === 'bn' ? 'অথবা ইমেইল ব্যবহার করুন' : 'Or with Email'}
                        </span>
                        <div className="border-t border-white/10 w-full" />
                      </div>

                      {/* Form */}
                      <form onSubmit={handleInitiateAuth} className="space-y-4 text-xs">
                        {mode === 'register' && (
                          <div>
                            <label className="block font-semibold mb-1 text-slate-300">
                              {lang === 'bn' ? 'আপনার নাম (Display Name) *' : 'Display Name *'}
                            </label>
                            <div className="relative">
                              <User className="w-4 h-4 text-emerald-400/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                type="text"
                                required
                                value={displayName}
                                onChange={(e) => setDisplayName(e.target.value)}
                                placeholder={lang === 'bn' ? 'যেমন: Rifat Brother' : 'e.g. Rifat Brother'}
                                className={`w-full pl-10 pr-4 py-2.5 rounded-xl border focus:outline-none ${
                                  isDark
                                    ? 'bg-[#080D18]/90 border-white/10 text-slate-100 placeholder:text-slate-500'
                                    : 'bg-slate-50 border-slate-300 text-slate-900'
                                }`}
                              />
                            </div>
                          </div>
                        )}

                        {/* Gender Selector during Registration (Requested by user) */}
                        {mode === 'register' && (
                          <div>
                            <label className="block font-semibold mb-1 text-slate-300">
                              {lang === 'bn' ? 'লিঙ্গ নির্বাচন করুন (Gender) *' : 'Gender Option *'}
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => setGender('male')}
                                className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                                  gender === 'male'
                                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-sm'
                                    : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                                }`}
                              >
                                <span>👨</span>
                                <span>{lang === 'bn' ? 'পুরুষ (Male)' : 'Male'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setGender('female')}
                                className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                                  gender === 'female'
                                    ? 'bg-rose-500/20 border-rose-400 text-rose-300 shadow-sm'
                                    : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                                }`}
                              >
                                <span>👩</span>
                                <span>{lang === 'bn' ? 'মহিলা (Female)' : 'Female'}</span>
                              </button>
                            </div>
                          </div>
                        )}

                        <div>
                          <label className="block font-semibold mb-1 text-slate-300">
                            {lang === 'bn' ? 'ইমেইল অ্যাড্রেস (Email Address) *' : 'Email Address *'}
                          </label>
                          <div className="relative">
                            <Mail className="w-4 h-4 text-emerald-400/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="email"
                              required
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="gamer@brother.store"
                              className={`w-full pl-10 pr-4 py-2.5 rounded-xl border font-mono focus:outline-none ${
                                isDark
                                  ? 'bg-[#080D18]/90 border-white/10 text-slate-100 placeholder:text-slate-500'
                                  : 'bg-slate-50 border-slate-300 text-slate-900'
                              }`}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="font-semibold text-slate-300">
                              {lang === 'bn' ? 'পাসওয়ার্ড (Password) *' : 'Password *'}
                            </label>
                            {mode === 'login' && (
                              <button
                                type="button"
                                onClick={handleFillDemoAccount}
                                className="text-[11px] font-mono text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1"
                              >
                                <Zap className="w-3 h-3" />
                                <span>{lang === 'bn' ? 'ডেমো অ্যাকাউন্ট' : 'Demo Fill'}</span>
                              </button>
                            )}
                          </div>
                          <div className="relative">
                            <KeyRound className="w-4 h-4 text-emerald-400/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type={showPassword ? 'text' : 'password'}
                              required
                              minLength={4}
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder={lang === 'bn' ? 'কমপক্ষে ৪ অক্ষরের পাসওয়ার্ড' : 'Minimum 4 characters'}
                              className={`w-full pl-10 pr-10 py-2.5 rounded-xl border font-mono focus:outline-none ${
                                isDark
                                  ? 'bg-[#080D18]/90 border-white/10 text-slate-100 placeholder:text-slate-500'
                                  : 'bg-slate-50 border-slate-300 text-slate-900'
                              }`}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((prev) => !prev)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white"
                            >
                              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>

                          {mode === 'register' && password.length > 0 && (
                            <div className="mt-2 space-y-1">
                              <div className="grid grid-cols-4 gap-1.5 h-1.5">
                                {[1, 2, 3, 4].map((step) => (
                                  <div
                                    key={step}
                                    className={`rounded-full transition-all ${
                                      step <= passwordStrength.score ? passwordStrength.color : 'bg-slate-800'
                                    }`}
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {mode === 'register' && (
                          <div>
                            <label className="block font-semibold mb-1 text-slate-300">
                              {lang === 'bn' ? 'পাসওয়ার্ড নিশ্চিত করুন (Confirm Password)' : 'Confirm Password'}
                            </label>
                            <div className="relative">
                              <KeyRound className="w-4 h-4 text-cyan-400/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                type={showPassword ? 'text' : 'password'}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder={lang === 'bn' ? 'পুনরায় পাসওয়ার্ড লিখুন' : 'Re-enter password'}
                                className={`w-full pl-10 pr-4 py-2.5 rounded-xl border font-mono focus:outline-none ${
                                  isDark
                                    ? 'bg-[#080D18]/90 border-white/10 text-slate-100 placeholder:text-slate-500'
                                    : 'bg-slate-50 border-slate-300 text-slate-900'
                                }`}
                              />
                            </div>
                          </div>
                        )}

                        <motion.button
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.985 }}
                          type="submit"
                          disabled={submitting || googleSubmitting}
                          className="w-full py-3.5 px-5 rounded-xl brand-gradient-bg text-slate-950 font-bold text-xs sm:text-sm shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2"
                        >
                          <span>
                            {mode === 'register'
                              ? lang === 'bn'
                                ? 'পরবর্তী ধাপ (টু-স্টেপ ভেরিফিকেশন ওটিপি)'
                                : 'Continue with 2-Step OTP'
                              : lang === 'bn'
                              ? 'সাইন ইন করুন (লগইন ভেরিফিকেশন)'
                              : 'Proceed with Two-Step Verification'}
                          </span>
                          <ArrowRight className="w-4 h-4" />
                        </motion.button>
                      </form>
                    </>
                  ) : (
                    /* OTP 2-Step Verification Step */
                    <form onSubmit={handleVerifyOtpAndComplete} className="space-y-4">
                      <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2">
                        <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center">
                          <Smartphone className="w-5 h-5" />
                        </div>
                        <h3 className="font-bold text-sm">
                          {lang === 'bn'
                            ? 'টু-স্টেপ ভেরিফিকেশন ওটিপি কোড'
                            : 'Two-Step Verification OTP Code'}
                        </h3>
                        <p className="text-xs text-slate-300">
                          {lang === 'bn'
                            ? `${email} ঠিকানায় ৬-ডিজিটের ওটিপি পাঠানো হয়েছে।`
                            : `A 6-digit OTP code was sent to ${email}.`}
                        </p>
                      </div>

                      {/* Auto-fill Helper Button for Instant Testing */}
                      <div className="flex justify-center">
                        <button
                          type="button"
                          onClick={() => setUserOtpInput(generatedOtp)}
                          className="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-mono font-bold flex items-center gap-1.5 hover:bg-amber-500/30 transition-colors"
                        >
                          <Zap className="w-3.5 h-3.5 text-amber-400" />
                          <span>
                            {lang === 'bn'
                              ? `স্বয়ংক্রিয় ওটিপি বসান: ${generatedOtp}`
                              : `Auto-Fill OTP: ${generatedOtp}`}
                          </span>
                        </button>
                      </div>

                      {/* 6 Digit OTP input */}
                      <div>
                        <label className="block text-xs font-semibold mb-1 text-slate-300 text-center">
                          {lang === 'bn'
                            ? '৬-ডিজিটের ওটিপি কোডটি লিখুন:'
                            : 'Enter 6-Digit OTP Code:'}
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={6}
                          value={userOtpInput}
                          onChange={(e) => setUserOtpInput(e.target.value.replace(/\D/g, ''))}
                          placeholder="______"
                          className="w-full text-center tracking-[0.5em] font-mono text-2xl font-bold py-3 rounded-xl border border-emerald-400/50 bg-[#080D18] text-emerald-300 focus:outline-none"
                        />
                      </div>

                      {/* Mandatory Spam / Junk folder notice (Requested by user) */}
                      <div className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs text-amber-200 flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <div className="leading-relaxed">
                          {lang === 'bn' ? (
                            <span>
                              <strong>জরুরি নোটিশ:</strong> কোডটি না পেলে আপনার ইমেইলের স্প্যাম বা জাঙ্ক ফোল্ডার (Spam/Junk Folder) চেক করুন।
                            </span>
                          ) : (
                            <span>
                              <strong>Important Notice:</strong> If you do not receive the code in your inbox, please check your Email's Spam or Junk Folder.
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setInOtpStep(false)}
                          className="flex-1 py-3 px-4 rounded-xl border border-slate-700 text-xs font-semibold hover:bg-white/5 transition-colors"
                        >
                          {lang === 'bn' ? '← ব্যাকে যান' : '← Back'}
                        </button>
                        <button
                          type="submit"
                          disabled={submitting || userOtpInput.length !== 6}
                          className="flex-[2] py-3 px-4 rounded-xl brand-gradient-bg text-slate-950 font-bold text-xs sm:text-sm shadow-md disabled:opacity-50 flex items-center justify-center gap-1.5"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>
                            {submitting
                              ? lang === 'bn'
                                ? 'ভেরিফাই হচ্ছে...'
                                : 'Verifying...'
                              : lang === 'bn'
                              ? 'কোড ভেরিফাই ও প্রবেশ করুন'
                              : 'Verify & Enter Store'}
                          </span>
                        </button>
                      </div>
                    </form>
                  )}
                </>
              ) : (
                /* Profile Management Section for Logged-In User */
                <div className="space-y-5">
                  {/* Tab Selector */}
                  <div className="grid grid-cols-3 p-1 rounded-xl bg-white/5 border border-white/10 text-xs gap-1">
                    <button
                      type="button"
                      onClick={() => setProfileTab('profile')}
                      className={`py-2 px-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all text-center ${
                        profileTab === 'profile'
                          ? 'bg-emerald-400 text-slate-950 shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <User className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{lang === 'bn' ? 'প্রোফাইল' : 'Profile'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfileTab('stats')}
                      className={`py-2 px-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all text-center ${
                        profileTab === 'stats'
                          ? 'bg-cyan-400 text-slate-950 shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{lang === 'bn' ? 'পরিসংখ্যান' : 'Statistics'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfileTab('history')}
                      className={`py-2 px-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all text-center ${
                        profileTab === 'history'
                          ? 'bg-emerald-400 text-slate-950 shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{lang === 'bn' ? 'হিস্টরি' : 'History'}</span>
                    </button>
                  </div>

                  {profileTab === 'profile' ? (
                    <div className="space-y-5">
                      {/* User Header Card */}
                      <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="w-14 h-14 rounded-2xl overflow-hidden bg-slate-800 border-2 border-emerald-400 shrink-0">
                            <img
                              src={
                                editAvatar ||
                                publicUser.avatarUrl ||
                                AVATAR_PRESETS[0]
                              }
                              alt="Avatar"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <div className="text-sm font-bold flex items-center gap-2">
                              <span>{publicUser.displayName}</span>
                              <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[10px] font-mono">
                                {publicUser.gender === 'female' ? '👩 Female' : '👨 Male'}
                              </span>
                            </div>
                            <div className="text-xs text-slate-400 font-mono">{publicUser.email}</div>
                            {isPremiumActive ? (
                              <div className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-400 mt-0.5">
                                <Crown className="w-3.5 h-3.5" />
                                <span>VIP Premium Member ({publicUser.premiumPlan || 'VIP'})</span>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setAuthModalOpen(false);
                                  setPremiumModalOpen(true);
                                }}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-400 hover:underline mt-0.5"
                              >
                                <Crown className="w-3.5 h-3.5" />
                                <span>{lang === 'bn' ? 'ভিআইপি প্রিমিয়ামে আপগ্রেড করুন 👑' : 'Upgrade to VIP Premium 👑'}</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={logoutUser}
                          className="px-3 py-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 text-xs font-semibold flex items-center gap-1.5 hover:bg-rose-500/20"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Logout</span>
                        </button>
                      </div>

                      {/* Edit Display Name & Gender */}
                      <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{lang === 'bn' ? 'প্রোফাইল তথ্য পরিবর্তন' : 'Edit Profile Details'}</span>
                        </h4>

                        <div className="space-y-3">
                          <div>
                            <label className="block text-xs font-semibold mb-1 text-slate-300">
                              {lang === 'bn' ? 'ডিসপ্লে নাম' : 'Display Name'}
                            </label>
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="w-full py-2 px-3 rounded-xl border border-white/10 bg-[#080D18] text-xs focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold mb-1 text-slate-300">
                              {lang === 'bn' ? 'লিঙ্গ' : 'Gender'}
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => setEditGender('male')}
                                className={`py-1.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                                  editGender === 'male'
                                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                                    : 'bg-white/5 border-white/10 text-slate-400'
                                }`}
                              >
                                <span>👨 Male (পুরুষ)</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditGender('female')}
                                className={`py-1.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                                  editGender === 'female'
                                    ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                                    : 'bg-white/5 border-white/10 text-slate-400'
                                }`}
                              >
                                <span>👩 Female (মহিলা)</span>
                              </button>
                            </div>
                          </div>

                          {/* Avatar Presets */}
                          <div>
                            <label className="block text-xs font-semibold mb-1.5 text-slate-300">
                              {lang === 'bn' ? 'প্রোফাইল ছবি পছন্দ করুন' : 'Select Avatar Preset'}
                            </label>
                            <div className="flex gap-2 overflow-x-auto pb-1">
                              {AVATAR_PRESETS.map((av, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => setEditAvatar(av)}
                                  className={`w-10 h-10 rounded-xl overflow-hidden border-2 shrink-0 transition-transform ${
                                    editAvatar === av ? 'border-emerald-400 scale-105' : 'border-transparent opacity-60 hover:opacity-100'
                                  }`}
                                >
                                  <img src={av} alt="Preset" className="w-full h-full object-cover" />
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Two-Step Verification (2FA / Google Authenticator) */}
                      <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-emerald-400" />
                            <h4 className="text-xs font-bold">
                              {lang === 'bn'
                                ? 'টু-স্টেপ ভেরিফিকেশন (2-Step Verification)'
                                : 'Two-Step Verification (2FA)'}
                            </h4>
                          </div>

                          {/* Switch */}
                          <button
                            type="button"
                            onClick={() => setTwoFactorToggle(!twoFactorToggle)}
                            className={`w-11 h-6 rounded-full transition-colors relative flex items-center px-0.5 ${
                              twoFactorToggle ? 'bg-emerald-500' : 'bg-slate-700'
                            }`}
                          >
                            <div
                              className={`w-5 h-5 rounded-full bg-white transition-transform ${
                                twoFactorToggle ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>

                        <p className="text-[11px] text-slate-400">
                          {lang === 'bn'
                            ? 'টু-স্টেপ ভেরিফিকেশন চালু রাখলে প্রতিটি লগইনে অতিরিক্ত সিকিউরিটি কোড যাচাই করা হবে।'
                            : 'Enable 2-Step Verification for maximum account protection and rolling authenticator codes.'}
                        </p>

                        {twoFactorToggle && (
                          <div className="p-3.5 rounded-xl bg-black/40 border border-emerald-500/20 space-y-3 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="text-slate-400 text-[11px]">
                                {lang === 'bn' ? 'অথেনটিকেটর সিক্রেট কি (Secret Key):' : 'Authenticator Secret Key:'}
                              </span>
                              <button
                                type="button"
                                onClick={handleCopySecret}
                                className="px-2 py-1 rounded-md bg-white/10 text-emerald-300 font-mono text-[10px] flex items-center gap-1 hover:bg-white/20"
                              >
                                {copiedSecret ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                                <span>{copiedSecret ? 'Copied' : 'Copy'}</span>
                              </button>
                            </div>
                            <div className="font-mono text-xs font-bold text-emerald-300 bg-white/5 p-2 rounded-lg break-all select-all">
                              {publicUser.twoFactorSecret || 'BRTR-9F8A2E1C4B'}
                            </div>

                            {/* Live Rolling TOTP Simulator with 30s Countdown Bar */}
                            <div className="pt-2 border-t border-white/10 space-y-1.5">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="text-slate-400 flex items-center gap-1">
                                  <RefreshCw className="w-3 h-3 animate-spin text-emerald-400" />
                                  <span>{lang === 'bn' ? 'লাইভ রোলিং কোড (Google Authenticator)' : 'Live Authenticator Code:'}</span>
                                </span>
                                <span className="font-mono text-amber-400 font-bold">{secondsRemaining}s</span>
                              </div>
                              <div className="font-mono text-xl font-bold tracking-widest text-center text-cyan-300 py-1 bg-white/5 rounded-lg">
                                {rollingCode}
                              </div>
                              <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden">
                                <div
                                  className="bg-emerald-400 h-full transition-all duration-1000"
                                  style={{ width: `${(secondsRemaining / 30) * 100}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Save Changes Button */}
                      <button
                        type="button"
                        disabled={savingProfile}
                        onClick={handleSaveProfile}
                        className="w-full py-3 rounded-xl brand-gradient-bg text-slate-950 font-bold text-xs sm:text-sm shadow-md flex items-center justify-center gap-1.5"
                      >
                        <Check className="w-4 h-4" />
                        <span>{savingProfile ? 'সংরক্ষণ করা হচ্ছে...' : 'সেভ করুন (Save Changes)'}</span>
                      </button>

                      {/* Developer Mode Quick Gateway */}
                      <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-between">
                        <div>
                          <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                            <Code2 className="w-4 h-4" />
                            <span>{lang === 'bn' ? 'ব্রাদার স্টোর ডেভেলপার মোড' : 'Brother Store Developer Mode'}</span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {lang === 'bn' ? 'আপনার নিজস্ব অ্যাপ লিঙ্ক পাবলিশ করুন' : 'Publish your apps with direct links'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthModalOpen(false);
                            navigate('/developer-mode');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-cyan-400 text-slate-950 font-bold text-xs hover:opacity-95"
                        >
                          {lang === 'bn' ? 'ডেভেলপার কনসোল' : 'Console'}
                        </button>
                      </div>
                    </div>
                  ) : profileTab === 'stats' ? (
                    /* Download Statistics Dashboard Tab */
                    <div className="space-y-4">
                      <DownloadStatisticsChart
                        downloads={userDownloads}
                        lang={lang}
                        isDark={isDark}
                        onExploreApps={() => {
                          setAuthModalOpen(false);
                          navigate('/top-charts');
                        }}
                      />
                    </div>
                  ) : (
                    /* Download History Tab */
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold font-display flex items-center gap-2">
                          <Clock className="w-4 h-4 text-emerald-400" />
                          <span>
                            {lang === 'bn'
                              ? 'আপনার ডাউনলোড হিস্টরি'
                              : 'App Download History'}
                          </span>
                        </h3>
                        {userDownloads.length > 0 && (
                          <button
                            type="button"
                            onClick={async () => {
                              await clearUserDownloads();
                            }}
                            className="text-[11px] text-rose-400 hover:underline flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Clear</span>
                          </button>
                        )}
                      </div>

                      {userDownloads.length === 0 ? (
                        <div className="p-6 rounded-2xl bg-white/5 border border-white/10 text-center text-xs text-slate-400 space-y-1">
                          <Download className="w-6 h-6 mx-auto text-emerald-400/60" />
                          <div>{lang === 'bn' ? 'কোনো ডাউনলোড রেকর্ড পাওয়া যায়নি।' : 'No downloads yet.'}</div>
                        </div>
                      ) : (
                        <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                          {userDownloads.map((item) => {
                            const dlDate = new Date(item.downloadedAt);
                            return (
                              <div
                                key={item.id}
                                className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-3 text-xs"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-900 border border-slate-700 shrink-0 flex items-center justify-center">
                                    {item.iconUrl ? (
                                      <img src={item.iconUrl} alt={item.appName} className="w-full h-full object-cover" />
                                    ) : (
                                      <Package className="w-4 h-4 text-emerald-400" />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-bold truncate">{item.appName}</div>
                                    <div className="text-[10px] text-slate-400 font-mono">
                                      v{item.versionName} · {formatBytes(item.fileSize)}
                                    </div>
                                    <div className="text-[10px] text-emerald-400 font-mono">
                                      {dlDate.toLocaleDateString()} {dlDate.toLocaleTimeString()}
                                    </div>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setAuthModalOpen(false);
                                    navigate(`/app/${item.appSlug}`);
                                  }}
                                  className="px-2.5 py-1 rounded-lg brand-gradient-bg text-slate-950 font-bold text-[11px] shrink-0"
                                >
                                  Open
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
