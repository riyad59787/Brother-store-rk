import dns from 'dns/promises';
import net from 'net';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { saveUploadedMedia } from './mediaStorage.ts';

export interface ExtractedVersionRecord {
  versionName: string;
  releaseDate: string | null;
  fileSize: string | null;
  fileSizeBytes: number | null;
  changelog: string | null;
  minimumRequirements: string | null;
}

export interface AutoAiExtractedAppDetails {
  sourceUrl: string;
  versionHistoryUrl: string | null;
  appName: string | null;
  packageName: string | null;
  iconUrl: string | null;
  shortDescription: string | null;
  fullDescription: string | null;
  features: string[];
  category: string | null;
  appType: 'app' | 'game';
  developerName: string | null;
  latestVersion: string | null;
  versionHistory: ExtractedVersionRecord[];
  fileSize: string | null;
  fileSizeMb: number | null;
  releaseDate: string | null;
  lastUpdatedDate: string | null;
  operatingSystem: string | null;
  minimumRequirements: string | null;
  screenshots: string[];
  changelog: string | null;
  missingFields: string[];
  aiModel: string;
  fetchedAt: string;
  notes: string[];
}

const MAX_HTML_BYTES = 2_500_000;
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 12_000;
const MAX_REDIRECTS = 3;

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata.google.internal',
  'metadata',
  '0.0.0.0',
]);

function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase();
  if (!clean) return true;

  if (net.isIPv4(clean)) {
    const parts = clean.split('.').map((n) => Number(n));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }

  if (net.isIPv6(clean)) {
    if (clean === '::1' || clean === '::') return true;
    if (clean.startsWith('fc') || clean.startsWith('fd')) return true;
    if (clean.startsWith('fe80:')) return true;
    if (clean.startsWith('ff')) return true;
    if (clean.startsWith('::ffff:')) {
      return isPrivateOrReservedIp(clean.slice('::ffff:'.length));
    }
    return false;
  }

  return true;
}

export async function validateSafePublicUrl(rawUrl: string): Promise<URL> {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    throw new Error('Please enter a valid app details page URL.');
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Invalid URL format. Please include https:// at the start.');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only http:// and https:// webpage URLs are supported.');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    throw new Error('Private or internal network addresses are not allowed.');
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new Error('Private or reserved IP addresses are not allowed.');
    }
    return parsed;
  }

  let addresses: Array<{ address: string }> = [];
  try {
    addresses = await dns.lookup(host, { all: true });
  } catch {
    throw new Error(`Could not resolve hostname "${host}". Please check the URL.`);
  }

  if (!addresses.length) {
    throw new Error(`Could not resolve hostname "${host}".`);
  }

  for (const addr of addresses) {
    if (isPrivateOrReservedIp(addr.address)) {
      throw new Error('Target URL resolves to a restricted network address.');
    }
  }

  return parsed;
}

async function readResponseWithLimit(
  res: Response,
  maxBytes: number
): Promise<Buffer> {
  const contentLen = Number(res.headers.get('content-length') || 0);
  if (contentLen > maxBytes) {
    throw new Error('Response is too large to process safely.');
  }
  const reader = res.body?.getReader();
  if (!reader) {
    const ab = await res.arrayBuffer();
    if (ab.byteLength > maxBytes) {
      throw new Error('Response is too large to process safely.');
    }
    return Buffer.from(ab);
  }

  const chunks: Buffer[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        try {
          await reader.cancel();
        } catch {}
        throw new Error('Response exceeded maximum allowed size.');
      }
      chunks.push(Buffer.from(value));
    }
  }
  return Buffer.concat(chunks);
}

