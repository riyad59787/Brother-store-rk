import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0F172A" />
      <stop offset="50%" stop-color="#080D1A" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
    <linearGradient id="cyberBorder" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#10B981" />
      <stop offset="50%" stop-color="#06B6D4" />
      <stop offset="100%" stop-color="#3B82F6" />
    </linearGradient>
    <linearGradient id="bGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#34D399" />
      <stop offset="40%" stop-color="#10B981" />
      <stop offset="80%" stop-color="#06B6D4" />
      <stop offset="100%" stop-color="#0284C7" />
    </linearGradient>
    <linearGradient id="bevelGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.6" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0.3" />
    </linearGradient>
    <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="16" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
    <filter id="subtleGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="8" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
  </defs>

  <!-- Base Squircle with Glowing Neon Rim -->
  <rect x="24" y="24" width="464" height="464" rx="104" fill="url(#bgGrad)" stroke="url(#cyberBorder)" stroke-width="8" />

  <!-- Cyber Grid Lines -->
  <path d="M 64 256 H 448 M 256 64 V 448" stroke="#10B981" stroke-opacity="0.12" stroke-width="2" stroke-dasharray="6,6" />
  <circle cx="256" cy="256" r="160" stroke="#06B6D4" stroke-opacity="0.15" stroke-width="2" fill="none" />

  <!-- Outer Glow for 3D 'B' Logo -->
  <path d="M 160 110 H 280 C 335 110 375 145 375 195 C 375 228 355 252 325 264 C 365 278 390 310 390 350 C 390 405 345 442 280 442 H 160 Z"
        fill="url(#bGrad)" opacity="0.35" filter="url(#neonGlow)" />

  <!-- Main 3D 'B' Shape (Brother Store Emblem) -->
  <path d="M 160 110 H 280 C 335 110 375 145 375 195 C 375 228 355 252 325 264 C 365 278 390 310 390 350 C 390 405 345 442 280 442 H 160 Z"
        fill="url(#bGrad)" />

  <!-- Bevel Overlay for Metallic 3D Sheen -->
  <path d="M 160 110 H 280 C 335 110 375 145 375 195 C 375 228 355 252 325 264 C 365 278 390 310 390 350 C 390 405 345 442 280 442 H 160 Z"
        fill="url(#bevelGrad)" opacity="0.4" />

  <!-- Inner Cutouts for 'B' -->
  <!-- Top Loop Cutout -->
  <path d="M 224 165 H 275 C 298 165 315 178 315 200 C 315 222 298 235 275 235 H 224 Z"
        fill="#080D1A" stroke="#10B981" stroke-width="3" stroke-opacity="0.5" />
  <!-- Bottom Loop Cutout -->
  <path d="M 224 285 H 280 C 305 285 325 300 325 325 C 325 350 305 365 280 365 H 224 Z"
        fill="#080D1A" stroke="#06B6D4" stroke-width="3" stroke-opacity="0.5" />

  <!-- Download Verification Arrow Badge at Bottom Right -->
  <g transform="translate(330, 330)">
    <circle cx="45" cy="45" r="45" fill="#0B1329" stroke="#10B981" stroke-width="5" filter="url(#subtleGlow)" />
    <!-- Down Arrow Icon -->
    <path d="M 45 22 V 54 M 32 44 L 45 57 L 58 44" fill="none" stroke="#10B981" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M 28 66 H 62" stroke="#34D399" stroke-width="4" stroke-linecap="round" />
  </g>
</svg>`;

const maskableSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="mBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0F172A" />
      <stop offset="50%" stop-color="#080D1A" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
    <linearGradient id="mbGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#34D399" />
      <stop offset="40%" stop-color="#10B981" />
      <stop offset="80%" stop-color="#06B6D4" />
      <stop offset="100%" stop-color="#0284C7" />
    </linearGradient>
  </defs>

  <!-- Full bleed background for Android maskable safe zone -->
  <rect width="512" height="512" fill="url(#mBgGrad)" />

  <!-- Scale inner 'B' to 75% for safe zone margins -->
  <g transform="translate(64, 64) scale(0.75)">
    <path d="M 160 110 H 280 C 335 110 375 145 375 195 C 375 228 355 252 325 264 C 365 278 390 310 390 350 C 390 405 345 442 280 442 H 160 Z"
          fill="url(#mbGrad)" />
    <path d="M 224 165 H 275 C 298 165 315 178 315 200 C 315 222 298 235 275 235 H 224 Z"
          fill="#080D1A" />
    <path d="M 224 285 H 280 C 305 285 325 300 325 325 C 325 350 305 365 280 365 H 224 Z"
          fill="#080D1A" />
  </g>
</svg>`;

async function run() {
  const publicDir = path.resolve('public');
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  // Write SVGs
  fs.writeFileSync(path.join(publicDir, 'icon.svg'), svgContent, 'utf8');
  console.log('Saved public/icon.svg');

  // Generate PNG 512
  await sharp(Buffer.from(svgContent))
    .resize(512, 512)
    .png()
    .toFile(path.join(publicDir, 'pwa-512x512.png'));
  console.log('Generated public/pwa-512x512.png');

  // Generate PNG 192
  await sharp(Buffer.from(svgContent))
    .resize(192, 192)
    .png()
    .toFile(path.join(publicDir, 'pwa-192x192.png'));
  console.log('Generated public/pwa-192x192.png');

  // Generate Apple Touch Icon 180
  await sharp(Buffer.from(svgContent))
    .resize(180, 180)
    .png()
    .toFile(path.join(publicDir, 'apple-touch-icon.png'));
  console.log('Generated public/apple-touch-icon.png');

  // Generate Maskable 512
  await sharp(Buffer.from(maskableSvg))
    .resize(512, 512)
    .png()
    .toFile(path.join(publicDir, 'pwa-maskable-512x512.png'));
  console.log('Generated public/pwa-maskable-512x512.png');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
