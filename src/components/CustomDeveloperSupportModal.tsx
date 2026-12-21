import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  HeartHandshake,
  Sparkles,
  Send,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
  Check,
  Copy,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import {
  modalBackdropVariants,
  modalDialogVariants,
} from '../lib/motionVariants.ts';
import {
  OfficialSocialLinksGrid,
  CHANNEL_AVATAR_SRC,
} from './OfficialSocialLinksGrid.tsx';

export const CustomDeveloperSupportModal: React.FC = () => {
  const { lang, theme, supportModalOpen, setSupportModalOpen } = useApp();
  const isDark = theme === 'dark';

  const [activeTab, setActiveTab] = useState<'channels' | 'ticket' | 'faq'>('channels');
  const [senderName, setSenderName] = useState('');
  const [senderContact, setSenderContact] = useState('');
  const [requestType, setRequestType] = useState('app_request');
  const [appName, setAppName] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicketId, setSubmittedTicketId] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!supportModalOpen) return null;

  const handleClose = () => {
    setSupportModalOpen(false);
    setSubmittedTicketId(null);
  };

  const handleCopyChannelLink = () => {
    navigator.clipboard.writeText('https://youtube.com/@black.gmr111?si=uAN7E_RgdOQPVczn');
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderName.trim() || !message.trim()) return;

    setSubmitting(true);
    const ticketId = `DEV-${Math.floor(100000 + Math.random() * 900000)}`;

    try {
      // Persist to local tickets list
      const existingRaw = localStorage.getItem('brother_support_tickets');
      const existing = existingRaw ? JSON.parse(existingRaw) : [];
      const newTicket = {
        id: ticketId,
        name: senderName.trim(),
        contact: senderContact.trim(),
        type: requestType,
        appName: appName.trim(),
        message: message.trim(),
        createdAt: new Date().toISOString(),
        status: 'received',
      };
      existing.unshift(newTicket);
      localStorage.setItem('brother_support_tickets', JSON.stringify(existing.slice(0, 30)));

      // Also post to backend if available
      try {
        await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: senderName.trim(),
            email: senderContact.trim(),
            subject: `[Developer Support] ${requestType.toUpperCase()}: ${appName.trim() || 'General Inquiry'}`,
            message: message.trim(),
          }),
        });
      } catch {}

      setSubmittedTicketId(ticketId);
      setSenderName('');
      setSenderContact('');
      setAppName('');
      setMessage('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        variants={modalBackdropVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
        onClick={handleClose}
      >
        <motion.div
          variants={modalDialogVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={(e) => e.stopPropagation()}
          className={`relative w-full max-w-2xl rounded-3xl border shadow-2xl overflow-hidden glass-4k-card my-auto ${
            isDark
              ? 'bg-[#0E1526]/95 border-emerald-500/30 text-slate-100 shadow-emerald-950/50'
              : 'bg-white/95 border-slate-200 text-slate-900 shadow-xl'
          }`}
        >
          {/* Header Banner */}
          <div className="relative px-5 sm:px-6 py-5 border-b border-emerald-500/20 bg-gradient-to-r from-emerald-500/20 via-cyan-500/15 to-transparent flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-tr from-emerald-400 via-cyan-400 to-white p-[2px] shadow-lg shadow-emerald-500/30 flex-shrink-0 overflow-hidden">
                <img
                  src={CHANNEL_AVATAR_SRC}
                  alt="Brother Running Group"
                  className="w-full h-full object-cover rounded-full"
                />
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/30 inline-flex items-center gap-1">
                    <HeartHandshake className="w-3 h-3 text-rose-400" />
                    <span>Support &amp; Community Hub</span>
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold font-brand-casual mt-0.5">
                  {lang === 'bn'
                    ? 'কাস্টম সাপোর্ট ও অফিসিয়াল চ্যানেল হাব'
                    : 'Developer & Official Social Hub'}
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close Support Modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Subheader Slogan */}
          <div className="px-5 sm:px-6 py-2.5 bg-gradient-to-r from-emerald-950/60 to-cyan-950/60 border-b border-slate-800/80 flex items-center justify-between text-xs font-mono text-emerald-300">
            <span className="flex items-center gap-1.5 truncate">
              <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
              <span>Follow us and support developer channel to growth</span>
            </span>
            <button
              type="button"
              onClick={handleCopyChannelLink}
              className="text-[11px] text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 shrink-0 ml-2"
            >
              {copiedLink ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copiedLink ? 'Copied' : 'Share'}</span>
            </button>
          </div>

          {/* Tabs Selector */}
          <div className="px-5 sm:px-6 pt-4 flex items-center gap-2 border-b border-slate-800/60">
            {[
              { id: 'channels', label: lang === 'bn' ? 'সাপোর্ট চ্যানেল' : 'Community Channels' },
              { id: 'ticket', label: lang === 'bn' ? 'মেসেজ / অ্যাপ রিকোয়েস্ট' : 'Direct Message & Request' },
              { id: 'faq', label: lang === 'bn' ? 'ইনস্টল ও হেল্প গাইড' : 'Quick FAQs & Guide' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`pb-2.5 px-3 text-xs sm:text-sm font-bold border-b-2 transition-all ${
                  activeTab === tab.id
                    ? 'border-emerald-400 text-emerald-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab 1: Complete Official Channels & Admin Contacts */}
          {activeTab === 'channels' && (
            <div className="p-5 sm:p-6 space-y-4 max-h-[65vh] overflow-y-auto">
              <div className="space-y-1">
                <h4 className="text-sm font-bold font-display">
                  {lang === 'bn'
                    ? 'অ্যাডমিন ও অফিশিয়াল চ্যানেলের সব ১৬টি লিংক'
                    : 'All 16 Official Channels & Admin Contacts'}
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {lang === 'bn'
                    ? 'সরাসরি মেসেজ বা সাপোর্টের জন্য নিচের যেকোনো প্ল্যাটফর্মে যুক্ত হোন — প্রতিটি অ্যাডমিন ও চ্যানেল আইডি আলাদা ছবিসহ সাজানো রয়েছে।'
                    : 'Connect directly via Admin profiles (black.gamer111) or Official Brother Running Group Channels & Pages.'}
                </p>
              </div>

              <OfficialSocialLinksGrid isDark={isDark} />

              {/* Developer Channel Promise Card */}
              <div className="p-4 rounded-2xl border border-emerald-500/30 bg-emerald-950/20 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <div className="font-bold text-emerald-300">
                    {lang === 'bn' ? '১০০% ফ্রি ও নিরাপদ গ্যারান্টি' : '100% Free & Verified Guarantee'}
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {lang === 'bn'
                      ? 'ব্রাদার স্টোরের প্রতিটি এপিকে ফাইল SHA-256 দিয়ে ভেরিফাইড। ডেভেলপার চ্যানেলকে গ্রো হতে সাহায্য করতে অনুগ্রহ করে বন্ধুদের সাথে শেয়ার করুন।'
                      : 'All APK packages on Brother Store are SHA-256 verified clean. Share and follow our channels to support us!'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Direct Support / App Request Form */}
          {activeTab === 'ticket' && (
            <div className="p-5 sm:p-6 space-y-4">
              {submittedTicketId ? (
                <div className="p-6 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-center space-y-3">
                  <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                  <div className="space-y-1">
                    <h4 className="text-base font-bold text-white font-display">
                      {lang === 'bn' ? 'মেসেজ সফলভাবে পাঠানো হয়েছে!' : 'Message Submitted Successfully!'}
                    </h4>
                    <p className="text-xs text-emerald-200 font-mono">
                      Ticket ID: #{submittedTicketId}
                    </p>
                    <p className="text-xs text-slate-300 max-w-md mx-auto pt-1">
                      {lang === 'bn'
                        ? 'আপনার রিকোয়েস্ট ডেভেলপার টিমের কাছে পাঠানো হয়েছে। খুব দ্রুত আপনার সাথে যোগাযোগ করা হবে।'
                        : 'Your request has been routed to our developer team. We will review it shortly.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubmittedTicketId(null)}
                    className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs"
                  >
                    {lang === 'bn' ? 'আরেকটি মেসেজ পাঠান' : 'Submit Another Request'}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitTicket} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                        {lang === 'bn' ? 'আপনার নাম *' : 'Your Name *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        placeholder={lang === 'bn' ? 'যেমন: আরিফ হাসান' : 'e.g. John Doe'}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:border-emerald-500 focus:outline-none ${
                          isDark
                            ? 'border-slate-700 bg-slate-900/90 text-white placeholder:text-slate-400'
                            : 'border-slate-300 bg-slate-50 text-slate-900 placeholder:text-slate-500'
                        }`}
                      />
                    </div>

                    <div>
                      <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                        {lang === 'bn' ? 'ইমেইল বা টেলিগ্রাম ইউজারনেম' : 'Email or Telegram Handle'}
                      </label>
                      <input
                        type="text"
                        value={senderContact}
                        onChange={(e) => setSenderContact(e.target.value)}
                        placeholder="@username or email@example.com"
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:border-emerald-500 focus:outline-none ${
                          isDark
                            ? 'border-slate-700 bg-slate-900/90 text-white placeholder:text-slate-400'
                            : 'border-slate-300 bg-slate-50 text-slate-900 placeholder:text-slate-500'
                        }`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                        {lang === 'bn' ? 'অনুরোধের ধরণ' : 'Request Category'}
                      </label>
                      <select
                        value={requestType}
                        onChange={(e) => setRequestType(e.target.value)}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:border-emerald-500 focus:outline-none ${
                          isDark
                            ? 'border-slate-700 bg-slate-900/90 text-white'
                            : 'border-slate-300 bg-slate-50 text-slate-900'
                        }`}
                      >
                        <option value="app_request">
                          {lang === 'bn' ? 'নতুন অ্যাপের জন্য অনুরোধ (App Request)' : 'New App Request'}
                        </option>
                        <option value="install_help">
                          {lang === 'bn' ? 'ইনস্টলেশন সমস্যা (Installation Help)' : 'Installation Help'}
                        </option>
                        <option value="bug_report">
                          {lang === 'bn' ? 'বাগ বা ত্রুটি রিপোর্ট (Bug Report)' : 'Bug / Crash Report'}
                        </option>
                        <option value="developer_collab">
                          {lang === 'bn' ? 'ডেভেলপার কোলাবোরেশন (Collaboration)' : 'Developer Collaboration'}
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                        {lang === 'bn' ? 'অ্যাপ বা গেমের নাম (যদি থাকে)' : 'Target App Name (Optional)'}
                      </label>
                      <input
                        type="text"
                        value={appName}
                        onChange={(e) => setAppName(e.target.value)}
                        placeholder="e.g. Minecraft, VectorCAD, etc."
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:border-emerald-500 focus:outline-none ${
                          isDark
                            ? 'border-slate-700 bg-slate-900/90 text-white placeholder:text-slate-400'
                            : 'border-slate-300 bg-slate-50 text-slate-900 placeholder:text-slate-500'
                        }`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                      {lang === 'bn' ? 'আপনার মেসেজ বা বিস্তারিত *' : 'Your Detailed Message *'}
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={
                        lang === 'bn'
                          ? 'কোন অ্যাপটি চান অথবা কি সমস্যা হচ্ছে তা বিস্তারিত লিখুন...'
                          : 'Describe which app you want added, or any issue you are facing...'
                      }
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:border-emerald-500 focus:outline-none resize-none ${
                        isDark
                          ? 'border-slate-700 bg-slate-900/90 text-white placeholder:text-slate-400'
                          : 'border-slate-300 bg-slate-50 text-slate-900 placeholder:text-slate-500'
                      }`}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 hover:opacity-95 active:scale-[0.98] transition-all disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {submitting
                        ? lang === 'bn' ? 'পাঠানো হচ্ছে...' : 'Submitting Request...'
                        : lang === 'bn' ? 'ডেভেলপারকে পাঠান' : 'Send to Developer'}
                    </span>
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Tab 3: Quick FAQs & Guides */}
          {activeTab === 'faq' && (
            <div className="p-5 sm:p-6 space-y-3.5 text-xs">
              <div className={`p-3.5 rounded-2xl border space-y-1.5 ${isDark ? 'bg-slate-900/70 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                <div className={`font-bold flex items-center gap-1.5 ${isDark ? 'text-emerald-300' : 'text-emerald-800'}`}>
                  <Smartphone className="w-4 h-4" />
                  <span>XAPK / Split APK কিভাবে ইনস্টল করবেন?</span>
                </div>
                <p className={`leading-relaxed ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  XAPK ফাইলে একাধিক Split APK ও OBB ডাটা থাকে। ব্রাদার স্টোর অ্যাপ ডাউনলোড করে ওপেন করলে এক ক্লিকে স্বয়ংক্রিয়ভাবে ইনস্টল হয়ে যাবে। অথবা ZArchiver দিয়ে আনজিপ করে ইনস্টল করতে পারেন।
                </p>
              </div>

              <div className={`p-3.5 rounded-2xl border space-y-1.5 ${isDark ? 'bg-slate-900/70 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                <div className={`font-bold flex items-center gap-1.5 ${isDark ? 'text-cyan-300' : 'text-cyan-800'}`}>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Play Protect ব্লক দেখালে কি করবেন?</span>
                </div>
                <p className={`leading-relaxed ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  কিছু মোড বা থার্ড-পার্টি টুলসে প্লে-প্রটেক্ট সতর্কবার্তা দিতে পারে। আমাদের সমস্ত ফাইল SHA-256 দিয়ে ভেরিফাইড। &quot;Install Anyway (Unsafe)&quot; অপশনে ক্লিক করে নিরাপদে ইনস্টল করতে পারেন।
                </p>
              </div>

              <div className={`p-3.5 rounded-2xl border space-y-1.5 ${isDark ? 'bg-slate-900/70 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                <div className={`font-bold flex items-center gap-1.5 ${isDark ? 'text-rose-300' : 'text-rose-800'}`}>
                  <HeartHandshake className="w-4 h-4" />
                  <span>ডেভেলপারকে কিভাবে সাপোর্ট করবেন?</span>
                </div>
                <p className={`leading-relaxed ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  আমাদের ইউটিউব চ্যানেলে সাবস্ক্রাইব করুন, টেলিগ্রাম গ্রুপে যুক্ত হোন এবং বন্ধুদের সাথে অ্যাপ লিংক শেয়ার করুন। আপনাদের সাপোর্টই আমাদের এগিয়ে যাওয়ার শক্তি!
                </p>
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
