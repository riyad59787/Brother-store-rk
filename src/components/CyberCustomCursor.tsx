import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext.tsx';

// Custom Android APK Logo SVG Cursor
// Precision pointer pip at top-left (3, 3) for pinpoint click accuracy
const APK_CURSOR_SVG = encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
  <!-- Precision Pointer Tip at (3,3) -->
  <path d="M2 2 L10.5 6.2 L6.2 10.5 Z" fill="#24CD77" stroke="#ffffff" stroke-width="1.2" stroke-linejoin="round"/>

  <!-- APK Package Tile -->
  <rect x="8" y="8" width="21" height="21" rx="5.5" fill="#0B1320" stroke="#24CD77" stroke-width="1.5"/>

  <!-- Android Mascot Head -->
  <line x1="14.5" y1="11.5" x2="13.2" y2="9.4" stroke="#3DDC84" stroke-width="1.4" stroke-linecap="round"/>
  <line x1="22.5" y1="11.5" x2="23.8" y2="9.4" stroke="#3DDC84" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M12.5 17.5 C12.5 13.8 15.2 11.4 18.5 11.4 C21.8 11.4 24.5 13.8 24.5 17.5 Z" fill="#3DDC84"/>
  <circle cx="16.2" cy="14.7" r="0.9" fill="#0B1320"/>
  <circle cx="20.8" cy="14.7" r="0.9" fill="#0B1320"/>

  <!-- Bold APK Label Strip -->
  <rect x="10.5" y="19" width="16" height="7.5" rx="2.5" fill="#24CD77"/>
  <text x="18.5" y="24.6" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="6.2" fill="#052010" letter-spacing="0.2">APK</text>
</svg>
`.trim());

// Illuminated Hover Cursor (Active Android APK Badge for buttons/links)
const APK_HOVER_CURSOR_SVG = encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 34 34" fill="none">
  <!-- Precision Golden-Cyan Pointer Tip at (3,3) -->
  <path d="M2 2 L11 6.5 L6.5 11 Z" fill="#fbbf24" stroke="#ffffff" stroke-width="1.3" stroke-linejoin="round"/>

  <!-- Active Glowing APK Tile -->
  <rect x="8.5" y="8.5" width="22.5" height="22.5" rx="6" fill="#06281E" stroke="#38bdf8" stroke-width="1.75"/>

  <!-- Android Mascot Head -->
  <line x1="15.5" y1="12.2" x2="14" y2="10" stroke="#6ee7b7" stroke-width="1.5" stroke-linecap="round"/>
  <line x1="24" y1="12.2" x2="25.5" y2="10" stroke="#6ee7b7" stroke-width="1.5" stroke-linecap="round"/>
  <path d="M13.5 18.5 C13.5 14.5 16.4 12 19.75 12 C23.1 12 26 14.5 26 18.5 Z" fill="#34d399"/>
  <circle cx="17.2" cy="15.5" r="1" fill="#06281E"/>
  <circle cx="22.2" cy="15.5" r="1" fill="#06281E"/>

  <!-- Highlighted APK Strip -->
  <rect x="11" y="20" width="17.5" height="8" rx="2.5" fill="#fbbf24"/>
  <text x="19.75" y="26" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="6.5" fill="#090d16" letter-spacing="0.3">APK</text>
</svg>
`.trim());

export const CyberCustomCursor: React.FC = () => {
  const { performanceMode } = useApp();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isDesktopPointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!isDesktopPointer) return;

    const styleId = 'brother-store-native-apk-cursor';
    let styleTag = document.getElementById(styleId) as HTMLStyleElement | null;

    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = styleId;
      document.head.appendChild(styleTag);
    }

    // Native GPU-composited SVG cursor (Zero lag, follows OS pointer speed at 120Hz+)
    const defaultCursorUrl = `url("data:image/svg+xml;utf8,${APK_CURSOR_SVG}") 3 3, auto`;
    const hoverCursorUrl = `url("data:image/svg+xml;utf8,${APK_HOVER_CURSOR_SVG}") 3 3, pointer`;

    styleTag.textContent = `
      *, html, body {
        cursor: ${defaultCursorUrl} !important;
      }
      a, button, input[type="button"], input[type="submit"], [role="button"], select, .cursor-pointer, [data-interactive="true"] {
        cursor: ${hoverCursorUrl} !important;
      }
      input[type="text"], input[type="search"], input[type="email"], input[type="password"], input[type="number"], textarea, [contenteditable="true"] {
        cursor: text !important;
      }
    `;

    return () => {
      if (styleTag) {
        styleTag.remove();
      }
    };
  }, [performanceMode]);

  return null;
};
