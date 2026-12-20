import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import {
  GoogleGenAI,
  ThinkingLevel,
  Modality,
  LiveServerMessage,
} from '@google/genai';
import { getCatalogStore } from './gitJsonStore.ts';

export type GeminiChatMode = 'hydrogen' | 'thinking' | 'fast';

export interface AiChatHistoryMessage {
  role: 'user' | 'model';
  text: string;
}

export interface SuggestedAppItem {
  id: number;
  slug: string;
  name: string;
  nameBn: string | null;
  packageName: string;
  iconUrl: string | null;
  versionName: string;
  fileSize: number;
  packageFormat: 'apk' | 'xapk_split';
  isGame: boolean;
  rating: number;
}

export interface GroundingSourceItem {
  title: string;
  uri: string;
}

export interface AiAgentResponse {
  reply: string;
  model: string;
  suggestedApps: SuggestedAppItem[];
  quickFollowUps: string[];
  groundingSources: GroundingSourceItem[];
}

export interface AudioTranscriptionResult {
  transcript: string;
  model: string;
}

export type VideoToTextMode = 'transcript' | 'summary' | 'subtitles' | 'custom';

export interface VideoToTextResult {
  text: string;
  model: string;
  mode: VideoToTextMode;
}

function formatBytesReadable(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(2)} GB`;
  }
  return `${mb.toFixed(1)} MB`;
}

function resolveApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY || process.env.API_KEY;
  if (!key || !key.trim() || key.trim() === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return key.trim();
}

let cachedApiKey: string | null = null;
let sharedAiClient: GoogleGenAI | null = null;
let sharedLiveAiClient: GoogleGenAI | null = null;

function ensureClients(): { ai: GoogleGenAI; liveAi: GoogleGenAI } {
  const apiKey = resolveApiKey();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please configure GEMINI_API_KEY in Settings > Secrets.'
    );
  }

  if (cachedApiKey !== apiKey || !sharedAiClient || !sharedLiveAiClient) {
    cachedApiKey = apiKey;
    sharedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    sharedLiveAiClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  return { ai: sharedAiClient, liveAi: sharedLiveAiClient };
}

export function getLiveGeminiClient(): GoogleGenAI {
  return ensureClients().liveAi;
}

function formatGeminiErrorMessage(err: any): { status: number; message: string } {
  const rawMsg = String(err?.message || err || 'Unknown Gemini API error');
  const status = Number(err?.status || err?.code || 0);

  if (
    status === 403 ||
    status === 400 && rawMsg.includes('API_KEY') ||
    rawMsg.includes('PERMISSION_DENIED') ||
    rawMsg.includes('API_KEY_INVALID') ||
    rawMsg.includes('GEMINI_API_KEY is not configured')
  ) {
    return {
      status: 400,
      message:
        'Gemini API key is missing or invalid. Please select or check your API key in Settings > Secrets.',
    };
  }

  if (status === 429 || rawMsg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'Gemini API rate limit or quota reached. Please wait a moment and try again.',
    };
  }

  if (status === 404 || rawMsg.includes('NOT_FOUND')) {
    return {
      status: 404,
      message: `Requested Gemini resource or model was not found: ${rawMsg}`,
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMsg,
  };
}

export interface ActiveDownloadContext {
  appName?: string;
  fileName?: string;
  status?: string;
  bytesSent?: number;
  totalBytes?: number;
  percent?: number | null;
  speedBps?: number;
  etaSeconds?: number | null;
  trackingMode?: string;
  error?: string;
}

async function loadCatalogContext() {
  const store = await getCatalogStore();
  const publishedApps = (store.apps || []).filter((a) => a.status === 'published');

  const catalogItems = publishedApps.map((app) => {
    const releases = (store.releases || [])
      .filter(
        (r) =>
          r.appId === app.id &&
          !r.isQuarantined &&
          r.scanStatus === 'verified_clean'
      )
      .sort((a, b) => b.versionCode - a.versionCode);
    const latestRel = releases[0];
    const dev = (store.developers || []).find((d) => d.id === app.developerId);
    const catIds = (store.appCategories || [])
      .filter((ac) => ac.appId === app.id)
      .map((ac) => ac.categoryId);
    const cats = (store.categories || [])
      .filter((c) => catIds.includes(c.id))
      .map((c) => `${c.name} (${c.nameBn})`);

    const pkgFormat: 'apk' | 'xapk_split' =
      latestRel?.packageFormat === 'xapk_split' ? 'xapk_split' : 'apk';

    const realFileSize =
      latestRel?.fileSize && latestRel.fileSize > 0 ? latestRel.fileSize : 0;
    const realRating =
      app.verifiedRating !== null &&
      app.verifiedRating !== undefined &&
      Number(app.verifiedRating) > 0
        ? Number(app.verifiedRating)
        : 0;

    return {
      id: app.id,
      slug: app.slug,
      name: app.name,
      nameBn: app.nameBn,
      packageName: app.packageName,
      shortDescription: app.shortDescription || '',
      shortDescriptionBn: app.shortDescriptionBn || '',
      description: app.description || '',
      isGame: app.appType === 'game',
      isFeatured: Boolean(app.isFeatured),
      totalDownloads: Number(app.downloadCount || 0),
      rating: realRating,
      iconUrl: app.iconKey || null,
      developerName: dev?.name || 'Unavailable',
      categories: cats.join(', ') || 'Unavailable',
      versionName: latestRel?.versionName || 'Unavailable',
      versionCode: latestRel?.versionCode || null,
      fileSize: realFileSize,
      fileSizeFormatted:
        realFileSize > 0 ? formatBytesReadable(realFileSize) : 'Unavailable',
      packageFormat: pkgFormat,
      minAndroid: latestRel?.minimumAndroidVersion || 'Unavailable',
      targetAndroid: latestRel?.targetAndroidVersion || 'Unavailable',
      updatedAt: latestRel?.publishedAt || app.updatedAt || 'Unavailable',
      installNotes: latestRel?.installNotes || 'Unavailable',
      changelog: latestRel?.changelog || '',
      sha256: latestRel?.sha256 || '',
      externalDownloadUrl: latestRel?.externalDownloadUrl || null,
      hasExternalMediaFireLink: Boolean(latestRel?.externalDownloadUrl),
    };
  });

  const catalogSummaryText = catalogItems
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.name}${item.nameBn ? ` (${item.nameBn})` : ''} | Route: /app/${item.slug} | Package: ${item.packageName} | Type: ${
          item.isGame ? 'Game' : 'App'
        } | Format: ${item.packageFormat === 'xapk_split' ? 'XAPK Split' : 'APK'} | Version: ${
          item.versionName === 'Unavailable' ? 'Unavailable' : `v${item.versionName}`
        } | Size: ${item.fileSizeFormatted} | Min Android: ${
          item.minAndroid === 'Unavailable' ? 'Unavailable' : `${item.minAndroid}+`
        } | Updated: ${item.updatedAt} | Rating: ${
          item.rating > 0 ? `${item.rating}` : 'Unavailable'
        } | Developer: ${item.developerName} | External/MediaFire Link: ${
          item.externalDownloadUrl ? item.externalDownloadUrl : 'Unavailable'
        } | Summary: ${item.shortDescription || 'Unavailable'}${
          item.installNotes !== 'Unavailable' ? ` | Notes: ${item.installNotes}` : ''
        }`
    )
    .join('\n');

  return { catalogItems, catalogSummaryText };
}