async function safeFetchPublicResource(
  rawUrl: string,
  accept: string,
  maxBytes: number
): Promise<{ finalUrl: URL; res: Response; buffer: Buffer }> {
  let currentUrl = await validateSafePublicUrl(rawUrl);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    let res: Response;
    try {
      res = await fetch(currentUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (compatible; BrotherStoreRK-MetadataBot/1.0)',
          Accept: accept,
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
    } catch (err: any) {
      clearTimeout(timer);
      if (err?.name === 'AbortError') {
        throw new Error('Timed out while trying to reach that webpage.');
      }
      throw new Error(
        `Could not connect to "${currentUrl.hostname}". The site may be unreachable or blocking requests.`
      );
    }

    if (res.status >= 300 && res.status < 400) {
      clearTimeout(timer);
      const location = res.headers.get('location');
      if (!location) {
        throw new Error('Webpage returned an invalid redirect.');
      }
      const nextUrl = new URL(location, currentUrl).toString();
      currentUrl = await validateSafePublicUrl(nextUrl);
      continue;
    }

    try {
      if (!res.ok) {
        throw new Error(
          `The webpage returned HTTP ${res.status}. It may block automated access — please try another details page URL or enter details manually.`
        );
      }
      const buffer = await readResponseWithLimit(res, maxBytes);
      return { finalUrl: currentUrl, res, buffer };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Too many redirects while accessing the webpage.');
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    })
    .replace(/&#([0-9]+);/g, (_m, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    });
}

function resolveCandidateUrl(raw: string | undefined | null, base: URL): string | null {
  if (!raw) return null;
  const trimmed = decodeHtmlEntities(String(raw)).trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('javascript:')) {
    return null;
  }
  try {
    const resolved = new URL(trimmed, base);
    if (resolved.protocol !== 'https:' && resolved.protocol !== 'http:') return null;
    return resolved.toString();
  } catch {
    return null;
  }
}

function isLikelyBadImageUrl(url: string): boolean {
  const lower = url.toLowerCase();
  if (lower.endsWith('.svg') || lower.endsWith('.ico')) return true;
  const skipTokens = [
    'doubleclick',
    'googlesyndication',
    'adservice',
    'pixel',
    'tracker',
    'analytics',
    'badge',
    'flag/',
    'avatar',
    'sprite',
    '1x1',
    'spacer',
    'emoji',
    'favicon',
  ];
  return skipTokens.some((t) => lower.includes(t));
}

function looksLikeDownloadPageUrl(url: URL): boolean {
  const combined = `${url.hostname}${url.pathname}`.toLowerCase();
  if (
    /\.(apk|xapk|apks|zip|rar|7z|exe|msi|dmg|ipa|obb)$/i.test(url.pathname)
  ) {
    return true;
  }
  if (
    combined.includes('mediafire.com/file') ||
    combined.includes('drive.google.com/uc') ||
    combined.includes('mega.nz/file')
  ) {
    return true;
  }
  return false;
}

function parseFileSizeToMb(sizeText?: string | null): number | null {
  if (!sizeText) return null;
  const m = String(sizeText).match(/([\d.,]+)\s*(gb|mb|kb)/i);
  if (!m) return null;
  const num = parseFloat(m[1].replace(/,/g, ''));
  if (!Number.isFinite(num) || num <= 0) return null;
  const unit = m[2].toLowerCase();
  if (unit === 'gb') return Number((num * 1024).toFixed(1));
  if (unit === 'mb') return Number(num.toFixed(1));
  return Number((num / 1024).toFixed(2));
}

function parseFileSizeToBytes(sizeText?: string | null): number | null {
  const mb = parseFileSizeToMb(sizeText);
  if (!mb || mb <= 0) return null;
  return Math.round(mb * 1024 * 1024);
}

function extractMetaTags(html: string): Record<string, string> {
  const meta: Record<string, string> = {};
  const tagRegex = /<meta\s+[^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = tagRegex.exec(html)) !== null) {
    const tag = match[0];
    const propMatch = tag.match(/(?:property|name)=["']([^"']+)["']/i);
    const contentMatch = tag.match(/content=["']([^"']*)["']/i);
    if (propMatch && contentMatch) {
      const key = propMatch[1].toLowerCase().trim();
      const val = decodeHtmlEntities(contentMatch[1]).trim();
      if (val && !meta[key]) {
        meta[key] = val;
      }
    }
  }
  return meta;
}

function extractJsonLd(html: string): any[] {
  const results: any[] = [];
  const regex =
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    const raw = match[1].trim();
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        results.push(...parsed);
      } else if (parsed && Array.isArray(parsed['@graph'])) {
        results.push(...parsed['@graph']);
      } else if (parsed) {
        results.push(parsed);
      }
    } catch {
      // Skip malformed JSON-LD block
    }
  }
  return results;
}

