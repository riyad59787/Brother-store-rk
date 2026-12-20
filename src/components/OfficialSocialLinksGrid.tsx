import React, { useState } from 'react';
import { Copy, Check, ExternalLink } from 'lucide-react';
import adminBlackGamerImg from '../assets/images/admin_black_gamer_avatar_1796462197441.jpg';
import brotherRunningGroupImg from '../assets/images/brother_running_group_avatar_1796462197457.jpg';

export type SocialRole = 'admin' | 'channel';
export type SocialPlatform =
  | 'youtube'
  | 'facebook'
  | 'tiktok'
  | 'pinterest'
  | 'instagram'
  | 'twitter'
  | 'discord'
  | 'github'
  | 'whatsapp'
  | 'imo'
  | 'telegram';

export interface OfficialSocialEntry {
  id: string;
  platform: SocialPlatform;
  name: string;
  handleOrLabel: string;
  role: SocialRole;
  roleLabelBn: string;
  roleLabelEn: string;
  href: string;
  copyValue?: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
}

export const ADMIN_AVATAR_SRC = adminBlackGamerImg;
export const CHANNEL_AVATAR_SRC = brotherRunningGroupImg;

export const OFFICIAL_SOCIAL_LINKS: OfficialSocialEntry[] = [
  {
    id: 'youtube-admin',
    platform: 'youtube',
    name: 'YouTube',
    handleOrLabel: '@black.gmr111',
    role: 'admin',
    roleLabelBn: 'অ্যাডমিন',
    roleLabelEn: 'Admin',
    href: 'https://youtube.com/@black.gmr111?si=uAN7E_RgdOQPVczn',
    accentBg: 'bg-red-600/15 hover:bg-red-600/25',
    accentBorder: 'border-red-500/35 hover:border-red-400/60',
    accentText: 'text-red-400',
  },
  {
    id: 'telegram-channel',
    platform: 'telegram',
    name: 'Telegram Channel',
    handleOrLabel: 't.me/brother59787',
    role: 'channel',
    roleLabelBn: 'চ্যানেল',
    roleLabelEn: 'Channel',
    href: 'https://t.me/brother59787',
    accentBg: 'bg-sky-500/15 hover:bg-sky-500/25',
    accentBorder: 'border-sky-500/35 hover:border-sky-400/60',
    accentText: 'text-sky-400',
  },
  {
    id: 'telegram-admin',
    platform: 'telegram',
    name: 'Telegram',
    handleOrLabel: 't.me/riyad59787',
    role: 'admin',
    roleLabelBn: 'অ্যাডমিন',
    roleLabelEn: 'Admin',
    href: 'https://t.me/riyad59787',
    accentBg: 'bg-cyan-500/15 hover:bg-cyan-500/25',
    accentBorder: 'border-cyan-500/35 hover:border-cyan-400/60',
    accentText: 'text-cyan-400',
  },
  {
    id: 'facebook-page',
    platform: 'facebook',
    name: 'Facebook Page',
    handleOrLabel: 'brother59787',
    role: 'channel',
    roleLabelBn: 'পেইজ / চ্যানেল',
    roleLabelEn: 'Page',
    href: 'https://www.facebook.com/brother59787',
    accentBg: 'bg-blue-600/15 hover:bg-blue-600/25',
    accentBorder: 'border-blue-500/35 hover:border-blue-400/60',
    accentText: 'text-blue-400',
  },
  {
    id: 'facebook-admin',
    platform: 'facebook',
    name: 'Facebook',
    handleOrLabel: 'riyad59701',
    role: 'admin',
    roleLabelBn: 'অ্যাডমিন',
    roleLabelEn: 'Admin',
    href: 'https://www.facebook.com/riyad59701',
    accentBg: 'bg-blue-500/15 hover:bg-blue-500/25',
    accentBorder: 'border-blue-400/35 hover:border-blue-300/60',
    accentText: 'text-blue-300',
  },
  {
    id: 'whatsapp-main',
    platform: 'whatsapp',
    name: 'WhatsApp',
    handleOrLabel: '01746006650',
    role: 'channel',
    roleLabelBn: 'চ্যানেল / মেইন',
    roleLabelEn: 'Main',
    href: 'https://wa.me/8801746006650',
    copyValue: '01746006650',
    accentBg: 'bg-emerald-500/15 hover:bg-emerald-500/25',
    accentBorder: 'border-emerald-500/35 hover:border-emerald-400/60',
    accentText: 'text-emerald-400',
  },
  {
    id: 'whatsapp-admin',
    platform: 'whatsapp',
    name: 'WhatsApp',
    handleOrLabel: '01320492275',
    role: 'admin',
    roleLabelBn: 'অ্যাডমিন',
    roleLabelEn: 'Admin',
    href: 'https://wa.me/8801320492275',
    copyValue: '01320492275',
    accentBg: 'bg-green-500/15 hover:bg-green-500/25',
    accentBorder: 'border-green-500/35 hover:border-green-400/60',
    accentText: 'text-green-400',
  },
  {
    id: 'imo-main',
    platform: 'imo',
    name: 'IMO',
    handleOrLabel: '01746006650',
    role: 'channel',
    roleLabelBn: 'চ্যানেল / মেইন',
    roleLabelEn: 'Main',
    href: 'tel:+8801746006650',
    copyValue: '01746006650',
    accentBg: 'bg-teal-500/15 hover:bg-teal-500/25',
    accentBorder: 'border-teal-500/35 hover:border-teal-400/60',
    accentText: 'text-teal-400',
  },
  {
    id: 'imo-admin',
    platform: 'imo',
    name: 'IMO',
    handleOrLabel: '01320492275',
    role: 'admin',
    roleLabelBn: 'অ্যাডমিন',
    roleLabelEn: 'Admin',
    href: 'tel:+8801320492275',
    copyValue: '01320492275',
    accentBg: 'bg-cyan-600/15 hover:bg-cyan-600/25',
    accentBorder: 'border-cyan-400/35 hover:border-cyan-300/60',
    accentText: 'text-cyan-300',
  },
  {
    id: 'instagram-main',
    platform: 'instagram',
    name: 'Instagram',
    handleOrLabel: '@brother59787',
    role: 'channel',
    roleLabelBn: 'ওয়েবসাইট পেজ',
    roleLabelEn: 'Website ID',
    href: 'http://instagram.com/brother59787',
    accentBg: 'bg-pink-500/15 hover:bg-pink-500/25',
    accentBorder: 'border-pink-500/35 hover:border-pink-400/60',
    accentText: 'text-pink-400',
  },
  {
    id: 'instagram-admin',
    platform: 'instagram',
    name: 'Instagram',
    handleOrLabel: '@black.gmr111',
    role: 'admin',
    roleLabelBn: 'অ্যাডমিন',
    roleLabelEn: 'Admin',
    href: 'http://instagram.com/black.gmr111',
    accentBg: 'bg-fuchsia-500/15 hover:bg-fuchsia-500/25',
    accentBorder: 'border-fuchsia-500/35 hover:border-fuchsia-400/60',
    accentText: 'text-fuchsia-400',
  },
  {
    id: 'tiktok-admin',
    platform: 'tiktok',
    name: 'TikTok',
    handleOrLabel: '@black.gmr111',
    role: 'admin',
    roleLabelBn: 'অ্যাডমিন',
    roleLabelEn: 'Admin',
    href: 'http://tiktok.com/@black.gmr111',
    accentBg: 'bg-rose-500/15 hover:bg-rose-500/25',
    accentBorder: 'border-rose-500/35 hover:border-rose-400/60',
    accentText: 'text-rose-300',
  },
  {
    id: 'pinterest-admin',
    platform: 'pinterest',
    name: 'Pinterest',
    handleOrLabel: 'black_gmr111',
    role: 'admin',
    roleLabelBn: 'অ্যাডমিন',
    roleLabelEn: 'Admin',
    href: 'https://www.pinterest.com/black_gmr111/?fbclid=IwY2xjawVhIsRleHRuA2FlbQIxMABwZG9mBWJyaWQRMWJxMTZjUGVwWEhhNXRWbXJzcnRjBmFwcF9pZBAyMjIwMzkxNzg4MjAwODkyAAEfiDhNVaClQCra4inM3ZwsSVmeSxef3him-M8yXzcM7jgutkOvfwVriWIIZkU_aem_ehv8a45cRVBn8tod41gPAw',
    accentBg: 'bg-red-500/15 hover:bg-red-500/25',
    accentBorder: 'border-red-400/35 hover:border-red-300/60',
    accentText: 'text-red-300',
  },
  {
    id: 'twitter-admin',
    platform: 'twitter',
    name: 'Twitter [X]',
    handleOrLabel: '@riyad59787',
    role: 'admin',
    roleLabelBn: 'অ্যাডমিন',
    roleLabelEn: 'Admin',
    href: 'https://x.com/riyad59787',
    accentBg: 'bg-slate-500/20 hover:bg-slate-500/30',
    accentBorder: 'border-slate-500/40 hover:border-slate-300/60',
    accentText: 'text-slate-200',
  },
  {
    id: 'discord-admin',
    platform: 'discord',
    name: 'Discord',
    handleOrLabel: 'Discord Profile',
    role: 'admin',
    roleLabelBn: 'অ্যাডমিন',
    roleLabelEn: 'Admin',
    href: 'https://discord.com/users/1383807297872068633',
    accentBg: 'bg-indigo-500/15 hover:bg-indigo-500/25',
    accentBorder: 'border-indigo-500/35 hover:border-indigo-400/60',
    accentText: 'text-indigo-300',
  },
  {
    id: 'github-admin',
    platform: 'github',
    name: 'GitHub',
    handleOrLabel: 'riyad59787',
    role: 'admin',
    roleLabelBn: 'অ্যাডমিন',
    roleLabelEn: 'Admin',
    href: 'https://github.com/riyad59787',
    accentBg: 'bg-slate-600/20 hover:bg-slate-600/30',
    accentBorder: 'border-slate-500/40 hover:border-slate-400/60',
    accentText: 'text-slate-200',
  },
];