export async function buildLiveSystemInstruction(lang: 'en' | 'bn'): Promise<string> {
  const { catalogSummaryText } = await loadCatalogContext();
  return `You are Google Gemini inside Brother Store RK (brother.store) — a helpful, accurate, multilingual assistant supporting Bengali, English, and Banglish.
STRICT GROUNDING RULES:
- Respond naturally and concisely in the exact language the user uses (English, Bengali, or Banglish).
- For any Brother Store app details (version, file size, Android requirement, features, update date, rating, download link), ONLY use data present in the Live Database Catalog below.
- If a detail is marked "Unavailable" or not listed, explicitly say it is not available in the store database right now — NEVER guess, invent, or fabricate app info, links, ratings, or download speeds.
- Download info: On each app page (/app/<slug>), users can start a verified download via the Download Manager. Direct server streams show real progress; MediaFire landing pages open directly in Chrome without fake speed/percentage.
- Language preference fallback: ${lang === 'bn' ? 'Bengali' : 'English'}.
- Live Published Catalog:
${catalogSummaryText || 'No apps are currently published in the database.'}`;
}

export async function askBrotherStoreAiAgent(params: {
  message: string;
  history?: AiChatHistoryMessage[];
  lang?: 'en' | 'bn';
  mode?: GeminiChatMode;
  useSearch?: boolean;
  activeDownload?: ActiveDownloadContext | null;
}): Promise<AiAgentResponse> {
  const userMessage = (params.message || '').trim();
  const lang = params.lang || 'bn';
  const mode: GeminiChatMode = params.mode || 'hydrogen';
  const useSearch = params.useSearch === true;
  const rawHistory = Array.isArray(params.history) ? params.history.slice(-14) : [];
  const activeDl = params.activeDownload || null;

  const { ai } = ensureClients();
  const { catalogItems, catalogSummaryText } = await loadCatalogContext();

  // Match relevant apps from user query for quick download cards
  const qLower = userMessage.toLowerCase();
  let matchedApps = catalogItems.filter(
    (item) =>
      qLower.includes(item.name.toLowerCase()) ||
      (item.nameBn && userMessage.includes(item.nameBn)) ||
      qLower.includes(item.slug.toLowerCase()) ||
      qLower.includes(item.packageName.toLowerCase())
  );

  if (matchedApps.length === 0) {
    if (
      qLower.includes('game') ||
      qLower.includes('গেম') ||
      qLower.includes('খেলা')
    ) {
      matchedApps = catalogItems.filter((i) => i.isGame).slice(0, 3);
    } else if (
      qLower.includes('app') ||
      qLower.includes('অ্যাপ') ||
      qLower.includes('এপিকে') ||
      qLower.includes('apk') ||
      qLower.includes('download') ||
      qLower.includes('ডাউনলোড')
    ) {
      matchedApps = catalogItems.slice(0, 3);
    }
  }

  const suggestedApps: SuggestedAppItem[] = matchedApps.slice(0, 3).map((item) => ({
    id: item.id,
    slug: item.slug,
    name: item.name,
    nameBn: item.nameBn,
    packageName: item.packageName,
    iconUrl: item.iconUrl,
    versionName: item.versionName,
    fileSize: item.fileSize,
    packageFormat: item.packageFormat,
    isGame: item.isGame,
    rating: item.rating,
  }));

  const activeDownloadBlock =
    activeDl && activeDl.status
      ? `\nLIVE ACTIVE DOWNLOAD STATUS (ONLY quote exact values below, never invent missing speed/progress):\n- App/File: ${
          activeDl.appName || activeDl.fileName || 'Unknown'
        }\n- Status: ${activeDl.status}\n- Mode: ${
          activeDl.trackingMode || 'Unavailable'
        }\n- Progress: ${
          typeof activeDl.percent === 'number'
            ? `${activeDl.percent}%`
            : 'Unavailable (external link or total size unknown)'
        }\n- Transferred: ${
          activeDl.bytesSent ? formatBytesReadable(activeDl.bytesSent) : 'Unavailable'
        } / ${
          activeDl.totalBytes ? formatBytesReadable(activeDl.totalBytes) : 'Unavailable'
        }\n- Speed: ${
          activeDl.speedBps && activeDl.speedBps > 0
            ? `${(activeDl.speedBps / 1024).toFixed(1)} KB/s`
            : 'Unavailable'
        }${activeDl.error ? `\n- Error: ${activeDl.error}` : ''}`
      : '';

  const systemInstruction = `You are Google Gemini — the intelligent, truthful AI assistant inside Brother Store RK (brother.store).

CORE RULES (STRICT):
1. LANGUAGE:
   - Always understand and reply in the user's language: English, Bengali (বাংলা), or Banglish (natural Bengali/Banglish matching their style).
2. STRICT DATABASE GROUNDING (NO HALLUCINATIONS):
   - Only report Brother Store app details (names, versions, file sizes, Android versions, descriptions, features, update dates, ratings, download links) that explicitly appear in the LIVE PUBLISHED CATALOG below.
   - If a requested app or field is missing or marked "Unavailable", clearly state that it is not available in the store database right now. Never invent fake versions, sizes, ratings, links, or dates.
3. DOWNLOAD HELP:
   - Explain clearly how to download via the app page (/app/<slug>) using the Download Manager.
   - If the user asks about their current download and LIVE ACTIVE DOWNLOAD STATUS is provided below, report only those exact metrics. Never fabricate speed or percentage.
4. FORMATTING:
   - Keep answers concise, structured, and easy to scan using Markdown bullets (* ) and bold (**...**).

LIVE PUBLISHED CATALOG (${catalogItems.length} apps):
${catalogSummaryText || 'No apps are currently published in the Brother Store RK database.'}${activeDownloadBlock}`;

  // Free-tier-safe models only
  const selectedModel =
    mode === 'fast'
      ? 'gemini-3.5-flash-lite'
      : mode === 'thinking'
      ? 'gemini-4-hydrogen'
      : 'gemini-helium';

  // Build stateless Interactions API turn list from history + current prompt
  const inputSteps: Array<Record<string, any>> = [];
  for (const h of rawHistory) {
    const text = String(h?.text || '').trim();
    if (!text) continue;
    const stepType = h.role === 'model' ? 'model_output' : 'user_input';
    if (inputSteps.length === 0 && stepType === 'model_output') continue;
    inputSteps.push({
      type: stepType,
      content: [{ type: 'text', text }],
    });
  }

  // Avoid duplicating the current user prompt if caller already appended it
  const lastStep = inputSteps[inputSteps.length - 1];
  if (
    lastStep &&
    lastStep.type === 'user_input' &&
    lastStep.content?.[0]?.text === userMessage
  ) {
    inputSteps.pop();
  }

  inputSteps.push({
    type: 'user_input',
    content: [{ type: 'text', text: userMessage }],
  });

  const interactionPayload: Record<string, any> = {
    model: selectedModel,
    input: inputSteps,
    system_instruction: systemInstruction,
    store: false,
  };

  if (mode === 'thinking' && selectedModel === 'gemini-4-hydrogen') {
    interactionPayload.generation_config = { thinking_level: 'high' };
  }

  if (useSearch && selectedModel !== 'gemini-3.5-flash-lite') {
    interactionPayload.tools = [{ type: 'google_search' }];
  }

  try {
    const interaction: any = await ai.interactions.create(interactionPayload as any);
    const replyText = String(interaction?.output_text || '').trim();

    if (!replyText) {
      throw new Error('Gemini returned an empty response. Please try again.');
    }

    // Extract URL citations from Interactions API steps if search grounding ran
    const seenUris = new Set<string>();
    const groundingSources: GroundingSourceItem[] = [];
    for (const step of interaction?.steps || []) {
      for (const part of step?.content || []) {
        for (const ann of part?.annotations || []) {
          const uri = ann?.url || ann?.uri;
          if (uri && !seenUris.has(uri)) {
            seenUris.add(uri);
            groundingSources.push({
              title: ann?.title || uri,
              uri,
            });
          }
        }
      }
    }

    return {
      reply: replyText,
      model: selectedModel,
      suggestedApps,
      quickFollowUps: getQuickFollowUps(lang),
      groundingSources: groundingSources.slice(0, 5),
    };
  } catch (err: any) {
    const formatted = formatGeminiErrorMessage(err);
    const wrappedError: any = new Error(formatted.message);
    wrappedError.status = formatted.status;
    throw wrappedError;
  }
}

