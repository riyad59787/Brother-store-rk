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

    return {
      id: app.id,
      slug: app.slug,
      name: app.name,
      nameBn: app.nameBn,
      packageName: app.packageName,
      shortDescription: app.shortDescription,
      shortDescriptionBn: app.shortDescriptionBn,
      isGame: app.appType === 'game',
      isFeatured: app.isFeatured,
      isTrending: app.downloadCount > 10000,
      rating: Number(app.verifiedRating || 4.8),
      totalDownloads: app.downloadCount,
      iconUrl: app.iconKey,
      developerName: dev?.name || 'Verified Studio',
      categories: cats.join(', '),
      versionName: latestRel?.versionName || '1.0.0',
      versionCode: latestRel?.versionCode || 100,
      fileSize: latestRel?.fileSize || 45000000,
      fileSizeFormatted: formatBytesReadable(latestRel?.fileSize || 45000000),
      packageFormat: pkgFormat,
      minAndroid: latestRel?.minimumAndroidVersion || '8.0',
      sha256: latestRel?.sha256 || '',
      hasExternalMediaFireLink: Boolean(latestRel?.externalDownloadUrl),
    };
  });

  const catalogSummaryText = catalogItems
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.name} (${item.nameBn || item.name}) | Route: /app/${item.slug} | Package: ${item.packageName} | Type: ${
          item.isGame ? 'Game' : 'App'
        } | Format: ${item.packageFormat === 'xapk_split' ? 'XAPK Split' : 'Standard APK'} | Version: v${
          item.versionName
        } | Size: ${item.fileSizeFormatted} | Android: ${item.minAndroid}+ | Rating: ${item.rating}★ | Developer: ${
          item.developerName
        }`
    )
    .join('\n');

  return { catalogItems, catalogSummaryText };
}

export async function buildLiveSystemInstruction(lang: 'en' | 'bn'): Promise<string> {
  const { catalogSummaryText } = await loadCatalogContext();
  return `You are Google Gemini inside Brother Store (brother.store) — a warm, highly intelligent, fluent multilingual voice and text assistant.
CRITICAL RULES:
- Respond naturally, accurately, and concisely in the exact language the user speaks or writes (Bengali, English, Hindi, Urdu, Arabic, or any global language). For Bengali speakers, use natural, polite, everyday Bengali.
- You can answer BOTH general-world knowledge questions (coding, science, writing, study, math, tech, daily advice, translations) AND Brother Store marketplace questions!
- Brother Store Info:
  * Verified Android APK & XAPK marketplace with SHA-256 checksum security checks.
  * Download Gate: Standard users watch 2 sponsor video ads (20 seconds each) on an app page to unlock verified APK download, OR users can unlock ad-free VIP Pro at /pro-activation via bKash, Nagad, Rocket, Upay, Crypto, or Promo Code.
- Live Catalog (${catalogSummaryText ? 'Active Apps' : 'Clean Catalog'}):
${catalogSummaryText || 'No third-party apps published right now; admins can publish new apps from /admin.'}`;
}

export async function askBrotherStoreAiAgent(params: {
  message: string;
  history?: AiChatHistoryMessage[];
  lang?: 'en' | 'bn';
  mode?: GeminiChatMode;
  useSearch?: boolean;
}): Promise<AiAgentResponse> {
  const userMessage = (params.message || '').trim();
  const lang = params.lang || 'bn';
  const mode: GeminiChatMode = params.mode || 'hydrogen';
  const useSearch = params.useSearch !== false; // Google Search grounding enabled by default on hydrogen
  const rawHistory = Array.isArray(params.history) ? params.history.slice(-14) : [];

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

  const systemInstruction = `You are Google Gemini — an intelligent, helpful, multilingual AI assistant integrated into Brother Store (brother.store).

CORE CAPABILITIES & BEHAVIOR:
1. FULL GENERAL INTELLIGENCE + STORE EXPERTISE:
   - Answer ANY question the user asks just like Google Gemini: coding, troubleshooting, science, math, writing, translation, general knowledge, current facts (using Google Search when needed), Android tips, AND Brother Store marketplace assistance.
   - Always respond in the same language the user uses (Bengali / বাংলা, English, Hindi, Arabic, Spanish, etc.). If the user writes Banglish, reply in clean Bengali or friendly Banglish as appropriate.
2. BROTHER STORE CONTEXT:
   - Brother Store is an Android APK & XAPK app store where every package goes through binary verification and SHA-256 checksum checks.
   - Download Flow: On an app page (/app/<slug>), standard users complete 2 sponsor video ads (20 seconds each) to unlock direct high-speed download. VIP/Pro members (/pro-activation) get instant ad-free downloads (supports bKash, Nagad, Rocket, Upay, Crypto, and Promo Codes).
   - Live Published Catalog (${catalogItems.length} items):
${catalogSummaryText || 'No custom apps currently published; admins can publish releases at /admin.'}
3. FORMATTING:
   - Use clean Markdown headings (###), bullet points (* ), bold key phrases (**...**), and concise, easy-to-scan steps.`;

  const selectedModel =
    mode === 'fast' ? 'gemini-3.5-flash-lite' : 'gemini-4-hydrogen';

  const chatConfig: Record<string, any> = {
    systemInstruction,
  };

  if (selectedModel === 'gemini-4-hydrogen') {
    if (mode === 'thinking') {
      chatConfig.thinkingConfig = {
        thinkingLevel: ThinkingLevel.HIGH,
      };
    }
    if (useSearch) {
      chatConfig.tools = [{ googleSearch: {} }];
    }
  }

  // Ensure alternating user/model history starts on user and ends before current user message
  const normalizedHistory: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
  for (const h of rawHistory) {
    if (!h?.text?.trim()) continue;
    const role = h.role === 'model' ? 'model' : 'user';
    if (normalizedHistory.length === 0 && role === 'model') continue;
    if (
      normalizedHistory.length > 0 &&
      normalizedHistory[normalizedHistory.length - 1].role === role
    ) {
      normalizedHistory[normalizedHistory.length - 1].parts[0].text += `\n${h.text.trim()}`;
    } else {
      normalizedHistory.push({
        role,
        parts: [{ text: h.text.trim() }],
      });
    }
  }

  // If the caller accidentally included the current user message at the tail of history, strip it
  const lastHist = normalizedHistory[normalizedHistory.length - 1];
  if (
    lastHist &&
    lastHist.role === 'user' &&
    lastHist.parts[0].text.trim() === userMessage
  ) {
    normalizedHistory.pop();
  }
  if (
    normalizedHistory.length > 0 &&
    normalizedHistory[normalizedHistory.length - 1].role === 'user'
  ) {
    normalizedHistory.pop();
  }

  try {
    const chat = ai.chats.create({
      model: selectedModel,
      history: normalizedHistory,
      config: chatConfig,
    });

    const response = await chat.sendMessage({ message: userMessage });
    const replyText = (response.text || '').trim();

    if (!replyText) {
      throw new Error('Gemini returned an empty response. Please try again.');
    }

    // Extract Google Search Grounding URLs if present
    const rawChunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const seenUris = new Set<string>();
    const groundingSources: GroundingSourceItem[] = [];
    for (const chunk of rawChunks as any[]) {
      const uri = chunk?.web?.uri;
      const title = chunk?.web?.title || uri;
      if (uri && !seenUris.has(uri)) {
        seenUris.add(uri);
        groundingSources.push({ title, uri });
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
