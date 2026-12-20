import React, { useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext.tsx';
import storeDarkBackdrop from '../assets/images/universe_dark_backdrop_1797063341534.jpg';
import storeDayBackdrop from '../assets/images/universe_day_backdrop_1797063341534.jpg';

export const EpicStoreBackdrop: React.FC = () => {
  const { theme, colorPalette, perfPreset, customization } = useApp();
  const isDark = theme === 'dark';
  const isLite = perfPreset === 'lite' || customization.animationIntensity === 'minimal' || !customization.visualEffects;
  const isUltra = perfPreset === 'ultra' && customization.visualEffects && customization.animationIntensity === 'full';
  const isBw = colorPalette === 'bw';

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Subtle GPU-throttled floating digital universe star/particle field ONLY in Ultra Digital Universe mode
  useEffect(() => {
    if (!isUltra || customization.backgroundTheme !== 'digital_universe') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const particleColors = isDark
      ? ['rgba(168,85,247,0.45)', 'rgba(59,130,246,0.45)', 'rgba(6,182,212,0.4)']
      : ['rgba(99,102,241,0.28)', 'rgba(37,99,235,0.26)', 'rgba(6,182,212,0.24)'];

    const nodes = Array.from({ length: 22 }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.2 + (idx % 3) * 0.85,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -0.18 - Math.random() * 0.25,
      color: particleColors[idx % particleColors.length],
    }));

    let lastTick = 0;
    const draw = (ts: number) => {
      rafId = window.requestAnimationFrame(draw);
      if (document.hidden || ts - lastTick < 24) return;
      lastTick = ts;
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < nodes.length; i++) {
        const p = nodes[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      }
    };
    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, [isUltra, isDark, customization.backgroundTheme]);

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-0 pointer-events-none select-none overflow-hidden ${
        isBw ? 'grayscale' : ''
      }`}
    >
      {/* Layer 1: Architectural Showroom Imagery (Omitted in Minimal Slate for lowest RAM/GPU load) */}
      {customization.backgroundTheme !== 'minimal_slate' && (
        <img
          src={isDark ? storeDarkBackdrop : storeDayBackdrop}
          alt=""
          loading="eager"
          decoding="async"
          className={`w-full h-full object-cover object-center transition-opacity duration-500 ${
            isDark ? 'opacity-45' : 'opacity-55'
          } ${isLite ? '' : 'animate-backdrop-breathe'}`}
        />
      )}

      {/* Layer 2: Midnight Navy / Neon Purple / Electric Blue Digital Universe Gradients */}
      <div
        className={`absolute inset-0 ${
          isDark
            ? 'bg-[radial-gradient(ellipse_75%_85%_at_50%_40%,rgba(10,15,31,0.78)_0%,rgba(5,7,13,0.88)_62%,rgba(5,7,13,0.94)_100%)]'
            : 'bg-[radial-gradient(ellipse_78%_95%_at_50%_45%,rgba(241,245,255,0.88)_0%,rgba(232,238,252,0.72)_60%,rgba(220,232,250,0.45)_100%)]'
        }`}
      />

      {/* Layer 3: Subtle Ambient Neon Nebulae & Light Rays (Disabled in Lite Mode) */}
      {!isLite && (
        <>
          <div
            className={`absolute -top-40 -left-32 w-[540px] h-[540px] rounded-full blur-3xl ${
              isDark ? 'bg-violet-600/20' : 'bg-indigo-400/18'
            }`}
          />
          <div
            className={`absolute top-1/3 -right-32 w-[480px] h-[480px] rounded-full blur-3xl ${
              isDark ? 'bg-blue-600/18' : 'bg-cyan-400/18'
            }`}
          />
          <div
            className={`absolute -bottom-32 left-1/3 w-[460px] h-[460px] rounded-full blur-3xl ${
              isDark ? 'bg-cyan-500/12' : 'bg-violet-400/12'
            }`}
          />
        </>
      )}

      {/* Layer 4: Diagonal Light Rays & Floating 3D Geometric Objects (Ultra Only) */}
      {isUltra && customization.backgroundTheme !== 'minimal_slate' && (
        <>
          <div
            className="hidden md:block absolute -top-1/4 left-1/4 w-80 h-[140%] pointer-events-none animate-light-ray"
            style={{
              background: isDark
                ? 'linear-gradient(180deg, rgba(168,85,247,0.12) 0%, rgba(59,130,246,0.06) 50%, transparent 100%)'
                : 'linear-gradient(180deg, rgba(99,102,241,0.1) 0%, rgba(14,165,233,0.05) 50%, transparent 100%)',
            }}
          />

          {/* Floating Wireframe Geometric Hexagons in Viewport Margins */}
          <svg
            className="hidden xl:block absolute left-8 top-32 w-24 h-24 opacity-25 text-violet-400 animate-float-3d"
            viewBox="0 0 100 100"
            fill="none"
          >
            <polygon points="50,6 90,28 90,72 50,94 10,72 10,28" stroke="currentColor" strokeWidth="1.5" />
            <polygon points="50,20 76,34 76,66 50,80 24,66 24,34" stroke="#06b6d4" strokeWidth="1" strokeDasharray="4 4" />
          </svg>

          <svg
            className="hidden xl:block absolute right-10 bottom-36 w-20 h-20 opacity-25 text-cyan-400 animate-float-3d"
            style={{ animationDelay: '-2.5s' }}
            viewBox="0 0 100 100"
            fill="none"
          >
            <rect x="20" y="20" width="60" height="60" rx="8" stroke="currentColor" strokeWidth="1.5" transform="rotate(45 50 50)" />
            <circle cx="50" cy="50" r="14" stroke="#a855f7" strokeWidth="1.2" />
          </svg>
        </>
      )}

      {/* Layer 5: Edge Rising Light Beams */}
      {!isLite && (
        <>
          <div className="hidden lg:block absolute left-3 top-20 bottom-20 w-[2px] overflow-hidden rounded-full opacity-60">
            <div className="w-full h-40 bg-gradient-to-b from-transparent via-violet-400 to-transparent animate-side-beam" />
          </div>
          <div className="hidden lg:block absolute right-3 top-20 bottom-20 w-[2px] overflow-hidden rounded-full opacity-60">
            <div
              className="w-full h-40 bg-gradient-to-b from-transparent via-cyan-400 to-transparent animate-side-beam"
              style={{ animationDelay: '-3.2s' }}
            />
          </div>
        </>
      )}

      {/* Layer 6: Ultra Lightweight Particle Field */}
      {isUltra && customization.backgroundTheme === 'digital_universe' && (
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
      )}
    </div>
  );
};