export async function transcribeAudioBuffer(params: {
  base64Data: string;
  mimeType: string;
  languageHint?: string;
}): Promise<AudioTranscriptionResult> {
  const { ai } = ensureClients();
  const base64Clean = params.base64Data.includes(',')
    ? params.base64Data.split(',')[1]
    : params.base64Data;

  const hint = params.languageHint?.trim();
  const instruction =
    hint && hint !== 'auto'
      ? `Transcribe every spoken word in this audio accurately in its original spoken language (primary language hint: ${hint}). Preserve Bengali, English, or any other language naturally without translating unless asked. Return clean, punctuated text only.`
      : `Transcribe every spoken word in this audio accurately in the exact language(s) spoken (e.g., Bengali / বাংলা, English, Hindi, Arabic, etc.). Return clean, well-punctuated text verbatim without commentary.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: params.mimeType || 'audio/webm',
              data: base64Clean,
            },
          },
          { text: instruction },
        ],
      },
    });

    const transcript = (response.text || '').trim();
    if (!transcript) {
      throw new Error('No speech could be detected in the audio.');
    }

    return {
      transcript,
      model: 'gemini-3.5-transcribe',
    };
  } catch (err: any) {
    const formatted = formatGeminiErrorMessage(err);
    const wrappedError: any = new Error(formatted.message);
    wrappedError.status = formatted.status;
    throw wrappedError;
  }
}

export async function extractTextFromVideo(params: {
  base64Data: string;
  mimeType: string;
  mode: VideoToTextMode;
  customPrompt?: string;
  lang?: 'en' | 'bn';
}): Promise<VideoToTextResult> {
  const { ai } = ensureClients();
  const base64Clean = params.base64Data.includes(',')
    ? params.base64Data.split(',')[1]
    : params.base64Data;

  const buffer = Buffer.from(base64Clean, 'base64');
  const mimeType = params.mimeType || 'video/mp4';
  const langLabel = params.lang === 'en' ? 'English' : 'Bengali (বাংলা) or match video language';

  let promptText = '';
  switch (params.mode) {
    case 'subtitles':
      promptText = `Listen to all speech and observe visible text in this video. Generate timestamped subtitle lines in the format [MM:SS - MM:SS] followed by the spoken text verbatim in its original language (Bengali, English, etc.). Also note any important on-screen text in brackets.`;
      break;
    case 'summary':
      promptText = `Watch and listen carefully to this entire video. Provide a structured, detailed summary in ${langLabel}:
### মূল বিষয়বস্তু (Overview)
* Clear bullet points explaining everything shown and spoken in the video.
### ভিডিওর গুরুত্বপূর্ণ টেক্সট/কথা (Key Spoken Points & On-Screen Text)
* Key quotes, steps, or text displayed in the video.`;
      break;
    case 'custom':
      promptText =
        params.customPrompt?.trim() ||
        `Extract all spoken dialogue and text from this video clearly in ${langLabel}.`;
      break;
    case 'transcript':
    default:
      promptText = `Convert everything spoken and shown as text in this video into accurate written text:
1. First provide **সম্পূর্ণ ভয়েস ট্রান্সক্রিপ্ট (Full Spoken Transcript)** verbatim in the exact spoken language(s) (Bengali / বাংলা, English, Hindi, etc.) with timestamps [MM:SS] when speakers or scenes change.
2. Then add **ভিডিওতে প্রদর্শিত লেখা ও সংক্ষিপ্ত বিবরণ (On-Screen Text & Visual Context)** if any text appears in the frames.`;
      break;
  }

  let tempFilePath: string | null = null;
  let uploadedFileName: string | null = null;

  try {
    let videoPart: any;

    if (buffer.byteLength <= 8 * 1024 * 1024) {
      videoPart = {
        inlineData: {
          mimeType,
          data: base64Clean,
        },
      };
    } else {
      const ext = mimeType.includes('webm')
        ? '.webm'
        : mimeType.includes('quicktime')
        ? '.mov'
        : '.mp4';
      tempFilePath = path.join(
        os.tmpdir(),
        `brother-video-${crypto.randomBytes(8).toString('hex')}${ext}`
      );
      await fs.promises.writeFile(tempFilePath, buffer);

      let uploaded = await ai.files.upload({
        file: tempFilePath,
        config: { mimeType },
      });
      uploadedFileName = uploaded.name || null;

      let attempts = 0;
      while (uploaded.state === 'PROCESSING' && attempts < 24) {
        await new Promise((resolve) => setTimeout(resolve, 2500));
        uploaded = await ai.files.get({ name: uploaded.name || '' });
        attempts++;
      }

      if (uploaded.state === 'FAILED') {
        throw new Error('Gemini failed to process the uploaded video file.');
      }

      videoPart = {
        fileData: {
          fileUri: uploaded.uri,
          mimeType: uploaded.mimeType || mimeType,
        },
      };
    }

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [videoPart, { text: promptText }],
      },
    });

    const text = (response.text || '').trim();
    if (!text) {
      throw new Error('No text could be extracted from this video.');
    }

    return {
      text,
      model: 'gemini-4-hydrogen',
      mode: params.mode,
    };
  } catch (err: any) {
    const formatted = formatGeminiErrorMessage(err);
    const wrappedError: any = new Error(formatted.message);
    wrappedError.status = formatted.status;
    throw wrappedError;
  } finally {
    if (tempFilePath) {
      fs.promises.unlink(tempFilePath).catch(() => {});
    }
    if (uploadedFileName) {
      ai.files.delete({ name: uploadedFileName }).catch(() => {});
    }
  }
}

export async function createLiveGeminiSession(params: {
  mode: 'conversation' | 'transcribe';
  voiceName?: string;
  lang?: 'en' | 'bn';
  onMessage: (payload: {
    audio?: string;
    inputTranscript?: string;
    outputTranscript?: string;
    interimTranscript?: string;
    transcript?: string;
    interrupted?: boolean;
    turnComplete?: boolean;
  }) => void;
  onError: (message: string) => void;
  onClose: () => void;
}) {
  const liveAi = getLiveGeminiClient();
  const isTranscribeOnly = params.mode === 'transcribe';

  if (isTranscribeOnly) {
    return liveAi.live.connect({
      model: 'gemini-3.5-transcribe-live',
      config: {
        responseModalities: [Modality.TEXT],
        inputAudioTranscription: {
          languageCodes: [],
        },
      },
      callbacks: {
        onmessage: (message: LiveServerMessage) => {
          const content = message.serverContent;
          if ((content as any)?.interimInputTranscription?.text) {
            params.onMessage({
              interimTranscript: (content as any).interimInputTranscription.text,
            });
          }
          if (content?.inputTranscription?.text) {
            params.onMessage({
              transcript: content.inputTranscription.text,
            });
          }
          if (content?.turnComplete) {
            params.onMessage({ turnComplete: true });
          }
        },
        onerror: (err: any) => {
          params.onError(formatGeminiErrorMessage(err).message);
        },
        onclose: () => {
          params.onClose();
        },
      },
    });
  }

  const systemInstruction = await buildLiveSystemInstruction(params.lang || 'bn');
  const voiceName = params.voiceName || 'Zephyr';

  return liveAi.live.connect({
    model: 'gemini-4-live',
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName },
        },
      },
      inputAudioTranscription: {},
      outputAudioTranscription: {},
      systemInstruction,
    },
    callbacks: {
      onmessage: (message: LiveServerMessage) => {
        const content = message.serverContent;
        if (content?.inputTranscription?.text) {
          params.onMessage({ inputTranscript: content.inputTranscription.text });
        }
        if (content?.outputTranscription?.text) {
          params.onMessage({ outputTranscript: content.outputTranscription.text });
        }
        for (const part of content?.modelTurn?.parts ?? []) {
          if (part.inlineData?.data) {
            params.onMessage({ audio: part.inlineData.data });
          }
        }
        if (content?.interrupted) {
          params.onMessage({ interrupted: true });
        }
        if (content?.turnComplete) {
          params.onMessage({ turnComplete: true });
        }
      },
      onerror: (err: any) => {
        params.onError(formatGeminiErrorMessage(err).message);
      },
      onclose: () => {
        params.onClose();
      },
    },
  });
}

function getQuickFollowUps(lang: 'en' | 'bn'): string[] {
  if (lang === 'bn') {
    return [
      'আজকের প্রযুক্তি বিশ্বের প্রধান খবরগুলো কি?',
      'কিভাবে এই স্টোর থেকে নিরাপদে APK ডাউনলোড করবো?',
      'ভিআইপি প্রো (VIP Pro) কিভাবে অ্যাক্টিভ করবো?',
      'XAPK বা Split APK ফোনে কিভাবে ইনস্টল করবো?',
      'যেকোনো বাংলা থেকে ইংরেজি অনুবাদ করে দাও',
    ];
  }
  return [
    "What's trending in tech and Android today?",
    'How do I download verified APKs from Brother Store?',
    'How do I activate VIP Pro with a promo code?',
    'How do I install Split XAPK files on Android?',
    'Help me write or debug clean code',
  ];
}