export const PlatformIcon: React.FC<{ platform: SocialPlatform; className?: string }> = ({
  platform,
  className = 'w-4 h-4',
}) => {
  switch (platform) {
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
        </svg>
      );
    case 'pinterest':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738a.36.36 0 0 1 .083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.631-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12.017 24c6.624 0 11.99-5.367 11.99-11.988C24.007 5.367 18.641 0 12.017 0z" />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
        </svg>
      );
    case 'twitter':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'discord':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189z" />
        </svg>
      );
    case 'github':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.906-.125-.453-.141-1.031-.344-1.766-.656-3.094-1.344-5.109-4.484-5.266-4.688-.156-.203-1.266-1.688-1.266-3.219 0-1.531.797-2.281 1.078-2.594.281-.313.609-.391.813-.391s.406 0 .578.016c.188.016.438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.141.328-.297.5-.156.172-.328.391-.469.516-.156.156-.328.328-.141.641.188.313.844 1.391 1.813 2.25 1.25 1.109 2.297 1.453 2.609 1.609.313.156.484.125.672-.078.188-.203.781-.906.984-1.219.203-.313.406-.266.688-.156.281.109 1.797.844 2.109 1 .313.156.516.234.594.359.078.125.078.734-.172 1.438z" />
        </svg>
      );
    case 'imo':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M12 2C6.48 2 2 6.02 2 10.98c0 2.75 1.38 5.21 3.55 6.84-.14 1.06-.61 2.55-1.36 3.74-.14.23.08.51.34.43 1.74-.54 3.63-1.45 4.7-2.09.88.24 1.81.37 2.77.37 5.52 0 10-4.02 10-8.98S17.52 2 12 2zm-3.85 12.2H6.5V9.35h1.65v4.85zm6.15 0h-1.6v-2.85c0-.6-.35-.95-.85-.95s-.9.38-.9.95v2.85H9.35V9.35h1.55v.68c.37-.48.92-.78 1.56-.78 1.09 0 1.84.78 1.84 2.08v2.87zm3.4-.95c-.62.94-1.92 1.15-2.82.48-.89-.67-1.03-1.96-.33-2.86.67-.87 1.92-1.05 2.79-.41.88.65 1.02 1.89.36 2.79z" />
        </svg>
      );
    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
        </svg>
      );
  }
};