function extractCleanMainText(html: string): string {
  let cleaned = html
    // Remove scripts, styles, comments, SVG, iframes, nav, footer, aside, header
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<aside[\s\S]*?<\/aside>/gi, ' ');

  // Prefer <main> or <article> content when available to avoid ads & sidebars
  const mainMatch =
    cleaned.match(/<main[^>]*>([\s\S]*?)<\/main>/i) ||
    cleaned.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
  if (mainMatch && mainMatch[1].replace(/<[^>]+>/g, ' ').trim().length > 250) {
    cleaned = mainMatch[1];
  }

  // Strip tags and collapse whitespace — do NOT keep href URLs so download links are never sent to AI
  cleaned = cleaned
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6]|section)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');

  cleaned = decodeHtmlEntities(cleaned)
    .replace(/\r/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    // Strip any stray direct download URLs from text before Gemini sees it
    .replace(/https?:\/\/[^\s]*\.(?:apk|xapk|apks|zip|rar|exe|msi|obb)(?:\?[^\s]*)?/gi, '[redacted-url]')
    .replace(/https?:\/\/(?:www\.)?(?:mediafire|mega\.nz|drive\.google)\.com\/[^\s]*/gi, '[redacted-url]')
    .trim();

  return cleaned.slice(0, 18_000);
}

function extractCandidateImages(
  html: string,
  base: URL,
  meta: Record<string, string>,
  jsonLdApps: any[]
): { icons: string[]; screenshots: string[] } {
  const iconSet = new Set<string>();
  const shotSet = new Set<string>();

  // 1. JSON-LD images & screenshots
  for (const node of jsonLdApps) {
    const img = node?.image;
    if (typeof img === 'string') {
      const r = resolveCandidateUrl(img, base);
      if (r && !isLikelyBadImageUrl(r)) iconSet.add(r);
    } else if (img?.url) {
      const r = resolveCandidateUrl(img.url, base);
      if (r && !isLikelyBadImageUrl(r)) iconSet.add(r);
    }
    const shots = Array.isArray(node?.screenshot)
      ? node.screenshot
      : node?.screenshot
      ? [node.screenshot]
      : [];
    for (const s of shots) {
      const raw = typeof s === 'string' ? s : s?.url || s?.contentUrl;
      const r = resolveCandidateUrl(raw, base);
      if (r && !isLikelyBadImageUrl(r)) shotSet.add(r);
    }
  }

  // 2. Apple touch / shortcut icons & OG image
  const linkRegex = /<link\s+[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = linkRegex.exec(html)) !== null) {
    const tag = m[0];
    if (/rel=["'][^"']*(?:apple-touch-icon|icon)[^"']*["']/i.test(tag)) {
      const hrefMatch = tag.match(/href=["']([^"']+)["']/i);
      const r = resolveCandidateUrl(hrefMatch?.[1], base);
      if (r && !isLikelyBadImageUrl(r)) iconSet.add(r);
    }
  }

  const ogImage = resolveCandidateUrl(meta['og:image'] || meta['twitter:image'], base);
  if (ogImage && !isLikelyBadImageUrl(ogImage)) {
    iconSet.add(ogImage);
  }

  // 3. Body images (prefer screenshot / icon keywords in src or alt)
  const imgRegex = /<img\s+[^>]*>/gi;
  while ((m = imgRegex.exec(html)) !== null) {
    const tag = m[0];
    const srcMatch =
      tag.match(/data-src=["']([^"']+)["']/i) ||
      tag.match(/data-original=["']([^"']+)["']/i) ||
      tag.match(/src=["']([^"']+)["']/i);
    const altMatch = tag.match(/alt=["']([^"']*)["']/i);
    const rawSrc = srcMatch?.[1];
    const r = resolveCandidateUrl(rawSrc, base);
    if (!r || isLikelyBadImageUrl(r)) continue;

    const hint = `${r} ${altMatch?.[1] || ''}`.toLowerCase();
    if (hint.includes('icon') || hint.includes('logo')) {
      if (iconSet.size < 6) iconSet.add(r);
    } else if (
      hint.includes('screenshot') ||
      hint.includes('screen') ||
      hint.includes('preview') ||
      hint.includes('gallery') ||
      hint.includes('play-lh.googleusercontent.com') ||
      hint.includes('image.winudf.com') ||
      hint.includes('cdn') ||
      shotSet.size < 10
    ) {
      if (shotSet.size < 12) shotSet.add(r);
    }
  }

  return {
    icons: Array.from(iconSet).slice(0, 6),
    screenshots: Array.from(shotSet).slice(0, 10),
  };
}

