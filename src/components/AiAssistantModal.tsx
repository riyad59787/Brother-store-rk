import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  X,
  Send,
  Download,
  ShieldCheck,
  HelpCircle,
  ExternalLink,
  Package,
  Trash2,
  CheckCircle2,
  Layers,
  Cpu,
  MessageSquarePlus,
  FastForward,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Video,
  FileAudio,
  Copy,
  Check,
  Globe,
  Brain,
  Zap,
  Volume2,
  Upload,
  Loader2,
  AlertCircle,
  Subtitles,
  FileText,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { formatBytes } from '../i18n/translations.ts';
import { EASE_4K } from '../lib/motionVariants.ts';

interface SuggestedApp {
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

interface GroundingSource {
  title: string;
  uri: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  model?: string;
  suggestedApps?: SuggestedApp[];
  groundingSources?: GroundingSource[];
  animateTypewriter?: boolean;
}

interface LiveTranscriptEntry {
  id: string;
  speaker: 'user' | 'gemini';
  text: string;
  timestamp: string;
}

type ModalTab = 'chat' | 'voice' | 'video' | 'how-it-works';
type ChatModelMode = 'hydrogen' | 'thinking' | 'fast';
type VoiceSubMode = 'conversation' | 'transcribe';
type VideoMode = 'transcript' | 'summary' | 'subtitles' | 'custom';

const GEMINI_VOICES = [
  { id: 'Zephyr', label: 'Zephyr (Warm & Clear)' },
  { id: 'Puck', label: 'Puck (Energetic)' },
  { id: 'Kore', label: 'Kore (Natural)' },
  { id: 'Charon', label: 'Charon (Deep)' },
  { id: 'Fenrir', label: 'Fenrir (Bold)' },
];

// Audio PCM 16-bit helpers for 16kHz mic input & 24kHz Gemini Live playback
function float32ToPcm16Base64(float32: Float32Array): string {
  const len = float32.length;
  const buffer = new ArrayBuffer(len * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < len; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function decodePcm16Base64ToFloat32(base64: string): Float32Array<ArrayBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const view = new DataView(bytes.buffer);
  const floatBuffer = new ArrayBuffer(sampleCount * 4);
  const float32 = new Float32Array(floatBuffer);
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

const renderFormattedText = (
  rawText: string,
  isDark: boolean,
  isCurrentlyTyping = false,
  cursorElement: React.ReactNode = null
) => {
  const oddBoldCount = (rawText.match(/\*\*/g) || []).length % 2 !== 0;
  const normalizedText =
    isCurrentlyTyping && oddBoldCount ? `${rawText}**` : rawText;

  const lines = normalizedText.split('\n');
  return lines.map((line, idx) => {
    const isLastLine = idx === lines.length - 1;
    const trimmed = line.trim();
    if (!trimmed) {
      return (
        <div key={idx} className="h-1.5">
          {isLastLine && cursorElement}
        </div>
      );
    }

    const cleanLine =
      trimmed.startsWith('* ') ||
      trimmed.startsWith('• ') ||
      trimmed.startsWith('- ')
        ? trimmed.slice(2)
        : trimmed.startsWith('### ')
        ? trimmed.slice(4)
        : line;

    const parts = cleanLine.split(/(\*\*.*?\*\*)/g);
    const renderedInline = parts.map((part, pIdx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong
            key={pIdx}
            className={`font-bold ${
              isDark ? 'text-emerald-300' : 'text-emerald-700'
            }`}
          >
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <span key={pIdx}>{part}</span>;
    });

    if (trimmed.startsWith('### ')) {
      return (
        <h4
          key={idx}
          className={`text-xs sm:text-sm font-bold font-display pt-2 pb-0.5 ${
            isDark ? 'text-emerald-400' : 'text-emerald-700'
          }`}
        >
          {renderedInline}
          {isLastLine && cursorElement}
        </h4>
      );
    }

    if (
      trimmed.startsWith('* ') ||
      trimmed.startsWith('• ') ||
      trimmed.startsWith('- ')
    ) {
      return (
        <div key={idx} className="flex items-start gap-2 pl-1 py-0.5">
          <span
            className={`font-bold mt-0.5 ${
              isDark ? 'text-emerald-400' : 'text-emerald-600'
            }`}
          >
            •
          </span>
          <span className="flex-1">
            {renderedInline}
            {isLastLine && cursorElement}
          </span>
        </div>
      );
    }

    return (
      <p key={idx} className="leading-relaxed">
        {renderedInline}
        {isLastLine && cursorElement}
      </p>
    );
  });
};

interface TypewriterMessageContentProps {
  messageId: string;
  fullText: string;
  animate: boolean;
  lang: 'en' | 'bn';
  isDark: boolean;
  onStreamProgress?: () => void;
  onComplete?: (messageId: string) => void;
}

const TypewriterMessageContent: React.FC<TypewriterMessageContentProps> = ({
  messageId,
  fullText,
  animate,
  lang,
  isDark,
  onStreamProgress,
  onComplete,
}) => {
  const [displayedLength, setDisplayedLength] = useState<number>(() =>
    animate ? 0 : fullText.length
  );
  const [isTyping, setIsTyping] = useState<boolean>(animate);

  useEffect(() => {
    if (!animate) {
      setDisplayedLength(fullText.length);
      setIsTyping(false);
      return;
    }

    setDisplayedLength(0);
    setIsTyping(true);

    let currentIdx = 0;
    let timerId: number | null = null;
    let cancelled = false;

    const totalLen = fullText.length;
    const baseChunk = totalLen > 450 ? 6 : totalLen > 220 ? 4 : 3;

    const step = () => {
      if (cancelled) return;
      const nextChar = fullText[currentIdx] || '';
      const chunk =
        nextChar === '\n' || nextChar === '.' || nextChar === '।'
          ? 1
          : baseChunk;

      currentIdx = Math.min(totalLen, currentIdx + chunk);
      setDisplayedLength(currentIdx);
      onStreamProgress?.();

      if (currentIdx < totalLen) {
        let delay = 14;
        if (nextChar === '\n') delay = 36;
        else if (nextChar === '.' || nextChar === '।' || nextChar === '?')
          delay = 30;
        timerId = window.setTimeout(step, delay);
      } else {
        setIsTyping(false);
        onComplete?.(messageId);
      }
    };

    timerId = window.setTimeout(step, 16);

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [fullText, animate, messageId]);

  const handleSkipAnimation = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDisplayedLength(fullText.length);
    setIsTyping(false);
    onComplete?.(messageId);
  };

  const visibleText = isTyping ? fullText.slice(0, displayedLength) : fullText;
  const cursorNode = isTyping ? (
    <span
      className="inline-block w-1.5 h-3.5 ml-1 align-middle rounded-xs bg-emerald-400 animate-pulse"
      aria-hidden="true"
    />
  ) : null;

  return (
    <div className="space-y-1">
      {renderFormattedText(visibleText, isDark, isTyping, cursorNode)}
      {isTyping && (
        <div className="pt-1 flex justify-end">
          <button
            type="button"
            onClick={handleSkipAnimation}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-[10px] font-mono text-emerald-400 transition-colors cursor-pointer"
          >
            <FastForward className="w-2.5 h-2.5" />
            <span>{lang === 'bn' ? 'সম্পূর্ণ দেখুন' : 'Skip typing'}</span>
          </button>
        </div>
      )}
    </div>
  );
};

export const AiAssistantModal: React.FC = () => {
  const { theme, lang, navigate, currentPath } = useApp();
  const isDark = theme === 'dark';

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ModalTab>('chat');

  // --- Chat State ---
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [chatMode, setChatMode] = useState<ChatModelMode>('hydrogen');
  const [useSearch, setUseSearch] = useState<boolean>(false);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [completedMessageIds, setCompletedMessageIds] = useState<Record<string, boolean>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Quick Chat Dictation (Speech-to-Text straight into chat input)
  const [isDictatingToChat, setIsDictatingToChat] = useState(false);
  const [dictatingLoading, setDictatingLoading] = useState(false);
  const chatDictationWsRef = useRef<WebSocket | null>(null);
  const chatDictationStreamRef = useRef<MediaStream | null>(null);
  const chatDictationCtxRef = useRef<AudioContext | null>(null);
  const chatDictationProcRef = useRef<ScriptProcessorNode | null>(null);

  // --- Voice Live & Transcribe Tab State ---
  const [voiceSubMode, setVoiceSubMode] = useState<VoiceSubMode>('conversation');
  const [selectedVoice, setSelectedVoice] = useState<string>('Zephyr');
  const [liveStatus, setLiveStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  const [liveError, setLiveError] = useState<string | null>(null);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const isMicMutedRef = useRef<boolean>(false);
  isMicMutedRef.current = isMicMuted;

  const [liveTranscripts, setLiveTranscripts] = useState<LiveTranscriptEntry[]>([]);
  const [liveInterimText, setLiveInterimText] = useState<string>('');
  const [liveTextInput, setLiveTextInput] = useState<string>('');

  // Standalone Transcribe Tab State (Live + Audio File Upload)
  const [transcribeResult, setTranscribeResult] = useState<string>('');
  const [transcribeInterim, setTranscribeInterim] = useState<string>('');
  const [isLiveTranscribing, setIsLiveTranscribing] = useState(false);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [transcribeError, setTranscribeError] = useState<string | null>(null);
  const [copiedTranscript, setCopiedTranscript] = useState(false);

  // Live Audio WebSocket & AudioContext Refs
  const liveWsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micProcRef = useRef<ScriptProcessorNode | null>(null);
  const nextPlaybackTimeRef = useRef<number>(0);
  const activeOutputSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const liveTranscriptEndRef = useRef<HTMLDivElement>(null);

  // --- Video-to-Text Tab State ---
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoMode, setVideoMode] = useState<VideoMode>('transcript');
  const [videoCustomPrompt, setVideoCustomPrompt] = useState<string>('');
  const [extractingVideo, setExtractingVideo] = useState(false);
  const [videoResultText, setVideoResultText] = useState<string>('');
  const [videoError, setVideoError] = useState<string | null>(null);
  const [copiedVideoText, setCopiedVideoText] = useState(false);

  const initialGreetingBn = `হ্যালো! আমি **Google Gemini** — আপনার বুদ্ধিমান বহুভাষিক এআই সহকারী! 👋

আপনি আমাকে যেকোনো ভাষায় (বাংলা, ইংরেজি, হিন্দি, আরবি ইত্যাদি) যেকোনো প্রশ্ন করতে পারেন:
• **বুদ্ধিমান চ্যাট ও সার্চ:** পড়াশোনা, কোডিং, অনুবাদ, সাম্প্রতিক খবর (Google Search সহ) অথবা ব্রাদার স্টোরের যেকোনো APK/গেম সম্পর্কে জানুন।
• **লাইভ ভয়েস কথোপকথন:** **"ভয়েস ও ট্রান্সক্রাইব"** ট্যাবে গিয়ে সরাসরি কথা বলুন — জেমিনি রিয়েল-টাইমে শুনবে, জবাব দেবে এবং কথাগুলো লিখে (Transcript) দেবে!
• **ভিডিও থেকে টেক্সট:** **"ভিডিও -> টেক্সট"** ট্যাবে যেকোনো ভিডিও আপলোড করে সম্পূর্ণ কথা, সারাংশ বা টাইমস্ট্যাম্প সহ টেক্সট বের করুন।

নিচের কুইক অপশনে চাপ দিন অথবা সরাসরি আপনার প্রশ্ন লিখুন!`;

  const initialGreetingEn = `Hello! I am **Google Gemini** — your intelligent multilingual AI assistant inside Brother Store! 👋

Ask me anything in Bengali, English, Hindi, Arabic, or any language:
• **Intelligent Chat & Google Search:** General knowledge, coding, writing, translation, live web answers, plus Brother Store APK & XAPK help.
• **Real-Time Voice Conversations:** Open the **"Voice & Transcribe"** tab to talk live with Gemini and get instant multilingual voice-to-text transcripts.
• **Video-to-Text Extractor:** Open **"Video -> Text"** to extract spoken transcripts, timestamps, or structured summaries from any video clip!

Tap a quick prompt below or type your message!`;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [showSuggestionPopup, setShowSuggestionPopup] = useState(false);
  const [suggestionBatchIdx, setSuggestionBatchIdx] = useState(0);
  const suggestionDismissedRef = useRef(false);

  const suggestionBatchesEn = [
    [
      'What are the latest apps?',
      'Which apps were recently updated?',
      'How do I download an app?',
    ],
    [
      'Which Android version is supported?',
      'How do I verify an APK checksum?',
      'Is my active download progressing?',
    ],
  ];

  const suggestionBatchesBn = [
    [
      'সর্বশেষ অ্যাপগুলো কী কী?',
      'কোন অ্যাপগুলো সম্প্রতি আপডেট হয়েছে?',
      'কিভাবে অ্যাপ ডাউনলোড করবো?',
    ],
    [
      'কোন Android ভার্সন সাপোর্ট করে?',
      'APK হ্যাশ কিভাবে যাচাই করবো?',
      'আমার ডাউনলোডের অবস্থা কী?',
    ],
  ];

  const activeSuggestions =
    (lang === 'bn' ? suggestionBatchesBn : suggestionBatchesEn)[
      suggestionBatchIdx % 2
    ];

  const [quickPrompts, setQuickPrompts] = useState<string[]>(
    lang === 'bn'
      ? [
          'সর্বশেষ অ্যাপগুলো কী কী?',
          'কোন অ্যাপগুলো সম্প্রতি আপডেট হয়েছে?',
          'কিভাবে অ্যাপ ডাউনলোড করবো?',
          'XAPK বা Split APK কিভাবে ইনস্টল করবো?',
        ]
      : [
          'What are the latest apps?',
          'Which apps were recently updated?',
          'How do I download an app?',
          'How do I install Split XAPK files?',
        ]
  );

  // Occasional subtle auto-dismissing suggestion popup above floating AI button
  useEffect(() => {
    let hideTimer: number | null = null;
    const isAdminPage =
      currentPath.startsWith('/admin') ||
      currentPath.startsWith('/brother-control-portal') ||
      currentPath.startsWith('/secure-admin-portal');

    if (isOpen || isAdminPage || suggestionDismissedRef.current) {
      setShowSuggestionPopup(false);
      return;
    }

    const showTimer = window.setTimeout(() => {
      const dl = (window as any).__brotherActiveDownload;
      if (suggestionDismissedRef.current || dl?.status === 'downloading') return;
      setShowSuggestionPopup(true);
      hideTimer = window.setTimeout(() => {
        setShowSuggestionPopup(false);
      }, 9000);
    }, 12000);

    const repeatTimer = window.setInterval(() => {
      const dl = (window as any).__brotherActiveDownload;
      if (
        suggestionDismissedRef.current ||
        isOpen ||
        dl?.status === 'downloading'
      ) {
        return;
      }
      setSuggestionBatchIdx((b) => b + 1);
      setShowSuggestionPopup(true);
      if (hideTimer) window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => {
        setShowSuggestionPopup(false);
      }, 9000);
    }, 65000);

    return () => {
      window.clearTimeout(showTimer);
      window.clearInterval(repeatTimer);
      if (hideTimer) window.clearTimeout(hideTimer);
    };
  }, [isOpen, currentPath]);

  // Cleanup all active WebSockets / mic streams cleanly
  const stopAllLiveAudio = useCallback(() => {
    try {
      liveWsRef.current?.close();
    } catch {}
    liveWsRef.current = null;

    try {
      micProcRef.current?.disconnect();
    } catch {}
    micProcRef.current = null;

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }

    if (inputAudioCtxRef.current) {
      inputAudioCtxRef.current.close().catch(() => {});
      inputAudioCtxRef.current = null;
    }

    activeOutputSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {}
    });
    activeOutputSourcesRef.current.clear();
    nextPlaybackTimeRef.current = 0;

    if (outputAudioCtxRef.current) {
      outputAudioCtxRef.current.close().catch(() => {});
      outputAudioCtxRef.current = null;
    }

    setLiveStatus('idle');
    setIsLiveTranscribing(false);
    setLiveInterimText('');
    setTranscribeInterim('');
  }, []);

  const stopChatDictation = useCallback(() => {
    try {
      chatDictationWsRef.current?.close();
    } catch {}
    chatDictationWsRef.current = null;

    try {
      chatDictationProcRef.current?.disconnect();
    } catch {}
    chatDictationProcRef.current = null;

    if (chatDictationStreamRef.current) {
      chatDictationStreamRef.current.getTracks().forEach((t) => t.stop());
      chatDictationStreamRef.current = null;
    }

    if (chatDictationCtxRef.current) {
      chatDictationCtxRef.current.close().catch(() => {});
      chatDictationCtxRef.current = null;
    }
    setIsDictatingToChat(false);
    setDictatingLoading(false);
  }, []);

  useEffect(() => {
    if (
      currentPath.startsWith('/admin') ||
      currentPath.startsWith('/brother-control-portal')
    ) {
      setIsOpen(false);
      stopAllLiveAudio();
      stopChatDictation();
    }
  }, [currentPath, stopAllLiveAudio, stopChatDictation]);

  useEffect(() => {
    if (!isOpen) {
      stopAllLiveAudio();
      stopChatDictation();
    }
  }, [isOpen, stopAllLiveAudio, stopChatDictation]);

  useEffect(() => {
    return () => {
      stopAllLiveAudio();
      stopChatDictation();
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    if (isOpen && activeTab === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior });
    }
  };

  useEffect(() => {
    scrollToBottom('smooth');
  }, [messages, loading, isOpen, activeTab]);

  useEffect(() => {
    if (isOpen && activeTab === 'voice') {
      liveTranscriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [liveTranscripts, liveInterimText, isOpen, activeTab]);

  const handleSendPrompt = useCallback(
    async (promptText?: string) => {
      const query = (promptText ?? input).trim();
      if (!query || loading) return;

      if (!promptText) {
        setInput('');
      }
      setActiveTab('chat');

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        text: query,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      const nextMessages = [...messages, userMsg];
      setMessages(nextMessages);
      setLoading(true);

      try {
        const historyPayload = nextMessages
          .filter((m) => m.id !== 'welcome-msg')
          .slice(-12)
          .map((m) => ({
            role: m.role,
            text: m.text,
          }));

        const activeDownload =
          typeof window !== 'undefined'
            ? (window as any).__brotherActiveDownload || undefined
            : undefined;

        const res = await fetch('/api/ai/agent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: query,
            history: historyPayload,
            lang,
            mode: chatMode,
            useSearch,
            activeDownload,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Google Gemini could not respond right now.');
        }

        const aiMsg: ChatMessage = {
          id: `ai-${Date.now()}`,
          role: 'model',
          text: data.reply || 'Here is the response from Gemini.',
          model: data.model,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          suggestedApps: Array.isArray(data.suggestedApps)
            ? data.suggestedApps
            : [],
          groundingSources: Array.isArray(data.groundingSources)
            ? data.groundingSources
            : [],
          animateTypewriter: true,
        };

        setMessages((prev) => [...prev, aiMsg]);
        if (Array.isArray(data.quickFollowUps) && data.quickFollowUps.length > 0) {
          setQuickPrompts(data.quickFollowUps);
        }
      } catch (err: any) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'model',
            text:
              lang === 'bn'
                ? `দুঃখিত, জেমিনি সংযোগে সমস্যা হয়েছে: ${err?.message || 'আবার চেষ্টা করুন'}`
                : `Gemini API Error: ${err?.message || 'Please try again.'}`,
            timestamp: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            animateTypewriter: true,
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [input, loading, messages, lang, chatMode, useSearch]
  );

  useEffect(() => {
    const handleOpenEvent = (e: Event) => {
      setIsOpen(true);
      const customEvent = e as CustomEvent<{ initialPrompt?: string }>;
      if (customEvent.detail?.initialPrompt) {
        handleSendPrompt(customEvent.detail.initialPrompt);
      }
    };
    window.addEventListener('open-brother-ai-agent', handleOpenEvent);
    return () => {
      window.removeEventListener('open-brother-ai-agent', handleOpenEvent);
    };
  }, [handleSendPrompt]);

  const handleMessageTypingComplete = (msgId: string) => {
    setCompletedMessageIds((prev) => ({ ...prev, [msgId]: true }));
    scrollToBottom('smooth');
  };

  const handleResetChat = () => {
    setCompletedMessageIds({});
    setMessages([]);
  };

  // --- Inline Mic Dictation straight into Chat Input (gemini-3.5-transcribe-live) ---
  const toggleChatDictation = async () => {
    if (isDictatingToChat) {
      stopChatDictation();
      return;
    }

    try {
      setDictatingLoading(true);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chatDictationStreamRef.current = stream;

      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(
        `${wsProto}//${window.location.host}/api/ai/live-ws?mode=transcribe&lang=${lang}`
      );
      chatDictationWsRef.current = ws;

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx({ sampleRate: 16000 });
      chatDictationCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const processor = audioCtx.createScriptProcessor(4096, 1, 1);
      chatDictationProcRef.current = processor;

      source.connect(processor);
      processor.connect(audioCtx.destination);

      ws.onopen = () => {
        setDictatingLoading(false);
        setIsDictatingToChat(true);
      };

      processor.onaudioprocess = (e) => {
        if (ws.readyState === WebSocket.OPEN) {
          const base64 = float32ToPcm16Base64(e.inputBuffer.getChannelData(0));
          ws.send(JSON.stringify({ audio: base64 }));
        }
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.transcript) {
            setInput((prev) =>
              prev ? `${prev.trim()} ${msg.transcript.trim()}` : msg.transcript.trim()
            );
          }
          if (msg.error) {
            stopChatDictation();
          }
        } catch {}
      };

      ws.onerror = () => stopChatDictation();
      ws.onclose = () => {
        setIsDictatingToChat(false);
        setDictatingLoading(false);
      };
    } catch {
      stopChatDictation();
    }
  };

  // --- Live Bidirectional Voice Conversation (gemini-4-live) ---
  const startLiveVoiceConversation = async () => {
    stopAllLiveAudio();
    setLiveError(null);
    setLiveStatus('connecting');
    setIsMicMuted(false);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const inputCtx = new AudioCtx({ sampleRate: 16000 });
      const outputCtx = new AudioCtx({ sampleRate: 24000 });
      inputAudioCtxRef.current = inputCtx;
      outputAudioCtxRef.current = outputCtx;
      nextPlaybackTimeRef.current = 0;

      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(
        `${wsProto}//${window.location.host}/api/ai/live-ws?mode=conversation&lang=${lang}&voice=${encodeURIComponent(
          selectedVoice
        )}`
      );
      liveWsRef.current = ws;

      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      micProcRef.current = processor;

      source.connect(processor);
      processor.connect(inputCtx.destination);

      processor.onaudioprocess = (e) => {
        if (ws.readyState === WebSocket.OPEN && !isMicMutedRef.current) {
          const base64 = float32ToPcm16Base64(e.inputBuffer.getChannelData(0));
          ws.send(JSON.stringify({ audio: base64 }));
        }
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.ready) {
            setLiveStatus('connected');
          }
          if (msg.error) {
            setLiveError(msg.error);
            setLiveStatus('error');
          }
          if (msg.interrupted) {
            activeOutputSourcesRef.current.forEach((src) => {
              try {
                src.stop();
              } catch {}
            });
            activeOutputSourcesRef.current.clear();
            if (outputAudioCtxRef.current) {
              nextPlaybackTimeRef.current = outputAudioCtxRef.current.currentTime;
            }
          }
          if (msg.audio && outputAudioCtxRef.current) {
            const ctx = outputAudioCtxRef.current;
            if (ctx.state === 'suspended') {
              ctx.resume().catch(() => {});
            }
            const floatSamples = decodePcm16Base64ToFloat32(msg.audio);
            const buffer = ctx.createBuffer(1, floatSamples.length, 24000);
            buffer.copyToChannel(floatSamples, 0);
            const bufSource = ctx.createBufferSource();
            bufSource.buffer = buffer;
            bufSource.connect(ctx.destination);

            const startAt = Math.max(ctx.currentTime, nextPlaybackTimeRef.current);
            bufSource.start(startAt);
            nextPlaybackTimeRef.current = startAt + buffer.duration;
            activeOutputSourcesRef.current.add(bufSource);
            bufSource.onended = () => {
              activeOutputSourcesRef.current.delete(bufSource);
            };
          }
          if (msg.inputTranscript) {
            const chunkText = String(msg.inputTranscript);
            setLiveTranscripts((prev) => {
              const last = prev[prev.length - 1];
              if (last && last.speaker === 'user') {
                return [
                  ...prev.slice(0, -1),
                  { ...last, text: `${last.text}${chunkText}` },
                ];
              }
              return [
                ...prev,
                {
                  id: `u-${Date.now()}`,
                  speaker: 'user',
                  text: chunkText,
                  timestamp: new Date().toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  }),
                },
              ];
            });
          }
          if (msg.outputTranscript) {
            const chunkText = String(msg.outputTranscript);
            setLiveTranscripts((prev) => {
              const last = prev[prev.length - 1];
              if (last && last.speaker === 'gemini') {
                return [
                  ...prev.slice(0, -1),
                  { ...last, text: `${last.text}${chunkText}` },
                ];
              }
              return [
                ...prev,
                {
                  id: `g-${Date.now()}`,
                  speaker: 'gemini',
                  text: chunkText,
                  timestamp: new Date().toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  }),
                },
              ];
            });
          }
        } catch {}
      };

      ws.onerror = () => {
        setLiveError(
          lang === 'bn'
            ? 'লাইভ ভয়েস সংযোগ ব্যর্থ হয়েছে। আবার চেষ্টা করুন।'
            : 'Live voice WebSocket connection failed.'
        );
        setLiveStatus('error');
      };

      ws.onclose = () => {
        setLiveStatus((prev) => (prev === 'error' ? 'error' : 'idle'));
      };
    } catch (err: any) {
      stopAllLiveAudio();
      setLiveError(
        err?.message ||
          (lang === 'bn'
            ? 'মাইক্রোফোন পারমিশন পাওয়া যায়নি।'
            : 'Microphone permission denied or unavailable.')
      );
      setLiveStatus('error');
    }
  };

  const handleSendTextToLiveCall = (e: React.FormEvent) => {
    e.preventDefault();
    const txt = liveTextInput.trim();
    if (!txt || liveWsRef.current?.readyState !== WebSocket.OPEN) return;
    liveWsRef.current.send(JSON.stringify({ text: txt }));
    setLiveTranscripts((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        speaker: 'user',
        text: txt,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      },
    ]);
    setLiveTextInput('');
  };

  // --- Live Streaming Transcription Mode (gemini-3.5-transcribe-live) ---
  const startLiveSpeechTranscription = async () => {
    if (isLiveTranscribing) {
      stopAllLiveAudio();
      return;
    }

    stopAllLiveAudio();
    setTranscribeError(null);
    setTranscribeInterim('');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const inputCtx = new AudioCtx({ sampleRate: 16000 });
      inputAudioCtxRef.current = inputCtx;

      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(
        `${wsProto}//${window.location.host}/api/ai/live-ws?mode=transcribe&lang=${lang}`
      );
      liveWsRef.current = ws;

      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      micProcRef.current = processor;

      source.connect(processor);
      processor.connect(inputCtx.destination);

      ws.onopen = () => {
        setIsLiveTranscribing(true);
      };

      processor.onaudioprocess = (e) => {
        if (ws.readyState === WebSocket.OPEN) {
          const base64 = float32ToPcm16Base64(e.inputBuffer.getChannelData(0));
          ws.send(JSON.stringify({ audio: base64 }));
        }
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.error) {
            setTranscribeError(msg.error);
            stopAllLiveAudio();
          }
          if (msg.interimTranscript) {
            setTranscribeInterim(msg.interimTranscript);
          }
          if (msg.transcript) {
            setTranscribeInterim('');
            setTranscribeResult((prev) =>
              prev ? `${prev.trim()} ${msg.transcript.trim()}` : msg.transcript.trim()
            );
          }
        } catch {}
      };

      ws.onerror = () => {
        setTranscribeError(
          lang === 'bn'
            ? 'লাইভ ট্রান্সক্রিপশন সংযোগ ব্যর্থ হয়েছে।'
            : 'Live transcription connection error.'
        );
        stopAllLiveAudio();
      };
    } catch (err: any) {
      stopAllLiveAudio();
      setTranscribeError(err?.message || 'Microphone access denied.');
    }
  };

  // --- Audio File Upload Transcription (gemini-3.5-transcribe) ---
  const handleAudioFileUpload = async (file: File) => {
    setTranscribeError(null);
    setIsUploadingAudio(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/ai/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base64Data: dataUrl,
          mimeType: file.type || 'audio/mp3',
          languageHint: 'auto',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to transcribe audio.');
      }
      setTranscribeResult((prev) =>
        prev ? `${prev.trim()}\n\n${data.transcript}` : data.transcript
      );
    } catch (err: any) {
      setTranscribeError(err?.message || 'Audio transcription failed.');
    } finally {
      setIsUploadingAudio(false);
    }
  };

  // --- Video-to-Text Handler ---
  const handleSelectVideoFile = (file: File) => {
    setVideoError(null);
    if (file.size > 38 * 1024 * 1024) {
      setVideoError(
        lang === 'bn'
          ? 'ভিডিও ফাইল সর্বোচ্চ 38 MB হতে হবে যাতে দ্রুত প্রসেস করা যায়।'
          : 'Please select a video file under 38 MB.'
      );
      return;
    }
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setVideoFile(file);
    setVideoPreviewUrl(URL.createObjectURL(file));
    setVideoResultText('');
  };

  const handleExtractVideoToText = async () => {
    if (!videoFile || extractingVideo) return;
    setVideoError(null);
    setExtractingVideo(true);

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = reject;
        reader.readAsDataURL(videoFile);
      });

      const res = await fetch('/api/ai/video-to-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base64Data: dataUrl,
          mimeType: videoFile.type || 'video/mp4',
          mode: videoMode,
          customPrompt: videoCustomPrompt.trim() || undefined,
          lang,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Video-to-Text extraction failed.');
      }
      setVideoResultText(data.text || '');
    } catch (err: any) {
      setVideoError(err?.message || 'Failed to extract text from video.');
    } finally {
      setExtractingVideo(false);
    }
  };

  // Hide AI agent on admin routes
  const isAdminArea =
    currentPath.startsWith('/admin') ||
    currentPath.startsWith('/brother-control-portal') ||
    currentPath.startsWith('/secure-admin-portal');
  if (isAdminArea) {
    return null;
  }

  return (
    <>
      {/* Floating Bottom-Right Google Gemini AI Button + Occasional Subtle Suggestions */}
      <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2">
        <AnimatePresence>
          {showSuggestionPopup && !isOpen && (
            <motion.div
              key="ai-suggestion-popup"
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18, ease: EASE_4K }}
              className={`w-[260px] rounded-2xl border p-3 shadow-2xl space-y-2 ${
                isDark
                  ? 'bg-[#0B1220]/96 border-emerald-500/30 text-slate-100 backdrop-blur-md'
                  : 'bg-white/96 border-slate-200 text-slate-900 backdrop-blur-md'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold flex items-center gap-1.5 text-emerald-400">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'bn' ? 'সাহায্য লাগবে?' : 'Need help?'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    suggestionDismissedRef.current = true;
                    setShowSuggestionPopup(false);
                  }}
                  aria-label="Dismiss suggestions"
                  className="p-0.5 rounded text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex flex-col gap-1.5">
                {activeSuggestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      setShowSuggestionPopup(false);
                      setIsOpen(true);
                      handleSendPrompt(q);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[11px] transition-colors cursor-pointer ${
                      isDark
                        ? 'bg-white/5 hover:bg-emerald-500/15 border-white/10 hover:border-emerald-500/40 text-slate-200'
                        : 'bg-slate-50 hover:bg-emerald-50 border-slate-200 hover:border-emerald-400 text-slate-700'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={() => {
            setShowSuggestionPopup(false);
            setIsOpen((prev) => !prev);
          }}
          className="group relative flex items-center gap-2 px-3.5 py-2 rounded-full brand-gradient-bg text-slate-950 font-bold text-xs shadow-xl shadow-emerald-500/25 border border-white/40 cursor-pointer btn-stylish-press"
          aria-label="Open Google Gemini AI Assistant"
        >
          <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-slate-950 text-emerald-400">
            <Sparkles className="w-3.5 h-3.5" />
            <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
            </span>
          </span>
          <span className="font-display font-extrabold text-xs pr-1">
            {lang === 'bn' ? 'Gemini এআই' : 'Gemini AI'}
          </span>
        </button>
      </div>

      {/* Expandable Google Gemini AI Suite Drawer / Modal */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="ai-agent-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: EASE_4K }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end justify-center sm:justify-end p-0 sm:p-4"
            onClick={() => setIsOpen(false)}
          >
            <motion.div
              key="ai-agent-panel"
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.18, ease: EASE_4K }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full sm:max-w-xl h-[86vh] sm:h-[630px] sm:rounded-2xl rounded-t-2xl flex flex-col overflow-hidden shadow-2xl border ${
                isDark
                  ? 'bg-[#0B1220] border-emerald-500/30 text-slate-100 shadow-emerald-950/50'
                  : 'bg-white border-slate-200 text-slate-900 shadow-slate-900/15'
              }`}
            >
              {/* Header */}
              <div
                className={`px-4 sm:px-5 py-3.5 border-b flex items-center justify-between gap-3 ${
                  isDark
                    ? 'border-white/10 bg-gradient-to-r from-emerald-500/10 via-cyan-500/10 to-transparent'
                    : 'border-slate-200 bg-gradient-to-r from-emerald-50 via-cyan-50 to-white'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl brand-gradient-bg flex items-center justify-center text-slate-950 shadow-md shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm sm:text-base font-bold font-display truncate">
                        Google Gemini AI
                      </h3>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-mono text-[10px] uppercase shrink-0">
                        4 Hydrogen · Live
                      </span>
                    </div>
                    <p
                      className={`text-[11px] truncate ${
                        isDark ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {lang === 'bn'
                        ? 'চ্যাট · লাইভ ভয়েস · বাংলা/ইংরেজি ট্রান্সক্রিপশন · ভিডিও -> টেক্সট'
                        : 'Chat · Google Search · Live Voice · Audio & Video-to-Text'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {activeTab === 'chat' && (
                    <button
                      type="button"
                      onClick={handleResetChat}
                      title="Reset conversation"
                      className={`p-2 rounded-xl transition-colors cursor-pointer ${
                        isDark
                          ? 'text-slate-400 hover:text-white hover:bg-white/10'
                          : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className={`p-2 rounded-xl transition-colors cursor-pointer ${
                      isDark
                        ? 'text-slate-400 hover:text-white hover:bg-white/10'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* 4 Main Workspace Tabs */}
              <div
                className={`px-3 sm:px-4 py-2 border-b grid grid-cols-4 gap-1.5 ${
                  isDark
                    ? 'border-white/10 bg-[#080D17]'
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                {[
                  {
                    id: 'chat' as const,
                    icon: MessageSquarePlus,
                    label: lang === 'bn' ? 'চ্যাট' : 'Chat',
                  },
                  {
                    id: 'voice' as const,
                    icon: Mic,
                    label: lang === 'bn' ? 'ভয়েস' : 'Voice Live',
                  },
                  {
                    id: 'video' as const,
                    icon: Video,
                    label: lang === 'bn' ? 'ভিডিও->টেক্সট' : 'Video->Text',
                  },
                  {
                    id: 'how-it-works' as const,
                    icon: HelpCircle,
                    label: lang === 'bn' ? 'গাইড' : 'Guide',
                  },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        if (tab.id !== 'voice') {
                          stopAllLiveAudio();
                        }
                        setActiveTab(tab.id);
                      }}
                      className={`py-2 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'brand-gradient-bg text-slate-950 shadow-sm'
                          : isDark
                          ? 'bg-white/5 text-slate-300 hover:text-white hover:bg-white/10'
                          : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* =========================
                  TAB 1: GEMINI MULTILINGUAL CHAT
                 ========================= */}
              {activeTab === 'chat' && (
                <>
                  {/* Model & Search Control Strip */}
                  <div
                    className={`px-3.5 py-2 border-b flex items-center justify-between gap-2 text-[11px] overflow-x-auto no-scrollbar ${
                      isDark
                        ? 'border-white/10 bg-[#0A101C]'
                        : 'border-slate-200 bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setChatMode('hydrogen')}
                        className={`px-2.5 py-1 rounded-md font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                          chatMode === 'hydrogen'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                            : isDark
                            ? 'text-slate-400 hover:text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>{lang === 'bn' ? 'স্মার্ট' : 'Smart'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setChatMode('thinking')}
                        className={`px-2.5 py-1 rounded-md font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                          chatMode === 'thinking'
                            ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
                            : isDark
                            ? 'text-slate-400 hover:text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Brain className="w-3 h-3" />
                        <span>{lang === 'bn' ? 'ডিপ থিংক' : 'Deep Think'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setChatMode('fast')}
                        className={`px-2.5 py-1 rounded-md font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                          chatMode === 'fast'
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                            : isDark
                            ? 'text-slate-400 hover:text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Zap className="w-3 h-3" />
                        <span>{lang === 'bn' ? 'ফাস্ট' : 'Fast'}</span>
                      </button>
                    </div>

                    {chatMode !== 'fast' && (
                      <button
                        type="button"
                        onClick={() => setUseSearch((s) => !s)}
                        className={`px-2.5 py-1 rounded-md font-mono text-[10px] font-bold inline-flex items-center gap-1 border transition-colors shrink-0 cursor-pointer ${
                          useSearch
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                            : isDark
                            ? 'bg-white/5 border-white/10 text-slate-400'
                            : 'bg-white border-slate-300 text-slate-500'
                        }`}
                      >
                        <Globe className="w-3 h-3" />
                        <span>Google Search {useSearch ? 'ON' : 'OFF'}</span>
                      </button>
                    )}
                  </div>

                  {/* Messages Stream */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {messages.length === 0 && !loading && (
                      <div
                        className={`h-full min-h-[200px] flex flex-col items-center justify-center text-center p-6 rounded-2xl border space-y-3 ${
                          isDark
                            ? 'bg-[#0C1424]/70 border-slate-800 text-slate-300'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <div className="w-11 h-11 rounded-2xl brand-gradient-bg flex items-center justify-center text-slate-950 shadow-md">
                          <Sparkles className="w-5 h-5" />
                        </div>
                        <div className="space-y-1 max-w-sm">
                          <h4 className="text-sm font-bold font-display">
                            {lang === 'bn'
                              ? 'Brother Store RK এআই অ্যাসিস্ট্যান্ট'
                              : 'Brother Store RK Assistant'}
                          </h4>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            {lang === 'bn'
                              ? 'বাংলা, ইংরেজি বা বাংলিশে অ্যাপের ভার্সন, সাইজ, আপডেট বা ডাউনলোড লিংক সম্পর্কে প্রশ্ন করুন।'
                              : 'Ask in English, Bengali, or Banglish about available apps, versions, sizes, updates, or download instructions.'}
                          </p>
                        </div>
                      </div>
                    )}
                    {messages.map((msg) => {
                      const shouldAnimate =
                        msg.role === 'model' &&
                        Boolean(msg.animateTypewriter) &&
                        !completedMessageIds[msg.id];
                      const showExtras =
                        !msg.animateTypewriter || Boolean(completedMessageIds[msg.id]);

                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${
                            msg.role === 'user' ? 'items-end' : 'items-start'
                          }`}
                        >
                          <div
                            className={`max-w-[92%] rounded-2xl px-4 py-3 text-xs space-y-1.5 ${
                              msg.role === 'user'
                                ? 'brand-gradient-bg text-slate-950 font-semibold rounded-br-xs shadow-sm'
                                : isDark
                                ? 'bg-[#121B2E] border border-slate-800 text-slate-200 rounded-bl-xs'
                                : 'bg-slate-100 border border-slate-200 text-slate-800 rounded-bl-xs'
                            }`}
                          >
                            <div className="space-y-1">
                              {msg.role === 'user' ? (
                                <p className="whitespace-pre-wrap">{msg.text}</p>
                              ) : (
                                <TypewriterMessageContent
                                  messageId={msg.id}
                                  fullText={msg.text}
                                  animate={shouldAnimate}
                                  lang={lang}
                                  isDark={isDark}
                                  onStreamProgress={() => scrollToBottom('auto')}
                                  onComplete={handleMessageTypingComplete}
                                />
                              )}
                            </div>

                            {/* Google Search Grounding Sources */}
                            {showExtras &&
                              msg.groundingSources &&
                              msg.groundingSources.length > 0 && (
                                <div
                                  className={`pt-2 mt-2 border-t space-y-1.5 ${
                                    isDark ? 'border-white/10' : 'border-slate-200'
                                  }`}
                                >
                                  <div className="text-[10px] font-mono uppercase text-cyan-400 flex items-center gap-1">
                                    <Globe className="w-3 h-3" />
                                    <span>
                                      {lang === 'bn'
                                        ? 'গুগল সার্চ সোর্স:'
                                        : 'Google Search Sources:'}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {msg.groundingSources.map((src, sIdx) => (
                                      <a
                                        key={sIdx}
                                        href={src.uri}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] border truncate max-w-[230px] transition-colors ${
                                          isDark
                                            ? 'bg-black/30 border-slate-700 text-cyan-300 hover:border-cyan-400'
                                            : 'bg-white border-slate-300 text-cyan-700 hover:border-cyan-500'
                                        }`}
                                      >
                                        <span className="truncate">{src.title}</span>
                                        <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                                      </a>
                                    ))}
                                  </div>
                                </div>
                              )}

                            {/* Suggested Brother Store Apps */}
                            {showExtras &&
                              msg.suggestedApps &&
                              msg.suggestedApps.length > 0 && (
                                <div
                                  className={`pt-2 mt-2 border-t space-y-2 ${
                                    isDark ? 'border-white/10' : 'border-slate-200'
                                  }`}
                                >
                                  <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                                    {lang === 'bn'
                                      ? 'সরাসরি ডাউনলোড লিংক:'
                                      : 'Direct Verified App Links:'}
                                  </div>
                                  {msg.suggestedApps.map((app) => (
                                    <div
                                      key={app.id}
                                      className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                                        isDark
                                          ? 'bg-black/30 border-white/10'
                                          : 'bg-white border-slate-200'
                                      }`}
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-900 border border-slate-700 shrink-0 flex items-center justify-center">
                                          {app.iconUrl ? (
                                            <img
                                              src={app.iconUrl}
                                              alt={app.name}
                                              referrerPolicy="no-referrer"
                                              className="w-full h-full object-cover"
                                            />
                                          ) : (
                                            <Package className="w-4 h-4 text-emerald-400" />
                                          )}
                                        </div>
                                        <div className="min-w-0">
                                          <div
                                            className={`font-bold truncate text-xs ${
                                              isDark ? 'text-white' : 'text-slate-900'
                                            }`}
                                          >
                                            {app.name}
                                          </div>
                                          <div className="text-[10px] font-mono text-slate-400 truncate">
                                            v{app.versionName} · {formatBytes(app.fileSize)}
                                          </div>
                                        </div>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setIsOpen(false);
                                          navigate(`/app/${app.slug}`);
                                        }}
                                        className="px-2.5 py-1.5 rounded-lg brand-gradient-bg text-slate-950 font-bold text-[11px] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                                      >
                                        <span>APK</span>
                                        <ExternalLink className="w-3 h-3" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                          </div>

                          <div className="flex items-center gap-2 mt-1 px-1">
                            <span className="text-[10px] font-mono text-slate-500">
                              {msg.role === 'user' ? 'You' : 'Gemini'} · {msg.timestamp}
                            </span>
                            {msg.role === 'model' && (
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(msg.text);
                                  setCopiedMsgId(msg.id);
                                  setTimeout(() => setCopiedMsgId(null), 1800);
                                }}
                                className="text-[10px] font-mono text-slate-400 hover:text-emerald-400 inline-flex items-center gap-1 cursor-pointer"
                              >
                                {copiedMsgId === msg.id ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-400" />
                                    <span className="text-emerald-400">Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {loading && (
                      <div className="flex items-start gap-2">
                        <div
                          className={`px-4 py-3 rounded-2xl border text-xs text-emerald-400 flex items-center gap-2 ${
                            isDark
                              ? 'bg-[#121B2E] border-slate-800'
                              : 'bg-slate-100 border-slate-200'
                          }`}
                        >
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>
                            {lang === 'bn'
                              ? 'Gemini চিন্তা করে উত্তর লিখছে...'
                              : 'Gemini is thinking...'}
                          </span>
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Quick Prompt Chips */}
                  <div
                    className={`px-3.5 py-2 border-t overflow-x-auto flex items-center gap-2 no-scrollbar ${
                      isDark
                        ? 'border-white/10 bg-[#080D17]'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    {quickPrompts.map((q, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={loading}
                        onClick={() => handleSendPrompt(q)}
                        className={`px-3 py-1.5 rounded-lg border text-[11px] whitespace-nowrap transition-colors shrink-0 cursor-pointer ${
                          isDark
                            ? 'bg-white/5 hover:bg-emerald-500/15 border-white/10 hover:border-emerald-500/40 text-slate-300 hover:text-emerald-300'
                            : 'bg-white hover:bg-emerald-50 border-slate-200 hover:border-emerald-400 text-slate-700 hover:text-emerald-700'
                        }`}
                      >
                        {q}
                      </button>
                    ))}
                  </div>

                  {/* Chat Input + Live Voice Dictation Mic */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (isDictatingToChat) stopChatDictation();
                      handleSendPrompt();
                    }}
                    className={`p-3 border-t flex items-center gap-2 ${
                      isDark
                        ? 'border-white/10 bg-[#070B12]'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={toggleChatDictation}
                      disabled={dictatingLoading || loading}
                      title={
                        lang === 'bn'
                          ? 'ভয়েস দিয়ে লিখুন (বাংলা/ইংরেজি)'
                          : 'Dictate message with voice'
                      }
                      className={`p-2.5 rounded-xl border transition-colors shrink-0 cursor-pointer ${
                        isDictatingToChat
                          ? 'bg-rose-500 text-white border-rose-400 animate-pulse'
                          : isDark
                          ? 'bg-[#0C1322] border-slate-700 text-emerald-400 hover:border-emerald-400'
                          : 'bg-slate-100 border-slate-300 text-emerald-600 hover:border-emerald-500'
                      }`}
                    >
                      {dictatingLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : isDictatingToChat ? (
                        <MicOff className="w-4 h-4" />
                      ) : (
                        <Mic className="w-4 h-4" />
                      )}
                    </button>

                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder={
                        isDictatingToChat
                          ? lang === 'bn'
                            ? 'শুনছি... বাংলা বা ইংরেজিতে বলুন...'
                            : 'Listening... speak in any language...'
                          : lang === 'bn'
                          ? 'যেকোনো প্রশ্ন লিখুন বা মাইকে বলুন...'
                          : 'Ask Gemini anything or tap mic...'
                      }
                      className={`flex-1 px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none focus:border-emerald-400 ${
                        isDark
                          ? 'bg-[#0C1322] border-slate-700 text-white placeholder:text-slate-500'
                          : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400'
                      }`}
                    />
                    <button
                      type="submit"
                      disabled={loading || !input.trim()}
                      className="p-2.5 rounded-xl brand-gradient-bg text-slate-950 font-bold disabled:opacity-40 transition-opacity shrink-0 cursor-pointer"
                      aria-label="Send message to Gemini"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </>
              )}

              {/* =========================
                  TAB 2: VOICE CONVERSATIONS & TRANSCRIPTION
                 ========================= */}
              {activeTab === 'voice' && (
                <div className="flex-1 flex flex-col overflow-hidden">
                  {/* Sub-mode switcher: Live Voice Call vs Speech-to-Text Transcriber */}
                  <div
                    className={`px-4 py-2.5 border-b flex items-center gap-2 ${
                      isDark ? 'border-white/10 bg-[#0A101C]' : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        stopAllLiveAudio();
                        setVoiceSubMode('conversation');
                      }}
                      className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        voiceSubMode === 'conversation'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                          : isDark
                          ? 'text-slate-400 hover:text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'bn'
                          ? 'লাইভ ভয়েস কল (Gemini Live)'
                          : 'Live Voice Call'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        stopAllLiveAudio();
                        setVoiceSubMode('transcribe');
                      }}
                      className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        voiceSubMode === 'transcribe'
                          ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
                          : isDark
                          ? 'text-slate-400 hover:text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <FileAudio className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'bn'
                          ? 'ভয়েস -> টেক্সট ট্রান্সক্রিপ্ট'
                          : 'Voice-to-Text Transcriber'}
                      </span>
                    </button>
                  </div>

                  {voiceSubMode === 'conversation' ? (
                    <div className="flex-1 flex flex-col overflow-hidden p-4 gap-3">
                      {/* Controls Card */}
                      <div
                        className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                          isDark
                            ? 'bg-[#121B2E] border-slate-800'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center border ${
                              liveStatus === 'connected'
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-400'
                                : 'bg-slate-800/60 border-slate-700 text-slate-400'
                            }`}
                          >
                            {liveStatus === 'connecting' ? (
                              <Loader2 className="w-5 h-5 animate-spin text-cyan-400" />
                            ) : liveStatus === 'connected' ? (
                              <Volume2 className="w-5 h-5 animate-pulse" />
                            ) : (
                              <Phone className="w-5 h-5" />
                            )}
                          </div>
                          <div>
                            <div className="text-xs font-bold">
                              {liveStatus === 'connected'
                                ? lang === 'bn'
                                  ? 'Gemini শুনছে — বাংলা বা ইংরেজিতে কথা বলুন'
                                  : 'Gemini is listening — Speak now'
                                : liveStatus === 'connecting'
                                ? lang === 'bn'
                                  ? 'লাইভ ভয়েস সংযুক্ত হচ্ছে...'
                                  : 'Connecting Gemini Live...'
                                : lang === 'bn'
                                ? 'রিয়েল-টাইম ভয়েস কথোপকথন'
                                : 'Real-Time Gemini Voice Conversation'}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {lang === 'bn'
                                ? 'কথা বলার সাথে সাথে জেমিনির উত্তর শুনবেন ও লেখা দেখবেন'
                                : 'All languages supported with live bilingual transcripts'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            disabled={liveStatus === 'connected' || liveStatus === 'connecting'}
                            value={selectedVoice}
                            onChange={(e) => setSelectedVoice(e.target.value)}
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-mono ${
                              isDark
                                ? 'bg-[#080D17] border-slate-700 text-white'
                                : 'bg-white border-slate-300 text-slate-900'
                            }`}
                          >
                            {GEMINI_VOICES.map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.label}
                              </option>
                            ))}
                          </select>

                          {liveStatus === 'connected' || liveStatus === 'connecting' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => setIsMicMuted((m) => !m)}
                                className={`px-3 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                                  isMicMuted
                                    ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                                    : isDark
                                    ? 'bg-slate-800 border-slate-700 text-white'
                                    : 'bg-white border-slate-300 text-slate-800'
                                }`}
                              >
                                {isMicMuted ? (
                                  <MicOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Mic className="w-3.5 h-3.5" />
                                )}
                                <span>{isMicMuted ? 'Muted' : 'Mic On'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={stopAllLiveAudio}
                                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <PhoneOff className="w-3.5 h-3.5" />
                                <span>{lang === 'bn' ? 'শেষ করুন' : 'End'}</span>
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={startLiveVoiceConversation}
                              className="px-4 py-1.5 rounded-lg brand-gradient-bg text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>{lang === 'bn' ? 'কথা বলা শুরু করুন' : 'Start Call'}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {liveError && (
                        <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-400 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{liveError}</span>
                        </div>
                      )}

                      {/* Live Conversation Transcript Stream */}
                      <div
                        className={`flex-1 overflow-y-auto rounded-xl border p-3.5 space-y-3 ${
                          isDark
                            ? 'bg-[#080D17] border-slate-800'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        {liveTranscripts.length === 0 ? (
                          <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-400 space-y-2 py-8">
                            <Mic className="w-8 h-8 text-emerald-400/60" />
                            <p className="max-w-xs leading-relaxed">
                              {lang === 'bn'
                                ? '"কথা বলা শুরু করুন" বাটনে চাপ দিয়ে বাংলা, ইংরেজি বা যেকোনো ভাষায় কথা বলুন। আপনার বলা কথা এবং Gemini-এর উত্তর এখানে লাইভ লেখা উঠবে!'
                                : 'Click "Start Call" and speak in Bengali, English, or any language. Both your speech and Gemini responses appear transcribed live here.'}
                            </p>
                          </div>
                        ) : (
                          liveTranscripts.map((entry) => (
                            <div
                              key={entry.id}
                              className={`flex flex-col ${
                                entry.speaker === 'user' ? 'items-end' : 'items-start'
                              }`}
                            >
                              <div
                                className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs ${
                                  entry.speaker === 'user'
                                    ? 'brand-gradient-bg text-slate-950 font-semibold'
                                    : isDark
                                    ? 'bg-[#121B2E] border border-slate-800 text-slate-100'
                                    : 'bg-white border border-slate-200 text-slate-800'
                                }`}
                              >
                                <div className="text-[10px] font-mono opacity-75 mb-0.5">
                                  {entry.speaker === 'user'
                                    ? lang === 'bn'
                                      ? 'আপনি (বলা কথা)'
                                      : 'You (Spoken)'
                                    : 'Gemini Live'}{' '}
                                  · {entry.timestamp}
                                </div>
                                <p className="whitespace-pre-wrap leading-relaxed">
                                  {entry.text}
                                </p>
                              </div>
                            </div>
                          ))
                        )}
                        <div ref={liveTranscriptEndRef} />
                      </div>

                      {/* Optional text prompt during live voice call */}
                      {liveStatus === 'connected' && (
                        <form onSubmit={handleSendTextToLiveCall} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={liveTextInput}
                            onChange={(e) => setLiveTextInput(e.target.value)}
                            placeholder={
                              lang === 'bn'
                                ? 'কলের মধ্যে লিখেও বার্তা পাঠান...'
                                : 'Or send text into live conversation...'
                            }
                            className={`flex-1 px-3 py-2 rounded-xl border text-xs focus:outline-none ${
                              isDark
                                ? 'bg-[#080D17] border-slate-700 text-white'
                                : 'bg-white border-slate-300 text-slate-900'
                            }`}
                          />
                          <button
                            type="submit"
                            disabled={!liveTextInput.trim()}
                            className="p-2 rounded-xl brand-gradient-bg text-slate-950 font-bold disabled:opacity-40 cursor-pointer"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                        </form>
                      )}
                    </div>
                  ) : (
                    /* Sub-mode: Dedicated Live & File Audio Transcription */
                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                      <div
                        className={`p-4 rounded-xl border space-y-3 ${
                          isDark
                            ? 'bg-[#121B2E] border-slate-800'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="text-xs font-bold">
                          {lang === 'bn'
                            ? 'বাংলা, ইংরেজি ও সব ভাষার ভয়েস থেকে টেক্সট (Audio Transcription)'
                            : 'Multilingual Speech-to-Text Transcription (Bangla, English & All Languages)'}
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          {lang === 'bn'
                            ? 'সরাসরি মাইক্রোফোনে কথা বলুন অথবা যেকোনো অডিও ফাইল (MP3, WAV, M4A, WEBM) আপলোড করুন — Gemini সাথে সাথে নির্ভুলভাবে টেক্সট লিখে দেবে।'
                            : 'Speak live into your mic or upload an audio clip to transcribe Bengali, English, or any language accurately.'}
                        </p>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            onClick={startLiveSpeechTranscription}
                            className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer ${
                              isLiveTranscribing
                                ? 'bg-rose-600 text-white animate-pulse'
                                : 'brand-gradient-bg text-slate-950'
                            }`}
                          >
                            {isLiveTranscribing ? (
                              <>
                                <MicOff className="w-4 h-4" />
                                <span>
                                  {lang === 'bn' ? 'রেকর্ডিং বন্ধ করুন' : 'Stop Live Mic'}
                                </span>
                              </>
                            ) : (
                              <>
                                <Mic className="w-4 h-4" />
                                <span>
                                  {lang === 'bn' ? 'লাইভ ভয়েস থেকে লিখুন' : 'Start Live Transcribe'}
                                </span>
                              </>
                            )}
                          </button>

                          <label
                            className={`px-4 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer ${
                              isDark
                                ? 'border-slate-700 bg-[#080D17] text-slate-200 hover:border-cyan-400'
                                : 'border-slate-300 bg-white text-slate-800 hover:border-cyan-500'
                            }`}
                          >
                            {isUploadingAudio ? (
                              <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                            ) : (
                              <Upload className="w-4 h-4 text-cyan-400" />
                            )}
                            <span>
                              {isUploadingAudio
                                ? lang === 'bn'
                                  ? 'অডিও প্রসেস হচ্ছে...'
                                  : 'Transcribing...'
                                : lang === 'bn'
                                ? 'অডিও ফাইল আপলোড করুন'
                                : 'Upload Audio File'}
                            </span>
                            <input
                              type="file"
                              accept="audio/*"
                              className="hidden"
                              disabled={isUploadingAudio}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleAudioFileUpload(file);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                      </div>

                      {transcribeError && (
                        <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-400 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{transcribeError}</span>
                        </div>
                      )}

                      <div
                        className={`p-4 rounded-xl border space-y-3 min-h-[210px] flex flex-col ${
                          isDark
                            ? 'bg-[#080D17] border-slate-800'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono text-emerald-400 font-bold">
                            {lang === 'bn' ? 'ট্রান্সক্রিপ্ট আউটপুট:' : 'Transcribed Text:'}
                          </span>
                          <div className="flex items-center gap-2">
                            {transcribeResult && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(transcribeResult);
                                    setCopiedTranscript(true);
                                    setTimeout(() => setCopiedTranscript(false), 1800);
                                  }}
                                  className="px-2.5 py-1 rounded-md border border-slate-700 text-[11px] inline-flex items-center gap-1 hover:border-emerald-400 cursor-pointer"
                                >
                                  {copiedTranscript ? (
                                    <Check className="w-3 h-3 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                  <span>{copiedTranscript ? 'Copied' : 'Copy'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setInput(transcribeResult);
                                    setActiveTab('chat');
                                  }}
                                  className="px-2.5 py-1 rounded-md brand-gradient-bg text-slate-950 font-bold text-[11px] cursor-pointer"
                                >
                                  {lang === 'bn' ? 'চ্যাটে পাঠান' : 'Send to Chat'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setTranscribeResult('')}
                                  className="text-[11px] text-rose-400 hover:text-rose-300 cursor-pointer"
                                >
                                  Clear
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        <textarea
                          value={
                            transcribeInterim
                              ? `${transcribeResult}${transcribeResult ? ' ' : ''}${transcribeInterim}`
                              : transcribeResult
                          }
                          onChange={(e) => setTranscribeResult(e.target.value)}
                          rows={7}
                          placeholder={
                            lang === 'bn'
                              ? 'আপনার বলা বা আপলোড করা অডিওর লেখা এখানে প্রদর্শিত হবে...'
                              : 'Your transcribed speech or uploaded audio text appears here...'
                          }
                          className={`w-full flex-1 bg-transparent text-xs leading-relaxed focus:outline-none resize-none ${
                            isDark
                              ? 'text-slate-100 placeholder:text-slate-600'
                              : 'text-slate-900 placeholder:text-slate-400'
                          }`}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* =========================
                  TAB 3: VIDEO-TO-TEXT EXTRACTOR
                 ========================= */}
              {activeTab === 'video' && (
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  <div
                    className={`p-4 rounded-xl border space-y-3 ${
                      isDark
                        ? 'bg-[#121B2E] border-slate-800'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs sm:text-sm font-bold flex items-center gap-1.5">
                          <Video className="w-4 h-4 text-emerald-400" />
                          <span>
                            {lang === 'bn'
                              ? 'ভিডিও থেকে টেক্সট কনভার্টার (Video to Text)'
                              : 'Gemini Video-to-Text Extractor'}
                          </span>
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {lang === 'bn'
                            ? 'যেকোনো ভিডিও (MP4, WebM, MOV) আপলোড করলে Gemini ভিডিওর সব কথা, লেখা ও দৃশ্য বিশ্লেষণ করে টেক্সট বানিয়ে দেবে।'
                            : 'Upload any video clip (MP4, WebM, MOV) to transcribe dialogue, extract subtitles, or summarize in Bengali or English.'}
                        </p>
                      </div>
                    </div>

                    {/* Video File Picker */}
                    <label
                      className={`block p-4 rounded-xl border-2 border-dashed text-center cursor-pointer transition-colors ${
                        isDark
                          ? 'border-slate-700 hover:border-emerald-400 bg-[#080D17]'
                          : 'border-slate-300 hover:border-emerald-500 bg-white'
                      }`}
                    >
                      <input
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleSelectVideoFile(file);
                          e.target.value = '';
                        }}
                      />
                      <div className="flex flex-col items-center gap-1.5 text-xs">
                        <Upload className="w-6 h-6 text-emerald-400" />
                        <span className="font-bold">
                          {videoFile
                            ? `${videoFile.name} (${formatBytes(videoFile.size)})`
                            : lang === 'bn'
                            ? 'ভিডিও সিলেক্ট করতে এখানে ক্লিক করুন (সর্বোচ্চ 38 MB)'
                            : 'Click to select a video file (Max 38 MB)'}
                        </span>
                      </div>
                    </label>

                    {videoPreviewUrl && (
                      <video
                        controls
                        src={videoPreviewUrl}
                        className="w-full max-h-44 rounded-xl border border-slate-700 bg-black"
                      />
                    )}

                    {/* Output Mode Selector */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {[
                        {
                          id: 'transcript' as const,
                          icon: FileText,
                          label: lang === 'bn' ? 'সম্পূর্ণ কথা' : 'Transcript',
                        },
                        {
                          id: 'summary' as const,
                          icon: Sparkles,
                          label: lang === 'bn' ? 'সারাংশ' : 'Summary',
                        },
                        {
                          id: 'subtitles' as const,
                          icon: Subtitles,
                          label: lang === 'bn' ? 'টাইমলাইন' : 'Timestamps',
                        },
                        {
                          id: 'custom' as const,
                          icon: MessageSquarePlus,
                          label: lang === 'bn' ? 'নিজস্ব প্রশ্ন' : 'Custom',
                        },
                      ].map((m) => {
                        const MIcon = m.icon;
                        const active = videoMode === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setVideoMode(m.id)}
                            className={`py-2 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 border transition-colors cursor-pointer ${
                              active
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-400'
                                : isDark
                                ? 'bg-[#080D17] border-slate-800 text-slate-400 hover:text-white'
                                : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <MIcon className="w-3.5 h-3.5" />
                            <span>{m.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {videoMode === 'custom' && (
                      <input
                        type="text"
                        value={videoCustomPrompt}
                        onChange={(e) => setVideoCustomPrompt(e.target.value)}
                        placeholder={
                          lang === 'bn'
                            ? 'ভিডিও সম্পর্কে আপনার নির্দেশ লিখুন (যেমন: ভিডিওর সব বাংলা কথা লিখে দাও)...'
                            : 'Ask Gemini anything about this video...'
                        }
                        className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none ${
                          isDark
                            ? 'bg-[#080D17] border-slate-700 text-white'
                            : 'bg-white border-slate-300 text-slate-900'
                        }`}
                      />
                    )}

                    <button
                      type="button"
                      disabled={!videoFile || extractingVideo}
                      onClick={handleExtractVideoToText}
                      className="w-full py-2.5 px-4 rounded-xl brand-gradient-bg text-slate-950 font-bold text-xs flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
                    >
                      {extractingVideo ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>
                            {lang === 'bn'
                              ? 'Gemini ভিডিও বিশ্লেষণ করে টেক্সট বানাচ্ছে...'
                              : 'Extracting text from video...'}
                          </span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>
                            {lang === 'bn'
                              ? 'ভিডিও থেকে টেক্সট বের করুন'
                              : 'Convert Video to Text'}
                          </span>
                        </>
                      )}
                    </button>
                  </div>

                  {videoError && (
                    <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-400 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{videoError}</span>
                    </div>
                  )}

                  {videoResultText && (
                    <div
                      className={`p-4 rounded-xl border space-y-3 ${
                        isDark
                          ? 'bg-[#080D17] border-emerald-500/30'
                          : 'bg-white border-emerald-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-emerald-400 font-bold">
                          {lang === 'bn' ? 'ভিডিও থেকে প্রাপ্ত টেক্সট:' : 'Extracted Video Text:'}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(videoResultText);
                              setCopiedVideoText(true);
                              setTimeout(() => setCopiedVideoText(false), 1800);
                            }}
                            className="px-2.5 py-1 rounded-md border border-slate-700 text-[11px] inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedVideoText ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            <span>{copiedVideoText ? 'Copied' : 'Copy'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              handleSendPrompt(
                                lang === 'bn'
                                  ? `এই ভিডিওর টেক্সটটি আরও বিস্তারিত বুঝিয়ে দাও বা প্রয়োজনীয় পয়েন্ট আলাদা করো:\n\n${videoResultText.slice(0, 1800)}`
                                  : `Help me analyze or refine this extracted video text:\n\n${videoResultText.slice(0, 1800)}`
                              );
                            }}
                            className="px-2.5 py-1 rounded-md brand-gradient-bg text-slate-950 font-bold text-[11px] cursor-pointer"
                          >
                            {lang === 'bn' ? 'চ্যাটে পাঠান' : 'Discuss in Chat'}
                          </button>
                        </div>
                      </div>
                      <div className="text-xs leading-relaxed space-y-1 max-h-72 overflow-y-auto pr-1">
                        {renderFormattedText(videoResultText, isDark)}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* =========================
                  TAB 4: STORE GUIDE
                 ========================= */}
              {activeTab === 'how-it-works' && (
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
                  <div
                    className={`p-4 rounded-2xl border space-y-3 ${
                      isDark
                        ? 'border-emerald-500/30 bg-emerald-500/5'
                        : 'border-emerald-200 bg-emerald-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-emerald-400 font-bold font-display text-sm">
                      <Download className="w-4 h-4" />
                      <span>
                        {lang === 'bn'
                          ? '১. কিভাবে Brother Store থেকে যেকোনো APK ডাউনলোড করবেন?'
                          : '1. How to Download Any APK from Brother Store'}
                      </span>
                    </div>
                    <ol
                      className={`space-y-2 list-decimal list-inside leading-relaxed ${
                        isDark ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      <li>
                        <strong>অ্যাপ নির্বাচন করুন:</strong> হোমপেজ বা সার্চ বার থেকে পছন্দের অ্যাপ বা গেমে ক্লিক করুন।
                      </li>
                      <li>
                        <strong>২টি ভিডিও অ্যাড / ভিআইপি প্রো:</strong> ডাউনলোড আনলক করতে ২টি ২০ সেকেন্ডের স্পন্সর ভিডিও দেখুন অথবা <strong>/pro-activation</strong> থেকে বিজ্ঞাপন ছাড়া VIP Pro চালু করুন।
                      </li>
                      <li>
                        <strong>ইনস্টল করুন:</strong> ফাইল ডাউনলোড হলে Android-এ <em>"Install Unknown Apps"</em> Allow করে ইনস্টল করুন।
                      </li>
                    </ol>
                  </div>

                  <div
                    className={`p-4 rounded-2xl border space-y-3 ${
                      isDark
                        ? 'border-cyan-500/30 bg-cyan-500/5'
                        : 'border-cyan-200 bg-cyan-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-cyan-400 font-bold font-display text-sm">
                      <ShieldCheck className="w-4 h-4" />
                      <span>
                        {lang === 'bn'
                          ? '২. নিরাপত্তা ও SHA-256 ভেরিফিকেশন'
                          : '2. Package Verification & Safety'}
                      </span>
                    </div>
                    <div
                      className={`space-y-2 leading-relaxed ${
                        isDark ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <Layers className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                        <span>
                          <strong>Quarantine Check:</strong> প্রতিটি APK কোয়ারেন্টাইন স্যান্ডবক্সে যাচাই হয়ে পাবলিশ হয়।
                        </span>
                      </div>
                      <div className="flex items-start gap-2">
                        <Cpu className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>
                          <strong>Binary Manifest Validation:</strong> ZIP header ও AndroidManifest.xml পরীক্ষা করা হয়।
                        </span>
                      </div>
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>
                          <strong>SHA-256 Attested:</strong> প্রতিটি রিলিজের সাথে SHA-256 চেকসাম সংযুক্ত থাকে।
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
