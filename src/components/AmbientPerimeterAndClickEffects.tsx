import React from 'react';
import { useApp } from '../context/AppContext.tsx';

/**
 * Lightweight Static Corner Accents (Zero JS loops, zero DOM particle churn, zero click lag)
 */
export const AmbientPerimeterAndClickEffects: React.FC = () => {
  const { gamingFxEnabled, performanceMode } = useApp();

  if (!gamingFxEnabled || performanceMode === 'lite') {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden select-none hidden md:block"
    >
      <div className="absolute top-1.5 left-1.5 w-4 h-4 border-t-2 border-l-2 border-emerald-400/50 rounded-tl-sm" />
      <div className="absolute top-1.5 right-1.5 w-4 h-4 border-t-2 border-r-2 border-cyan-400/50 rounded-tr-sm" />
      <div className="absolute bottom-1.5 left-1.5 w-4 h-4 border-b-2 border-l-2 border-emerald-400/40 rounded-bl-sm" />
      <div className="absolute bottom-1.5 right-1.5 w-4 h-4 border-b-2 border-r-2 border-cyan-400/40 rounded-br-sm" />
    </div>
  );
};