function findVersionHistoryLink(html: string, base: URL): string | null {
  const anchorRegex = /<a\s+[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = anchorRegex.exec(html)) !== null) {
    const rawHref = m[1];
    const text = m[2].replace(/<[^>]+>/g, ' ').trim().toLowerCase();
    const resolved = resolveCandidateUrl(rawHref, base);
    if (!resolved) continue;
    let parsed: URL;
    try {
      parsed = new URL(resolved);
    } catch {
      continue;
    }
    // Same origin only and never follow direct download files
    if (parsed.origin !== base.origin) continue;
    if (parsed.pathname === base.pathname) continue;
    if (looksLikeDownloadPageUrl(parsed)) continue;

    const pathLower = parsed.pathname.toLowerCase();
    const isVersionLink =
      pathLower.includes('/versions') ||
      pathLower.includes('old-versions') ||
      pathLower.includes('version-history') ||
      pathLower.includes('/changelog') ||
      pathLower.includes('/releases') ||
      /\b(older versions?|version history|all versions|previous versions?)\b/.test(
        text
      );

    if (isVersionLink) {
      return parsed.toString();
    }
  }
  return null;
}

function resolveGeminiClient(): { ai: GoogleGenAI; model: string } {
  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
  if (!apiKey || !apiKey.trim() || apiKey.trim() === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets to use Auto AI App Builder.'
    );
  }
  const ai = new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return { ai, model: 'gemini-helium' };
}

function extractPackageNameHint(url: URL, html: string, jsonLdApps: any[]): string | null {
  // Check Google Play / APKPure / APKMirror style query or path
  const idParam = url.searchParams.get('id');
  if (idParam && /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/.test(idParam)) {
    return idParam;
  }
  for (const node of jsonLdApps) {
    const pkg = node?.identifier || node?.softwarePackageName;
    if (typeof pkg === 'string' && /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/.test(pkg)) {
      return pkg;
    }
  }
  const pathMatch = url.pathname.match(/\/([a-z][a-z0-9_]*(?:\.[a-z0-9_]+){2,})(?:\/|$)/i);
  if (pathMatch) return pathMatch[1];

  const htmlPkgMatch = html.match(
    /(?:package\s*name|id=)["'\s:<>]*([a-z][a-z0-9_]*(?:\.[a-z0-9_]+){2,})/i
  );
  if (htmlPkgMatch && !htmlPkgMatch[1].startsWith('www.')) {
    return htmlPkgMatch[1];
  }
  return null;
}

function getInteractionText(interaction: any): string {
  if (typeof interaction?.output_text === 'string' && interaction.output_text.trim()) {
    return interaction.output_text.trim();
  }
  if (Array.isArray(interaction?.outputs)) {
    for (const out of interaction.outputs) {
      if (out?.type === 'text' && typeof out.text === 'string' && out.text.trim()) {
        return out.text.trim();
      }
      if (Array.isArray(out?.content)) {
        for (const c of out.content) {
          if (typeof c?.text === 'string' && c.text.trim()) {
            return c.text.trim();
          }
        }
      }
    }
  }
  return '';
}

function parseJsonSafe(rawText: string): any {
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch) {
      return JSON.parse(fenceMatch[1].trim());
    }
    const braceStart = trimmed.indexOf('{');
    const braceEnd = trimmed.lastIndexOf('}');
    if (braceStart >= 0 && braceEnd > braceStart) {
      return JSON.parse(trimmed.slice(braceStart, braceEnd + 1));
    }
    throw new Error('AI response could not be parsed as valid JSON.');
  }
}

