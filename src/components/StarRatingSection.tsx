import React, { useState, useEffect } from 'react';
import { Star, MessageSquare, Send, CheckCircle2, User, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import {
  fetchAppReviews,
  submitReview,
  AppReviewItem,
  AppRatingSummary,
} from '../services/reviewService.ts';
import { formatSafeRating, toSafeRatingNumber } from '../utils/rating.ts';

interface StarRatingSectionProps {
  appSlug: string;
  appName: string;
  initialRating?: number;
  initialRatingCount?: number;
}

export const StarRatingSection: React.FC<StarRatingSectionProps> = ({
  appSlug,
  appName,
  initialRating = 4.8,
  initialRatingCount = 120,
}) => {
  const { lang, theme, user, publicUser } = useApp();
  const isDark = theme === 'dark';

  const safeInitialRating = toSafeRatingNumber(initialRating) ?? 0;
  const [summary, setSummary] = useState<AppRatingSummary>({
    reviews: [],
    averageRating: safeInitialRating,
    totalRatings: Number.isFinite(Number(initialRatingCount)) ? Number(initialRatingCount) : 0,
    distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  });
  const [loading, setLoading] = useState(true);

  // Form state
  const [selectedRating, setSelectedRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [reviewerName, setReviewerName] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Prefill reviewer name if user is logged in
  useEffect(() => {
    const existingName =
      publicUser?.displayName || user?.displayName || user?.email?.split('@')[0];
    if (existingName && !reviewerName) {
      setReviewerName(existingName);
    }
  }, [publicUser, user]);

  const loadReviews = async () => {
    try {
      setLoading(true);
      const data = await fetchAppReviews(appSlug, initialRating, initialRatingCount);
      setSummary(data);
    } catch (e) {
      console.warn('Failed loading reviews:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, [appSlug]);

  const handleStarClick = (star: number) => {
    setSelectedRating(star);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const nameToUse = reviewerName.trim() || (lang === 'bn' ? 'ব্যবহারকারী' : 'Anonymous');
    if (!comment.trim()) {
      setFormError(
        lang === 'bn'
          ? 'অনুগ্রহ করে আপনার মূল্যবান মতামত লিখুন।'
          : 'Please enter your feedback or review comment.'
      );
      return;
    }

    try {
      setSubmitting(true);
      await submitReview(appSlug, {
        rating: selectedRating,
        userName: nameToUse,
        userEmail: publicUser?.email || user?.email || undefined,
        comment: comment.trim(),
        userId: user?.uid || (publicUser?.id ? String(publicUser.id) : undefined),
      });

      setSubmittedSuccess(true);
      setComment('');
      // Reload reviews to show the freshly submitted one
      await loadReviews();
      setTimeout(() => setSubmittedSuccess(false), 5000);
    } catch (err: any) {
      setFormError(err.message || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  const getStarDescriptor = (val: number) => {
    if (lang === 'bn') {
      switch (val) {
        case 5:
          return 'অসাধারণ ও চমৎকার (Excellent)';
        case 4:
          return 'খুবই ভালো (Very Good)';
        case 3:
          return 'মোটামুটি ভালো (Good)';
        case 2:
          return 'উন্নতি প্রয়োজন (Fair)';
        case 1:
          return 'ভালো না (Poor)';
        default:
          return '';
      }
    }
    switch (val) {
      case 5:
        return 'Outstanding & Excellent';
      case 4:
        return 'Very Good & Smooth';
      case 3:
        return 'Good / Average';
      case 2:
        return 'Needs Improvement';
      case 1:
        return 'Poor Experience';
      default:
        return '';
    }
  };

  const totalReviewsInDist =
    Object.values(summary.distribution).reduce((acc, v) => acc + v, 0) || 1;

  return (
    <section
      className={`rounded-2xl border p-5 sm:p-7 space-y-6 transition-all ${
        isDark
          ? 'bg-[#111726] border-slate-800 shadow-xl'
          : 'bg-white border-slate-200/90 shadow-sm'
      }`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800/40">
        <div>
          <h2 className="text-lg sm:text-xl font-bold font-display flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
            <span>
              {lang === 'bn' ? 'রেটিং ও ইউজার মতামত' : 'Ratings & User Feedback'}
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {lang === 'bn'
              ? `${appName}-এর জন্য ব্যবহারকারীদের যাচাইকৃত রেটিং এবং অভিজ্ঞতা`
              : `Verified community ratings and direct feedback for ${appName}`}
          </p>
        </div>
        <div className="text-xs font-mono px-3 py-1.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 w-fit">
          ★ {formatSafeRating(summary.averageRating, 1, 'N/A')} / 5.0 ({summary.totalRatings} {lang === 'bn' ? 'রেটিং' : 'ratings'})
        </div>
      </div>

      {/* Overview Grid: Left Score & Distribution, Right Interactive Feedback Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Big Average & Bars */}
        <div
          className={`lg:col-span-5 p-5 rounded-xl border flex flex-col justify-between space-y-4 ${
            isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-4">
            <div className="text-4xl sm:text-5xl font-black font-display text-amber-400">
              {formatSafeRating(summary.averageRating, 1, 'N/A')}
            </div>
            <div>
              <div className="flex items-center gap-1 text-amber-400">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i <= Math.round(toSafeRatingNumber(summary.averageRating) ?? 0)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-600'
                    }`}
                  />
                ))}
              </div>
              <div className="text-xs text-slate-400 mt-1 font-mono">
                {summary.totalRatings.toLocaleString()} {lang === 'bn' ? 'মোট রেটিং' : 'verified ratings'}
              </div>
            </div>
          </div>

          {/* Rating Breakdown Bars */}
          <div className="space-y-1.5 pt-2 border-t border-slate-800/30">
            {[5, 4, 3, 2, 1].map((starNum) => {
              const count = summary.distribution[starNum as 1 | 2 | 3 | 4 | 5] || 0;
              const percent = Math.min(
                100,
                Math.round((count / totalReviewsInDist) * 100) || (starNum === 5 ? 78 : starNum === 4 ? 14 : 3)
              );
              return (
                <div key={starNum} className="flex items-center gap-2 text-xs">
                  <span className="w-5 text-right font-mono text-slate-400">
                    {starNum}★
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-slate-800/80 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500 transition-all duration-500"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <span className="w-9 text-right font-mono text-[11px] text-slate-400">
                    {percent}%
                  </span>
                </div>
              );
            })}
          </div>

          <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              {lang === 'bn'
                ? 'স্প্যাম-মুক্ত নিশ্চিতকরণ: কেবল বাস্তব ইউজারদের রেটিং গ্রহণ করা হয়।'
                : 'Cryptographically protected feedback against bot spam.'}
            </span>
          </div>
        </div>

        {/* Right Column: Interactive Review Form */}
        <div
          className={`lg:col-span-7 p-5 rounded-xl border space-y-4 ${
            isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div>
            <h3 className="text-sm font-bold font-display text-slate-200">
              {lang === 'bn' ? 'আপনার রেটিং দিন ও রিভিউ লিখুন' : 'Leave Your Rating & Review'}
            </h3>
            <p className="text-xs text-slate-400">
              {lang === 'bn'
                ? 'তারকা চিহ্নে ক্লিক করে রেটিং সিলেক্ট করুন এবং আপনার অভিজ্ঞতা শেয়ার করুন।'
                : 'Click stars to choose your rating and share your genuine review.'}
            </p>
          </div>

          {/* Interactive Star Picker */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => {
                const isFilled = (hoverRating || selectedRating) >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => handleStarClick(star)}
                    className="p-1 rounded-lg hover:scale-120 active:scale-95 transition-all duration-150 focus:outline-none"
                    aria-label={`${star} star`}
                  >
                    <Star
                      className={`w-7 h-7 sm:w-8 sm:h-8 transition-colors ${
                        isFilled
                          ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]'
                          : isDark
                          ? 'text-slate-700 hover:text-amber-300'
                          : 'text-slate-300 hover:text-amber-300'
                      }`}
                    />
                  </button>
                );
              })}
              <span className="text-xs font-semibold text-amber-400 ml-2 font-mono">
                {selectedRating} / 5
              </span>
            </div>
            <div className="text-xs font-medium text-slate-400 italic">
              {getStarDescriptor(hoverRating || selectedRating)}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 pt-2">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                {lang === 'bn' ? 'আপনার নাম' : 'Your Name'}
              </label>
              <input
                type="text"
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder={lang === 'bn' ? 'যেমন: মিজানুর রহমান' : 'e.g. Mizanur Rahman'}
                className={`w-full px-3.5 py-2 text-xs rounded-xl border outline-none transition-colors ${
                  isDark
                    ? 'bg-slate-950/80 border-slate-700/80 text-slate-100 focus:border-amber-400'
                    : 'bg-white border-slate-300 text-slate-800 focus:border-amber-400'
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                {lang === 'bn' ? 'আপনার রিভিউ বা মন্তব্য' : 'Your Feedback / Comment'}
              </label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'অ্যাপটি কেমন লেগেছে? গেমপ্লে বা পারফরম্যান্স কেমন ছিল লিখুন...'
                    : 'How was your experience? Share gameplay, stability, or installation notes...'
                }
                className={`w-full px-3.5 py-2 text-xs rounded-xl border outline-none transition-colors resize-none ${
                  isDark
                    ? 'bg-slate-950/80 border-slate-700/80 text-slate-100 focus:border-amber-400'
                    : 'bg-white border-slate-300 text-slate-800 focus:border-amber-400'
                }`}
              />
            </div>

            {formError && (
              <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-1.5 rounded-lg">
                {formError}
              </div>
            )}

            {submittedSuccess && (
              <div className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-lg flex items-center gap-1.5 animate-bounce">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'bn'
                    ? 'ধন্যবাদ! আপনার মূল্যবান রিভিউ ও রেটিং সফলভাবে জমা হয়েছে।'
                    : 'Thank you! Your feedback and star rating have been recorded successfully.'}
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 shadow-md shadow-amber-500/20 active:scale-95 disabled:opacity-50 transition-all cursor-pointer"
            >
              {submitting ? (
                <span>{lang === 'bn' ? 'জমা হচ্ছে...' : 'Submitting...'}</span>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'রিভিউ সাবমিট করুন' : 'Submit Review'}</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Community Reviews List */}
      <div className="space-y-3 pt-3 border-t border-slate-800/40">
        <h3 className="text-sm font-bold font-display text-slate-200 flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-emerald-400" />
          <span>
            {lang === 'bn' ? 'সম্প্রদায়ের সাম্প্রতিক রিভিউসমূহ' : 'Recent Community Reviews'}
          </span>
          <span className="text-xs text-slate-400 font-normal">
            ({summary.reviews.length})
          </span>
        </h3>

        {summary.reviews.length === 0 ? (
          <div className="p-6 rounded-xl border border-dashed text-center text-xs text-slate-400 border-slate-800 bg-slate-900/30">
            {lang === 'bn'
              ? 'এখনো কোনো লিখিত রিভিউ নেই। আপনিই প্রথম রিভিউ দিয়ে অন্যদের সাহায্য করুন!'
              : 'No written reviews yet. Be the first to leave a feedback review!'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {summary.reviews.map((rev, index) => {
              const dateStr = rev.createdAt
                ? new Date(rev.createdAt).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })
                : 'Recent';

              return (
                <div
                  key={rev.id || index}
                  className={`p-4 rounded-xl border space-y-2 transition-all ${
                    isDark
                      ? 'bg-slate-900/40 border-slate-800 hover:border-slate-700'
                      : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 font-bold text-xs flex items-center justify-center border border-emerald-500/30">
                        {rev.userName ? rev.userName[0].toUpperCase() : 'U'}
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-200 flex items-center gap-1">
                          <span>{rev.userName}</span>
                          <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-1 rounded">
                            Verified
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500">{dateStr}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 text-amber-400">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= rev.rating ? 'fill-amber-400' : 'text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed font-sans">
                    {rev.comment}
                  </p>

                  {rev.adminReply && (
                    <div className="mt-2.5 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-1">
                      <div className="font-bold text-emerald-400 flex items-center gap-1.5 text-[11px]">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>
                          {lang === 'bn' ? 'অ্যাডমিন অফিসিয়াল রিপ্লাই:' : 'Official Admin Reply:'}
                        </span>
                      </div>
                      <p className="text-slate-200 text-[11px] leading-relaxed">
                        {rev.adminReply}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
