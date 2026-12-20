import React from 'react';
import {
  X,
  Palette,
  Zap,
  Sparkles,
  Sun,
  Moon,
  Layers,
  Sliders,
  Cpu,
  Check,
  Eye,
} from 'lucide-react';
import {
  useApp,
  COLOR_PALETTES,
  PerformancePreset,
  BackgroundThemeStyle,
  CardVisualStyle,
  AnimationIntensityLevel,
} from '../context/AppContext.tsx';

export const ThemeCustomizerModal: React.FC = () => {
  const {
    lang,
    theme,
    toggleTheme,
    colorPalette,
    setColorPalette,
    perfPreset,
    setPerfPreset,
    perfAutoAdjusted,
    customization,
    updateCustomization,
    customizerOpen,
    setCustomizerOpen,
  } = useApp();

  if (!customizerOpen) return null;

  const isDark = theme === 'dark';

  const perfOptions: Array<{
    id: PerformancePreset;
    title: string;
    titleBn: string;
    desc: string;
    descBn: string;
  }> = [
    {
      id: 'ultra',
      title: 'Ultra',
      titleBn: 'আল্ট্রা',
      desc: 'Full 3D card tilt, light rays, floating universe & maximum visual depth.',
      descBn: 'পূর্ণাঙ্গ ৩ডি টিল্ট, আলোর রশ্মি, গ্লাস ও ম্যাক্সিমাম ভিজ্যুয়াল এফেক্ট।',
    },
    {
      id: 'balanced',
      title: 'Balanced',
      titleBn: 'ব্যালেন্সড',
      desc: 'Smooth 120Hz CSS glow, moderate blur & battery-friendly motion.',
      descBn: 'স্মুথ নিওন গ্লো, পরিমিত ব্লার এবং ব্যাটারি-সাশ্রয়ী পারফরম্যান্স।',
    },
    {
      id: 'lite',
      title: 'Lite',
      titleBn: 'লাইট সেফ',
      desc: 'Static gradient canvas, crisp solid cards & fastest load on older phones.',
      descBn: 'হালকা স্ট্যাটিক ব্যাকগ্রাউন্ড ও যেকোনো পুরোনো ফোনে দ্রুততম লোডিং।',
    },
  ];

  const bgThemes: Array<{ id: BackgroundThemeStyle; label: string; labelBn: string }> = [
    { id: 'digital_universe', label: 'Digital Universe', labelBn: 'ডিজিটাল ইউনিভার্স' },
    { id: 'aurora_grid', label: 'Neon Aurora', labelBn: 'নিওন অরোরা' },
    { id: 'minimal_slate', label: 'Minimal Deep', labelBn: 'মিনিমাল ডিপ' },
  ];

  const cardStyles: Array<{ id: CardVisualStyle; label: string; labelBn: string }> = [
    { id: 'glass_3d', label: '3D Glass', labelBn: '৩ডি গ্লাস' },
    { id: 'neon_border', label: 'Neon Rim', labelBn: 'নিওন বর্ডার' },
    { id: 'clean_solid', label: 'Clean Solid', labelBn: 'ক্লিন সলিড' },
  ];

  const animLevels: Array<{ id: AnimationIntensityLevel; label: string; labelBn: string }> = [
    { id: 'full', label: 'Full Motion', labelBn: 'ফুল মোশন' },
    { id: 'subtle', label: 'Subtle', labelBn: 'হালকা' },
    { id: 'minimal', label: 'Minimal', labelBn: 'সর্বনিম্ন' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'bn' ? 'থিম ও পারফরম্যান্স কাস্টমাইজার' : 'Theme & Performance Studio'}
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={() => setCustomizerOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl border shadow-2xl p-5 sm:p-6 space-y-6 animate-smooth-enter ${
          isDark
            ? 'bg-[#0A0F1F]/95 border-violet-500/35 text-slate-100 shadow-violet-950/50'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-800/40 pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-violet-400">
              <Sliders className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'অ্যাডাপ্টিভ পারফরম্যান্স ও থিম স্টুডিও' : 'Visual & Performance Customization'}</span>
            </div>
            <h2 className="text-xl font-bold font-display">
              {lang === 'bn' ? 'ব্রাদার স্টোর কাস্টমাইজ করুন' : 'Customize Brother Store RK'}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setCustomizerOpen(false)}
            aria-label="Close customization panel"
            className={`p-2 rounded-xl transition-colors cursor-pointer ${
              isDark ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-slate-100 text-slate-600'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Adaptive Performance Engine Presets */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-sm font-bold font-display flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <span>{lang === 'bn' ? 'পারফরম্যান্স ইঞ্জিন প্রিসেট' : 'Adaptive Performance Engine'}</span>
            </label>
            {perfAutoAdjusted && (
              <span className="text-[11px] font-mono text-amber-400">
                {lang === 'bn' ? 'অটো-টিউনড' : 'Auto-tuned for smooth FPS'}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {perfOptions.map((opt) => {
              const active = perfPreset === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPerfPreset(opt.id)}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    active
                      ? isDark
                        ? 'bg-violet-600/20 border-violet-400 shadow-lg shadow-violet-500/20'
                        : 'bg-indigo-50 border-indigo-500'
                      : isDark
                      ? 'bg-[#0E1529] border-slate-800 hover:border-slate-700'
                      : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-bold font-display">
                      {lang === 'bn' ? opt.titleBn : opt.title}
                    </span>
                    {active && <Check className="w-4 h-4 text-cyan-400" />}
                  </div>
                  <p className={`text-[11px] leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {lang === 'bn' ? opt.descBn : opt.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Neon Color Accent + Dark/Light Surface Switch */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-4 space-y-2">
            <div className="text-sm font-bold font-display flex items-center gap-2">
              {isDark ? <Moon className="w-4 h-4 text-violet-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
              <span>{lang === 'bn' ? 'সার্ফেস মোড' : 'Surface Mode'}</span>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className={`w-full py-2.5 px-3.5 rounded-xl border text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                isDark
                  ? 'bg-[#0E1529] border-slate-800 hover:border-violet-400/50 text-white'
                  : 'bg-slate-50 border-slate-300 hover:border-indigo-400 text-slate-900'
              }`}
            >
              <span>{isDark ? (lang === 'bn' ? 'ডার্ক ইউনিভার্স' : 'Midnight Dark') : (lang === 'bn' ? 'ডে হোয়াইট' : 'Daylight Mode')}</span>
              {isDark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>
          </div>

          <div className="sm:col-span-8 space-y-2">
            <div className="text-sm font-bold font-display flex items-center gap-2">
              <Palette className="w-4 h-4 text-cyan-400" />
              <span>{lang === 'bn' ? 'নিওন কালার থিম' : 'Neon Accent Theme'}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {COLOR_PALETTES.map((p) => {
                const selected = colorPalette === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setColorPalette(p.id)}
                    className={`px-2.5 py-2 rounded-xl border text-left text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                      selected
                        ? isDark
                          ? 'bg-violet-500/20 border-violet-400 text-white'
                          : 'bg-indigo-50 border-indigo-500 text-indigo-950'
                        : isDark
                        ? 'bg-[#0E1529] border-slate-800 text-slate-300 hover:border-slate-700'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <span className={`w-3.5 h-3.5 rounded-full shrink-0 ${p.swatchClass}`} />
                    <span className="truncate">{p.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3. Background Style & Card Visual Style */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-violet-400" />
              <span>{lang === 'bn' ? 'ব্যাকগ্রাউন্ড থিম' : 'Background Theme'}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {bgThemes.map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => updateCustomization({ backgroundTheme: bg.id })}
                  className={`py-2 px-2 rounded-xl border text-[11px] font-semibold transition-colors cursor-pointer truncate ${
                    customization.backgroundTheme === bg.id
                      ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white border-violet-400'
                      : isDark
                      ? 'bg-[#0E1529] border-slate-800 text-slate-300'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  {lang === 'bn' ? bg.labelBn : bg.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span>{lang === 'bn' ? 'কার্ড স্টাইল' : 'Card Style'}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {cardStyles.map((cs) => (
                <button
                  key={cs.id}
                  type="button"
                  onClick={() => updateCustomization({ cardStyle: cs.id })}
                  className={`py-2 px-2 rounded-xl border text-[11px] font-semibold transition-colors cursor-pointer truncate ${
                    customization.cardStyle === cs.id
                      ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white border-violet-400'
                      : isDark
                      ? 'bg-[#0E1529] border-slate-800 text-slate-300'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  {lang === 'bn' ? cs.labelBn : cs.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4. Animation Intensity & Visual Effects Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-800/40">
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-cyan-400" />
              <span>{lang === 'bn' ? 'অ্যানিমেশন তীব্রতা' : 'Animation Intensity'}</span>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-slate-800/60 bg-slate-950/30">
              {animLevels.map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => updateCustomization({ animationIntensity: lvl.id })}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    customization.animationIntensity === lvl.id
                      ? 'bg-violet-500 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {lang === 'bn' ? lvl.labelBn : lvl.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => updateCustomization({ visualEffects: !customization.visualEffects })}
            className={`px-4 py-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer self-start sm:self-end ${
              customization.visualEffects
                ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300'
                : isDark
                ? 'bg-slate-900 border-slate-700 text-slate-400'
                : 'bg-slate-100 border-slate-300 text-slate-600'
            }`}
          >
            <Eye className="w-4 h-4" />
            <span>
              {customization.visualEffects
                ? lang === 'bn'
                  ? 'ভিজ্যুয়াল ইফেক্টস: চালু'
                  : 'Visual Effects: On'
                : lang === 'bn'
                ? 'ভিজ্যুয়াল ইফেক্টস: বন্ধ'
                : 'Visual Effects: Off'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