export async function extractAppDetailsWithAi(
  rawUrl: string
): Promise<AutoAiExtractedAppDetails> {
  const parsedInput = await validateSafePublicUrl(rawUrl);

  if (looksLikeDownloadPageUrl(parsedInput)) {
    throw new Error(
      'That looks like a direct file or download link, not an app details page URL. Please provide the app information page URL (the download link is entered manually).'
    );
  }

  // 1. Fetch main app details page safely
  const mainFetch = await safeFetchPublicResource(
    parsedInput.toString(),
    'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    MAX_HTML_BYTES
  );
  const contentType = (mainFetch.res.headers.get('content-type') || '').toLowerCase();
  if (
    contentType &&
    !contentType.includes('text/html') &&
    !contentType.includes('application/xhtml') &&
    !contentType.includes('text/plain')
  ) {
    throw new Error(
      `Unsupported content type (${contentType}). Please provide an HTML app details page URL.`
    );
  }

  const html = mainFetch.buffer.toString('utf8');
  const meta = extractMetaTags(html);
  const jsonLdAll = extractJsonLd(html);
  const jsonLdApps = jsonLdAll.filter((n) => {
    const t = String(n?.['@type'] || '').toLowerCase();
    return (
      t.includes('softwareapplication') ||
      t.includes('mobileapplication') ||
      t.includes('webapplication') ||
      t.includes('videogame') ||
      t.includes('game')
    );
  });

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const pageTitle = titleMatch
    ? decodeHtmlEntities(titleMatch[1].replace(/\s+/g, ' ')).trim()
    : '';
  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const pageH1 = h1Match
    ? decodeHtmlEntities(h1Match[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')).trim()
    : '';

  const mainText = extractCleanMainText(html);
  if (mainText.length < 120 && jsonLdApps.length === 0 && !meta['og:description']) {
    throw new Error(
      'This webpage does not contain enough readable app details (it may require JavaScript rendering or block automated access). Try another details page URL or enter details manually.'
    );
  }

  const candidateImages = extractCandidateImages(
    html,
    mainFetch.finalUrl,
    meta,
    jsonLdApps.length ? jsonLdApps : jsonLdAll
  );
  const packageHint = extractPackageNameHint(mainFetch.finalUrl, html, jsonLdApps);

  // 2. Optionally fetch 1 accessible same-origin version history page
  const notes: string[] = [];
  let versionHistoryUrl: string | null = null;
  let versionHistoryText = '';
  const discoveredVersionUrl = findVersionHistoryLink(html, mainFetch.finalUrl);
  if (discoveredVersionUrl) {
    try {
      const verFetch = await safeFetchPublicResource(
        discoveredVersionUrl,
        'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
        1_500_000
      );
      versionHistoryUrl = verFetch.finalUrl.toString();
      versionHistoryText = extractCleanMainText(verFetch.buffer.toString('utf8')).slice(
        0,
        10_000
      );
      notes.push('Checked linked version history page on the same domain.');
    } catch {
      notes.push('Linked version history page could not be accessed automatically.');
    }
  }

  // 3. Call Gemini AI via Interactions API to strictly extract & organize facts ONLY
  const { ai, model } = resolveGeminiClient();

  const structuredSchema = {
    type: 'object',
    properties: {
      appName: { type: ['string', 'null'] },
      packageName: { type: ['string', 'null'] },
      category: { type: ['string', 'null'] },
      appType: { type: 'string', enum: ['app', 'game'] },
      developerName: { type: ['string', 'null'] },
      shortDescription: { type: ['string', 'null'] },
      fullDescription: { type: ['string', 'null'] },
      features: { type: 'array', items: { type: 'string' } },
      latestVersion: { type: ['string', 'null'] },
      fileSize: { type: ['string', 'null'] },
      releaseDate: { type: ['string', 'null'] },
      lastUpdatedDate: { type: ['string', 'null'] },
      operatingSystem: { type: ['string', 'null'] },
      minimumRequirements: { type: ['string', 'null'] },
      changelog: { type: ['string', 'null'] },
      versionHistory: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            versionName: { type: 'string' },
            releaseDate: { type: ['string', 'null'] },
            fileSize: { type: ['string', 'null'] },
            changelog: { type: ['string', 'null'] },
            minimumRequirements: { type: ['string', 'null'] },
          },
          required: ['versionName'],
        },
      },
      selectedIconUrl: { type: ['string', 'null'] },
      selectedScreenshotUrls: { type: 'array', items: { type: 'string' } },
    },
    required: ['appType', 'features', 'versionHistory', 'selectedScreenshotUrls'],
  };

  const promptPayload = {
    sourcePageUrl: mainFetch.finalUrl.toString(),
    pageTitle,
    pageH1,
    meta: {
      ogTitle: meta['og:title'] || null,
      ogDescription: meta['og:description'] || null,
      description: meta['description'] || null,
      author: meta['author'] || null,
    },
    packageNameHint: packageHint,
    jsonLdSoftwareData: (jsonLdApps.length ? jsonLdApps : jsonLdAll).slice(0, 3),
    candidateIconUrls: candidateImages.icons,
    candidateScreenshotUrls: candidateImages.screenshots,
    mainPageText: mainText,
    versionHistoryPageText: versionHistoryText || null,
  };

  const interaction = await ai.interactions.create({
    model,
    store: false,
    system_instruction: `You are a strict factual metadata extraction engine for Brother Store RK.
Your job is to extract structured details about ONLY the single main app featured on the provided details page.
CRITICAL RULES:
1. Extract ONLY facts belonging to the main app. Completely ignore advertisements, recommended/similar/related apps, comments, login prompts, and site navigation menus.
2. NEVER invent, guess, or fabricate missing information. If a field is NOT explicitly present in the provided data, return null (or [] for arrays).
3. Write a clear, original, helpful shortDescription (1 sentence, <= 160 chars) and fullDescription (2-4 crisp paragraphs) based ONLY on the collected facts. Do NOT copy marketing fluff or unrelated site boilerplate.
4. NEVER output, copy, invent, or include any download links or URLs in any text field.
5. For selectedIconUrl and selectedScreenshotUrls, ONLY pick URLs from candidateIconUrls and candidateScreenshotUrls. Never invent image URLs.
6. For versionHistory, extract every real version entry explicitly present in mainPageText or versionHistoryPageText (most recent first, max 25). Omit duplicates and never invent version numbers or dates.`,
    input: `Extract structured app details JSON from this app details webpage data:\n${JSON.stringify(
      promptPayload
    )}`,
    response_format: structuredSchema,
  });

  const rawAiText = getInteractionText(interaction);
  if (!rawAiText) {
    throw new Error('Gemini AI returned an empty response. Please try again.');
  }

  const parsedAi = parseJsonSafe(rawAiText);

  // Filter selected image URLs strictly against the candidate URLs fetched from the page
  const allowedIcons = new Set(candidateImages.icons);
  const allowedShots = new Set(candidateImages.screenshots);

  const chosenIcon =
    typeof parsedAi.selectedIconUrl === 'string' &&
    allowedIcons.has(parsedAi.selectedIconUrl)
      ? parsedAi.selectedIconUrl
      : candidateImages.icons[0] || null;

  const chosenShots: string[] = [];
  if (Array.isArray(parsedAi.selectedScreenshotUrls)) {
    for (const s of parsedAi.selectedScreenshotUrls) {
      if (typeof s === 'string' && allowedShots.has(s) && !chosenShots.includes(s)) {
        chosenShots.push(s);
      }
    }
  }
  if (!chosenShots.length && candidateImages.screenshots.length > 0) {
    chosenShots.push(
      ...candidateImages.screenshots.filter((s) => s !== chosenIcon).slice(0, 8)
    );
  }

  const cleanStr = (v: any): string | null => {
    if (typeof v !== 'string') return null;
    const t = v
      .trim()
      .replace(/https?:\/\/[^\s]*\.(?:apk|xapk|apks|zip|rar|exe|msi|obb)(?:\?[^\s]*)?/gi, '')
      .replace(/https?:\/\/(?:www\.)?(?:mediafire|mega\.nz|drive\.google)\.com\/[^\s]*/gi, '')
      .trim();
    return t ? t : null;
  };

  const versionHistory: ExtractedVersionRecord[] = [];
  const seenVersions = new Set<string>();
  if (Array.isArray(parsedAi.versionHistory)) {
    for (const row of parsedAi.versionHistory.slice(0, 25)) {
      const vName = cleanStr(row?.versionName);
      if (!vName) continue;
      const key = vName.toLowerCase();
      if (seenVersions.has(key)) continue;
      seenVersions.add(key);
      const sz = cleanStr(row?.fileSize);
      versionHistory.push({
        versionName: vName.slice(0, 60),
        releaseDate: cleanStr(row?.releaseDate),
        fileSize: sz,
        fileSizeBytes: parseFileSizeToBytes(sz),
        changelog: cleanStr(row?.changelog),
        minimumRequirements: cleanStr(row?.minimumRequirements),
      });
    }
  }

  const fileSize = cleanStr(parsedAi.fileSize);
  const result: AutoAiExtractedAppDetails = {
    sourceUrl: mainFetch.finalUrl.toString(),
    versionHistoryUrl,
    appName: cleanStr(parsedAi.appName),
    packageName: cleanStr(parsedAi.packageName) || packageHint || null,
    iconUrl: chosenIcon,
    shortDescription: cleanStr(parsedAi.shortDescription),
    fullDescription: cleanStr(parsedAi.fullDescription),
    features: Array.isArray(parsedAi.features)
      ? parsedAi.features
          .map((f: any) => cleanStr(f))
          .filter((f: string | null): f is string => Boolean(f))
          .slice(0, 20)
      : [],
    category: cleanStr(parsedAi.category),
    appType: parsedAi.appType === 'game' ? 'game' : 'app',
    developerName: cleanStr(parsedAi.developerName),
    latestVersion:
      cleanStr(parsedAi.latestVersion) || versionHistory[0]?.versionName || null,
    versionHistory,
    fileSize,
    fileSizeMb: parseFileSizeToMb(fileSize),
    releaseDate: cleanStr(parsedAi.releaseDate),
    lastUpdatedDate: cleanStr(parsedAi.lastUpdatedDate),
    operatingSystem: cleanStr(parsedAi.operatingSystem),
    minimumRequirements: cleanStr(parsedAi.minimumRequirements),
    screenshots: chosenShots,
    changelog: cleanStr(parsedAi.changelog),
    missingFields: [],
    aiModel: model,
    fetchedAt: new Date().toISOString(),
    notes,
  };

  // Record missing fields honestly so admin knows what to fill manually
  const missingChecks: Array<[string, any]> = [
    ['App Name', result.appName],
    ['App Icon', result.iconUrl],
    ['Short Description', result.shortDescription],
    ['Full Description', result.fullDescription],
    ['Features', result.features.length > 0],
    ['Category', result.category],
    ['Developer Name', result.developerName],
    ['Latest Version', result.latestVersion],
    ['Version History', result.versionHistory.length > 0],
    ['File Size', result.fileSize],
    ['Release Date', result.releaseDate],
    ['Last Updated Date', result.lastUpdatedDate],
    ['Operating System', result.operatingSystem],
    ['Minimum Requirements', result.minimumRequirements],
    ['Screenshots', result.screenshots.length > 0],
    ['Changelog', result.changelog],
    ['Package Name', result.packageName],
  ];
  result.missingFields = missingChecks
    .filter(([, val]) => !val)
    .map(([label]) => label);

  return result;
}

export async function importExternalImageToPersistentStorage(
  rawImageUrl: string,
  createdBy = 'admin@brother.store'
) {
  const { finalUrl, res, buffer } = await safeFetchPublicResource(
    rawImageUrl,
    'image/png,image/jpeg,image/webp,image/gif,image/*;q=0.8',
    MAX_IMAGE_BYTES
  );

  const mimeType = (res.headers.get('content-type') || 'image/jpeg')
    .split(';')[0]
    .trim()
    .toLowerCase();

  if (!mimeType.startsWith('image/')) {
    throw new Error('The URL did not return a valid image file.');
  }

  const extMap: Record<string, string> = {
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/webp': '.webp',
    'image/gif': '.gif',
  };
  const fallbackExt = extMap[mimeType] || '.jpg';
  const baseName = path.basename(finalUrl.pathname) || `imported-image${fallbackExt}`;
  const cleanName = path.extname(baseName)
    ? baseName
    : `${baseName}${fallbackExt}`;
  const dataBase64 = `data:${mimeType};base64,${buffer.toString('base64')}`;

  return saveUploadedMedia({
    filename: cleanName,
    dataBase64,
    mediaType: 'image',
    createdBy,
  });
}