export const RoleBracketBadge: React.FC<{
  role: SocialRole;
  labelBn: string;
  compact?: boolean;
}> = ({ role, labelBn, compact = false }) => {
  const isAdmin = role === 'admin';
  const avatar = isAdmin ? ADMIN_AVATAR_SRC : CHANNEL_AVATAR_SRC;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 shrink-0 ${
        isAdmin
          ? 'bg-amber-500/15 border-amber-400/45 text-amber-200'
          : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
      }`}
    >
      <span className="text-[10px] font-bold opacity-75">(</span>
      <img
        src={avatar}
        alt={isAdmin ? 'black.gamer111 Admin' : 'Brother Running Group'}
        referrerPolicy="no-referrer"
        className={`rounded-full object-cover border shrink-0 ${
          isAdmin ? 'border-amber-300' : 'border-emerald-300'
        } ${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'}`}
      />
      <span
        className={`font-brand-casual font-bold tracking-wide leading-none ${
          compact ? 'text-[9.5px]' : 'text-[10.5px]'
        } ${isAdmin ? 'text-amber-200' : 'text-emerald-200'}`}
      >
        {labelBn}
      </span>
      <span className="text-[10px] font-bold opacity-75">)</span>
    </span>
  );
};

interface OfficialSocialLinksGridProps {
  compact?: boolean;
  filterRole?: 'all' | 'admin' | 'channel';
  isDark?: boolean;
}

export const OfficialSocialLinksGrid: React.FC<OfficialSocialLinksGridProps> = ({
  compact = false,
  filterRole = 'all',
  isDark = true,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<'all' | 'admin' | 'channel'>(filterRole);

  const filteredLinks = OFFICIAL_SOCIAL_LINKS.filter((item) =>
    activeFilter === 'all' ? true : item.role === activeFilter
  );

  const handleCopy = (e: React.MouseEvent, id: string, value: string) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard?.writeText(value);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-3">
      {/* Filter Header */}
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex items-center -space-x-2">
              <img
                src={ADMIN_AVATAR_SRC}
                alt="black.gamer111 Admin"
                className="w-7 h-7 rounded-full object-cover border-2 border-amber-400 shadow-sm"
              />
              <img
                src={CHANNEL_AVATAR_SRC}
                alt="Brother Running Group"
                className="w-7 h-7 rounded-full object-cover border-2 border-emerald-400 shadow-sm"
              />
            </div>
            <span className="text-xs font-bold text-slate-300">
              অ্যাডমিন ও অফিশিয়াল চ্যানেল কানেক্ট
            </span>
          </div>

          <div className="inline-flex rounded-xl p-0.5 border border-slate-700/60 bg-slate-900/60 text-[11px] font-bold">
            {[
              { id: 'all', label: `সব (${OFFICIAL_SOCIAL_LINKS.length})` },
              { id: 'channel', label: 'চ্যানেল / পেজ' },
              { id: 'admin', label: 'অ্যাডমিন' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id as any)}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  activeFilter === tab.id
                    ? 'bg-emerald-500 text-slate-950 font-extrabold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Grid of Social Cards */}
      <div
        className={`grid gap-2 ${
          compact
            ? 'grid-cols-1 sm:grid-cols-2'
            : 'grid-cols-1 sm:grid-cols-2'
        }`}
      >
        {filteredLinks.map((item) => (
          <a
            key={item.id}
            href={item.href}
            target={item.href.startsWith('tel:') ? undefined : '_blank'}
            rel={item.href.startsWith('tel:') ? undefined : 'noopener noreferrer'}
            className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-all ${item.accentBg} ${item.accentBorder} ${
              isDark ? 'text-slate-100' : 'text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-slate-950/60 border border-white/10 ${item.accentText}`}
              >
                <PlatformIcon platform={item.platform} className="w-4 h-4" />
              </span>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-bold leading-tight">
                    {item.name}
                  </span>
                  <RoleBracketBadge
                    role={item.role}
                    labelBn={item.roleLabelBn}
                    compact
                  />
                </div>
                <div className="text-[10.5px] font-mono text-slate-400 truncate mt-0.5">
                  {item.handleOrLabel}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {item.copyValue && (
                <button
                  type="button"
                  onClick={(e) => handleCopy(e, item.id, item.copyValue!)}
                  title={`Copy ${item.copyValue}`}
                  className="p-1.5 rounded-lg bg-slate-900/70 hover:bg-slate-800 text-slate-300 hover:text-emerald-300 border border-white/10 transition-colors cursor-pointer"
                >
                  {copiedId === item.id ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              )}
              <ExternalLink className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
            </div>
          </a>
        ))}
      </div>
    </div>
  );
};
