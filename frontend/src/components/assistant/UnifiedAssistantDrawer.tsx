import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Bot, ExternalLink, Globe, Mic, MicOff, Send, Square, Volume2, VolumeX, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useI18n } from "../../i18n/I18nContext";
import { buildApiUrl } from "../../services/apiClient";
import { confirmAssistantAction, sendAssistantMessage } from "../../services/platformApi";
import { ROLE_LABELS, type LanguageCode, type UserRole } from "../../types/auth";
import type { AgentCapability, PendingAgentAction } from "../../types/domain";
import { mapAuthError } from "../../utils/authErrors";
import { ErrorBanner } from "../common/ErrorBanner";
import { StatusBadge } from "../common/StatusBadge";

interface WebSource {
  title: string;
  url: string;
}

interface ChatEntry {
  id: string;
  role: "user" | "assistant";
  text: string;
  lang?: LanguageCode;
  capability?: AgentCapability;
  sources?: string[];
  webSources?: WebSource[];
  provider?: string;
  disclaimer?: string | null;
}

interface SpeechRecognitionResultEventLike {
  resultIndex?: number;
  results: ArrayLike<{
    isFinal?: boolean;
    0: { transcript: string };
  }>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: SpeechRecognitionResultEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

interface UnifiedAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  currentModule: string;
}

type AiProviderName = "gemini" | "openai" | "claude" | "offline" | "unknown";

const CAPABILITY_TONE: Record<AgentCapability, "teal" | "mint" | "amber"> = {
  understand: "teal",
  guide: "mint",
  act: "amber",
};

const ROLE_PROMPTS: Record<UserRole, string[]> = {
  donor: [
    "Can I donate after a tattoo?",
    "When can I donate blood again?",
    "What should I eat before donating?",
    "How does GPS location privacy work?",
  ],
  patient: [
    "Is O+ blood available?",
    "Find nearby blood banks",
    "Track my request status",
    "How do I submit a blood request?",
  ],
  hospital: [
    "Is O+ blood available?",
    "Find nearby blood banks",
    "Track my request status",
    "Explain blood components and FEFO",
  ],
  blood_bank: [
    "Explain blood components and FEFO",
    "How to update inventory?",
    "Is O+ blood available?",
    "How does expiry monitoring work?",
  ],
  admin: [
    "Find nearby blood banks",
    "Track my request status",
    "Is O+ blood available?",
    "Explain blood components and FEFO",
  ],
};

function stripForSpeech(text: string): string {
  return text.replace(/\*\*/g, "").replace(/`/g, "").replace(/^#+\s*/gm, "").trim();
}

function splitSentencesForTts(text: string): string[] {
  const cleaned = stripForSpeech(text);
  if (!cleaned) return [];
  const chunks = cleaned.match(/[^.!?।\n]+[.!?।]?/g) ?? [cleaned];
  return chunks.map((c) => c.trim()).filter(Boolean);
}

function voiceCodeToAppLang(voiceCode: string, fallback: LanguageCode): LanguageCode {
  if (voiceCode.startsWith("ta")) return "ta";
  if (voiceCode.startsWith("hi")) return "hi";
  if (voiceCode.startsWith("en")) return "en";
  return fallback;
}

function appLangToSpeechCode(lang: LanguageCode): string {
  if (lang === "ta") return "ta-IN";
  if (lang === "hi") return "hi-IN";
  return "en-IN";
}

function pickBestVoice(targetLang: string): SpeechSynthesisVoice | undefined {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return undefined;
  const voices = window.speechSynthesis.getVoices?.() ?? [];
  const lower = targetLang.toLowerCase();
  const base = lower.split("-")[0];
  return (
    voices.find((v) => v.lang.toLowerCase() === lower) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(base))
  );
}

function extractWebSources(data: Record<string, unknown> | null | undefined): WebSource[] {
  const raw = data?.webSources;
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is WebSource =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as WebSource).url === "string" &&
        (item as WebSource).url.startsWith("https://")
    )
    .map((item) => ({
      title: typeof item.title === "string" && item.title.trim() ? item.title.trim() : "Web Source",
      url: item.url,
    }));
}

function providerBadge(provider: AiProviderName): { tone: "mint" | "teal" | "amber" | "neutral"; label: string } {
  switch (provider) {
    case "gemini":
      return { tone: "mint", label: "Gemini AI Live" };
    case "openai":
      return { tone: "mint", label: "OpenAI Live" };
    case "claude":
      return { tone: "mint", label: "Claude Live" };
    case "offline":
      return { tone: "amber", label: "Offline Knowledge Mode" };
    default:
      return { tone: "neutral", label: "Checking AI status…" };
  }
}

/**
 * Single unified Agentic AI & Voice Assistant interface for HEMO LINK AI.
 * Supports live Gemini (+ Google Search web grounding & citations), OpenAI, or Claude
 * when configured on the backend, with Gemini/ChatGPT-style hands-free voice auto-send,
 * barge-in, chunked TTS playback, Stop Voice controls, and strict confirmation gates.
 */
export function UnifiedAssistantDrawer({
  open,
  onClose,
  currentModule,
}: UnifiedAssistantDrawerProps) {
  const { profile, getToken } = useAuth();
  const { language, t, speechLang } = useI18n();
  const userRole: UserRole = profile?.verifiedRole ?? "donor";

  const [aiProvider, setAiProvider] = useState<AiProviderName>("unknown");
  const [voiceLang, setVoiceLang] = useState<string>("auto");
  const [autoSendVoice, setAutoSendVoice] = useState(true);
  const [messages, setMessages] = useState<ChatEntry[]>([]);
  const [input, setInput] = useState("");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [sending, setSending] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAgentAction | null>(null);
  const [activeWorkflow, setActiveWorkflow] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [micLevel, setMicLevel] = useState(0); // 0..1 live microphone volume
  const [micHeardSound, setMicHeardSound] = useState(false);
  const [micSilentWarning, setMicSilentWarning] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [voiceWarning, setVoiceWarning] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const meterRafRef = useRef<number | null>(null);
  const silenceCheckTimerRef = useRef<number | null>(null);
  const heardSoundRef = useRef(false);
  const committedTextRef = useRef("");
  const finalTranscriptRef = useRef("");
  const latestTranscriptRef = useRef("");
  const silenceTimerRef = useRef<number | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const speechTokenRef = useRef(0);
  const autoSendPendingRef = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const stopMicMeter = useCallback(() => {
    if (meterRafRef.current !== null) {
      window.cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = null;
    }
    if (silenceCheckTimerRef.current !== null) {
      window.clearTimeout(silenceCheckTimerRef.current);
      silenceCheckTimerRef.current = null;
    }
    if (micStreamRef.current) {
      for (const track of micStreamRef.current.getTracks()) {
        try {
          track.stop();
        } catch {
          // ignore
        }
      }
      micStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        void audioCtxRef.current.close();
      } catch {
        // ignore
      }
      audioCtxRef.current = null;
    }
    setMicLevel(0);
    setMicHeardSound(false);
    setMicSilentWarning(false);
    heardSoundRef.current = false;
  }, []);

  const startMicMeter = useCallback(async () => {
    stopMicMeter();
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      return;
    }
    const AudioCtx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      silenceCheckTimerRef.current = window.setTimeout(() => {
        if (!heardSoundRef.current) {
          setMicSilentWarning(true);
        }
      }, 3000);

      const tick = () => {
        if (!audioCtxRef.current) return;
        analyser.getByteTimeDomainData(data);
        let sumSq = 0;
        for (let i = 0; i < data.length; i++) {
          const norm = (data[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / data.length);
        const level = Math.min(1, rms * 4.5);
        setMicLevel(level);
        if (level > 0.14) {
          heardSoundRef.current = true;
          setMicHeardSound(true);
          setMicSilentWarning(false);
        }
        meterRafRef.current = window.requestAnimationFrame(tick);
      };
      meterRafRef.current = window.requestAnimationFrame(tick);
    } catch {
      // Non-blocking: SpeechRecognition continues even if browser blocks parallel mic meter.
    }
  }, [stopMicMeter]);

  // Fetch live LLM provider status when drawer opens (never exposes secrets)
  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch(buildApiUrl("/api/v1/health"))
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { aiProvider?: string } | null) => {
        if (!active || !json) return;
        const p = json.aiProvider;
        if (p === "gemini" || p === "openai" || p === "claude" || p === "offline") {
          setAiProvider(p);
        }
      })
      .catch(() => {
        // Non-blocking status indicator
      });
    return () => {
      active = false;
    };
  }, [open]);

  // Preload OS/browser TTS voices immediately so first reply speaks in the right language
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const syncVoices = () => {
      voicesRef.current = window.speechSynthesis.getVoices?.() ?? [];
    };
    syncVoices();
    const synth = window.speechSynthesis as SpeechSynthesis;
    if ("onvoiceschanged" in synth) {
      synth.addEventListener?.("voiceschanged", syncVoices);
      return () => {
        synth.removeEventListener?.("voiceschanged", syncVoices);
      };
    }
    return undefined;
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView?.({ behavior: "smooth" });
  }, [messages, sending]);

  const activeSpeechCode = voiceLang === "auto" ? speechLang : voiceLang;
  const rolePrompts = useMemo(() => ROLE_PROMPTS[userRole] ?? ROLE_PROMPTS.donor, [userRole]);

  const stopSpeaking = useCallback(() => {
    speechTokenRef.current += 1;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech cancel errors
      }
    }
    setIsSpeaking(false);
    setSpeakingMsgId(null);
  }, []);

  // Sentence-by-sentence TTS queue so playback starts immediately and never silently hangs on Chrome
  const speak = useCallback(
    (text: string, replyLang?: LanguageCode, msgId?: string, force = false) => {
      if ((!voiceEnabled && !force) || typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }
      try {
        const currentToken = speechTokenRef.current + 1;
        speechTokenRef.current = currentToken;
        window.speechSynthesis.cancel();
        window.speechSynthesis.resume?.();

        const sentences = splitSentencesForTts(text);
        if (sentences.length === 0) return;

        const targetCode = replyLang ? appLangToSpeechCode(replyLang) : activeSpeechCode;
        const availableVoices =
          voicesRef.current.length > 0
            ? voicesRef.current
            : (window.speechSynthesis.getVoices?.() ?? []);
        const base = targetCode.toLowerCase().split("-")[0];
        const voice =
          availableVoices.find((v) => v.lang.toLowerCase() === targetCode.toLowerCase()) ??
          availableVoices.find((v) => v.lang.toLowerCase().startsWith(base)) ??
          pickBestVoice(targetCode);

        if ((base === "ta" || base === "hi") && availableVoices.length > 0 && !voice) {
          setVoiceWarning(
            base === "ta"
              ? "No Tamil voice pack is installed in this browser/OS — read the reply above."
              : "No Hindi voice pack is installed in this browser/OS — read the reply above."
          );
          if (!force) return;
        } else {
          setVoiceWarning(null);
        }

        let idx = 0;
        setIsSpeaking(true);
        setSpeakingMsgId(msgId ?? null);

        const playNext = () => {
          if (speechTokenRef.current !== currentToken) return;
          if (idx >= sentences.length) {
            setIsSpeaking(false);
            setSpeakingMsgId(null);
            return;
          }
          const utter = new SpeechSynthesisUtterance(sentences[idx]);
          idx += 1;
          utter.lang = targetCode;
          if (voice) utter.voice = voice;
          utter.rate = 1.0;
          utter.onend = () => playNext();
          utter.onerror = () => {
            if (speechTokenRef.current === currentToken) {
              setIsSpeaking(false);
              setSpeakingMsgId(null);
            }
          };
          window.speechSynthesis.speak(utter);
        };

        playNext();
      } catch {
        setIsSpeaking(false);
        setSpeakingMsgId(null);
      }
    },
    [voiceEnabled, activeSpeechCode]
  );

  const handleSend = useCallback(
    async (overrideText?: string) => {
      const query = (overrideText ?? input).trim();
      if (!query || sending) return;

      stopSpeaking();
      clearSilenceTimer();
      setLiveTranscript("");
      setError(null);
      setSending(true);
      setInput("");
      latestTranscriptRef.current = "";
      finalTranscriptRef.current = "";
      committedTextRef.current = "";

      const preferredRequestLang =
        voiceLang === "auto" ? language : voiceCodeToAppLang(voiceLang, language);

      const userMsg: ChatEntry = {
        id: `${Date.now()}-u`,
        role: "user",
        text: query,
      };
      setMessages((prev) => [...prev, userMsg]);

      try {
        const resp = await sendAssistantMessage(getToken, {
          message: query,
          language: preferredRequestLang,
          currentModule,
        });
        const replyId = `${Date.now()}-a`;
        const provider =
          typeof resp.data?.provider === "string" ? resp.data.provider : undefined;
        if (
          provider === "gemini" ||
          provider === "openai" ||
          provider === "claude" ||
          provider === "offline"
        ) {
          setAiProvider(provider);
        }
        const webSources = extractWebSources(resp.data);

        setActiveWorkflow(resp.activeWorkflow ?? null);
        setPendingAction(resp.pendingAction ?? null);
        setMessages((prev) => [
          ...prev,
          {
            id: replyId,
            role: "assistant",
            text: resp.reply,
            lang: resp.language,
            capability: resp.capabilityUsed,
            sources: resp.sources,
            webSources,
            provider,
            disclaimer: resp.safetyDisclaimer,
          },
        ]);
        speak(resp.reply, resp.language, replyId);
      } catch (err) {
        setError(mapAuthError(err).message);
      } finally {
        setSending(false);
      }
    },
    [input, sending, stopSpeaking, clearSilenceTimer, voiceLang, language, getToken, currentModule, speak]
  );

  // Manage dialog focus cleanly only when `open` transitions (never steals focus mid-typing).
  useEffect(() => {
    if (!open) return;
    openerRef.current = document.activeElement as HTMLElement | null;
    if (drawerRef.current && !drawerRef.current.contains(document.activeElement)) {
      const preferred = drawerRef.current.querySelector<HTMLElement>(
        'input.field-input, textarea, button[aria-label="Close assistant"], button'
      );
      preferred?.focus();
    }
    return () => {
      if (openerRef.current?.isConnected) {
        openerRef.current.focus();
      }
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      stopSpeaking();
      clearSilenceTimer();
      stopMicMeter();
      autoSendPendingRef.current = false;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
        setListening(false);
        setLiveTranscript("");
      }
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        stopSpeaking();
        onClose();
        return;
      }
      // Keyboard focus trap for screen-reader & keyboard-only users
      if (e.key === "Tab" && drawerRef.current) {
        const focusables = Array.from(
          drawerRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose, stopSpeaking, clearSilenceTimer, stopMicMeter]);

  useEffect(
    () => () => {
      stopSpeaking();
      clearSilenceTimer();
      stopMicMeter();
    },
    [stopSpeaking, clearSilenceTimer, stopMicMeter]
  );

  if (!open) return null;

  const badge = providerBadge(aiProvider);

  const handleClose = () => {
    stopSpeaking();
    onClose();
  };

  const handleToggleMute = () => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      if (!next) stopSpeaking();
      return next;
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleSend();
  };

  const handleConfirm = async (confirm: boolean) => {
    if (!pendingAction || sending) return;
    stopSpeaking();
    setSending(true);
    setError(null);
    try {
      const resp = await confirmAssistantAction(getToken, {
        actionToken: pendingAction.token,
        confirm,
      });
      const replyId = `${Date.now()}-c`;
      setPendingAction(null);
      setMessages((prev) => [
        ...prev,
        {
          id: replyId,
          role: "assistant",
          text: resp.reply,
          lang: resp.language,
          capability: resp.capabilityUsed,
        },
      ]);
      speak(resp.reply, resp.language, replyId);
    } catch (err) {
      setError(mapAuthError(err).message);
    } finally {
      setSending(false);
    }
  };

  const toggleVoiceInput = () => {
    // Barge-in: immediately interrupt AI speech when user taps mic
    stopSpeaking();
    clearSilenceTimer();

    if (listening && recognitionRef.current) {
      autoSendPendingRef.current = autoSendVoice && Boolean(latestTranscriptRef.current.trim());
      stopMicMeter();
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setListening(false);
      setLiveTranscript("");
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechCtor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setVoiceWarning(t("voiceUnsupported"));
      return;
    }

    setVoiceWarning(null);
    committedTextRef.current = input.trim();
    finalTranscriptRef.current = "";
    latestTranscriptRef.current = input.trim();
    autoSendPendingRef.current = false;

    try {
      const rec = new SpeechCtor();
      rec.lang = activeSpeechCode;
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onresult = (event) => {
        clearSilenceTimer();
        let interimText = "";
        const startIdx = typeof event.resultIndex === "number" ? event.resultIndex : 0;
        let newlyFinal = "";
        for (let i = startIdx; i < event.results.length; i++) {
          const item = event.results[i];
          const chunk = (item?.[0]?.transcript ?? "").trim();
          if (!chunk) continue;
          if (item?.isFinal) {
            newlyFinal = [newlyFinal, chunk].filter(Boolean).join(" ");
          } else {
            interimText = [interimText, chunk].filter(Boolean).join(" ");
          }
        }
        if (newlyFinal) {
          finalTranscriptRef.current = [finalTranscriptRef.current, newlyFinal]
            .filter(Boolean)
            .join(" ");
        }
        const combined = [committedTextRef.current, finalTranscriptRef.current, interimText]
          .filter(Boolean)
          .join(" ");
        latestTranscriptRef.current = combined;
        setInput(combined);
        setLiveTranscript(interimText);

        // Snappy 1.5s silence auto-stop (and hands-free auto-send when enabled!)
        if (combined.trim()) {
          silenceTimerRef.current = window.setTimeout(() => {
            autoSendPendingRef.current = autoSendVoice;
            try {
              rec.stop();
            } catch {
              // ignore
            }
          }, 1500);
        }
      };

      rec.onerror = (ev) => {
        clearSilenceTimer();
        stopMicMeter();
        autoSendPendingRef.current = false;
        setListening(false);
        setLiveTranscript("");
        if (ev?.error === "not-allowed") {
          setVoiceWarning("Microphone access denied. Allow mic permission in the browser address bar.");
        } else if (ev?.error === "no-speech") {
          setVoiceWarning("No speech detected. Check your Speaking language dropdown and try again.");
        } else if (ev?.error !== "aborted") {
          setVoiceWarning(t("voiceUnsupported"));
        }
      };

      rec.onend = () => {
        clearSilenceTimer();
        stopMicMeter();
        setListening(false);
        setLiveTranscript("");
        const captured = latestTranscriptRef.current.trim();
        if (autoSendPendingRef.current && captured) {
          autoSendPendingRef.current = false;
          void handleSend(captured);
        }
      };

      recognitionRef.current = rec;
      rec.start();
      setListening(true);
      void startMicMeter();
    } catch {
      clearSilenceTimer();
      stopMicMeter();
      setListening(false);
      setLiveTranscript("");
      setVoiceWarning(t("voiceUnsupported"));
    }
  };

  return (
    <>
      <div className="ai-drawer-backdrop" onClick={handleClose} aria-hidden="true" />
      <aside
        ref={drawerRef}
        className="ai-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={t("assistantTitle")}
      >
        <div className="ai-drawer-header">
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <span className="pillar-icon" aria-hidden="true">
              <Bot size={18} />
            </span>
            <div>
              <h2 style={{ fontSize: "1rem" }}>{t("assistantTitle")}</h2>
              <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap", marginTop: "0.15rem" }}>
                <span style={{ fontSize: "0.71rem", color: "var(--color-mint)" }}>
                  {ROLE_LABELS[userRole]} Mode
                </span>
                <StatusBadge tone={badge.tone} label={badge.label} showDot={aiProvider !== "offline"} />
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: "0.35rem", alignItems: "center" }}>
            {isSpeaking && (
              <button
                type="button"
                className="btn-danger btn-sm"
                onClick={stopSpeaking}
                aria-label="Stop speaking"
                title="Stop reading aloud"
              >
                <Square size={12} fill="currentColor" aria-hidden="true" />
                Stop
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              onClick={handleToggleMute}
              aria-label={voiceEnabled ? "Mute voice output" : "Enable voice output"}
              title={voiceEnabled ? "Auto-read On" : "Auto-read Off"}
            >
              {voiceEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={handleClose}
              aria-label="Close assistant"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="ai-drawer-messages">
          {aiProvider === "offline" && (
            <ErrorBanner
              variant="warning"
              message="Running in Offline Knowledge Mode because no live LLM API key is configured yet. Add GEMINI_API_KEY (recommended — includes live web search citations), OPENAI_API_KEY, or ANTHROPIC_API_KEY to backend/.env for Gemini/ChatGPT/Claude-level answers."
            />
          )}

          {activeWorkflow && (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <StatusBadge tone="mint" label={`Workflow: ${activeWorkflow.replace(/_/g, " ")}`} />
            </div>
          )}

          {messages.length === 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
              <div className="ai-msg ai-msg--assistant">
                <p>
                  Personalized for <strong>{profile?.displayName ?? "you"}</strong> ({ROLE_LABELS[userRole]}).{" "}
                  {t("medicalSafetyNotice")}
                </p>
              </div>
              <div className="prompt-chip-row">
                {rolePrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="prompt-chip"
                    onClick={() => void handleSend(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => {
            const thisMsgSpeaking = isSpeaking && speakingMsgId === m.id;
            return (
              <div
                key={m.id}
                className={`ai-msg ${m.role === "user" ? "ai-msg--user" : "ai-msg--assistant"}`}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                  {m.capability ? (
                    <StatusBadge
                      tone={CAPABILITY_TONE[m.capability]}
                      label={m.capability.toUpperCase()}
                      showDot={false}
                    />
                  ) : (
                    <span />
                  )}
                  {m.role === "assistant" && (
                    <button
                      type="button"
                      className={thisMsgSpeaking ? "btn-danger btn-sm" : "prompt-chip"}
                      style={{ padding: "0.2rem 0.55rem", fontSize: "0.72rem", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
                      onClick={() => (thisMsgSpeaking ? stopSpeaking() : speak(m.text, m.lang, m.id, true))}
                      aria-label={thisMsgSpeaking ? "Stop reading message" : "Read message aloud"}
                    >
                      {thisMsgSpeaking ? (
                        <>
                          <Square size={10} fill="currentColor" aria-hidden="true" /> Stop
                        </>
                      ) : (
                        <>
                          <Volume2 size={12} aria-hidden="true" /> Listen
                        </>
                      )}
                    </button>
                  )}
                </div>
                <p style={{ whiteSpace: "pre-wrap" }}>{m.text}</p>
                {m.webSources && m.webSources.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginTop: "0.2rem" }}>
                    {m.webSources.map((ws) => (
                      <a
                        key={ws.url}
                        href={ws.url}
                        target="_blank"
                        rel="noreferrer"
                        className="prompt-chip"
                        style={{ display: "inline-flex", alignItems: "center", gap: "0.28rem", fontSize: "0.72rem", textDecoration: "none" }}
                      >
                        <Globe size={11} aria-hidden="true" />
                        <span>{ws.title}</span>
                        <ExternalLink size={10} aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                )}
                {m.sources && m.sources.length > 0 && (
                  <p style={{ fontSize: "0.71rem", color: "var(--color-text-muted)" }}>
                    Source: {m.sources[0]}
                  </p>
                )}
                {m.disclaimer && (
                  <p style={{ fontSize: "0.71rem", color: "var(--color-amber)" }}>{m.disclaimer}</p>
                )}
              </div>
            );
          })}

          {sending && (
            <div className="ai-msg ai-msg--assistant" role="status" aria-live="polite">
              <p style={{ color: "var(--color-mint)", fontSize: "0.85rem" }}>
                Thinking…
              </p>
            </div>
          )}

          {pendingAction && (
            <div className="ai-pending-box" role="region" aria-label="Action Confirmation">
              <StatusBadge tone="amber" label="Confirmation Required" />
              <p style={{ fontSize: "0.85rem" }}>{pendingAction.summary}</p>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  disabled={sending}
                  onClick={() => void handleConfirm(true)}
                >
                  {t("assistantConfirm")}
                </button>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  disabled={sending}
                  onClick={() => void handleConfirm(false)}
                >
                  {t("assistantCancel")}
                </button>
              </div>
            </div>
          )}

          {voiceWarning && <ErrorBanner variant="warning" message={voiceWarning} />}
          {error && (
            <ErrorBanner variant="error" message={error} onDismiss={() => setError(null)} />
          )}
          <div ref={messagesEndRef} />
        </div>

        <form className="ai-drawer-composer" onSubmit={handleSubmit}>
          {isSpeaking && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", marginBottom: "0.2rem" }}>
              <div className="voice-eq voice-eq--speaking" aria-label="AI is speaking aloud">
                <span /><span /><span /><span /><span />
                <strong style={{ fontSize: "0.74rem", marginLeft: "0.35rem" }}>Speaking aloud…</strong>
              </div>
              <button
                type="button"
                className="btn-danger btn-sm"
                onClick={stopSpeaking}
              >
                <Square size={12} fill="currentColor" aria-hidden="true" />
                Stop Voice Playback
              </button>
            </div>
          )}
          {listening && (
            <div
              className="voice-status-bar"
              role="status"
              aria-live="polite"
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                <div className="voice-meter" aria-label={`Microphone level ${Math.round(micLevel * 100)}%`}>
                  {[0.55, 0.9, 1.0, 0.8, 0.5].map((mult, idx) => (
                    <span
                      key={idx}
                      style={{
                        height: `${Math.max(4, Math.round(micLevel * mult * 20))}px`,
                        background: micHeardSound ? "var(--color-mint)" : "var(--color-amber)",
                      }}
                    />
                  ))}
                </div>
                <strong style={{ fontSize: "0.74rem", color: micSilentWarning ? "var(--color-amber)" : "var(--color-mint)" }}>
                  {micSilentWarning
                    ? "No sound detected — check mic or speak louder"
                    : micHeardSound
                      ? `Hearing you (${activeSpeechCode})`
                      : `Listening — speak now (${activeSpeechCode})`}
                </strong>
                {autoSendVoice && (
                  <span style={{ fontSize: "0.69rem", color: "var(--color-text-muted)" }}>
                    · auto-sends on pause
                  </span>
                )}
              </div>
              {liveTranscript && (
                <p style={{ fontSize: "0.76rem", color: "var(--color-white)", marginTop: "0.2rem" }}>
                  “{liveTranscript}”
                </p>
              )}
            </div>
          )}
          <div className="ai-composer-row">
            <button
              type="button"
              className={`icon-btn ${listening ? "icon-btn--listening" : ""}`}
              onClick={toggleVoiceInput}
              aria-label={listening ? t("voiceStop") : t("voiceStart")}
              title={listening ? t("voiceStop") : t("voiceStart")}
            >
              {listening ? <MicOff size={17} /> : <Mic size={17} />}
            </button>
            <input
              className="field-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("assistantPlaceholder")}
              disabled={sending}
            />
            <button
              type="submit"
              className="icon-btn"
              disabled={sending || !input.trim()}
              aria-label={t("assistantSend")}
              style={{
                background: "var(--color-mint)",
                color: "var(--color-ink-on-mint)",
                borderColor: "transparent",
              }}
            >
              <Send size={16} />
            </button>
          </div>
          <div className="ai-composer-row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "0.4rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <label
                htmlFor="assistant-voice-lang"
                style={{ fontSize: "0.72rem", color: "var(--color-text-secondary)", whiteSpace: "nowrap" }}
              >
                Speaking:
              </label>
              <select
                id="assistant-voice-lang"
                aria-label="Voice language"
                className="lang-select"
                style={{ width: 122, padding: "0.32rem 0.45rem", fontSize: "0.73rem" }}
                value={voiceLang}
                onChange={(e) => setVoiceLang(e.target.value)}
              >
                <option value="auto">Auto ({language.toUpperCase()})</option>
                <option value="en-IN">English (IN)</option>
                <option value="ta-IN">தமிழ் (TA)</option>
                <option value="hi-IN">हिन्दी (HI)</option>
                <option value="te-IN">తెలుగు (TE)</option>
                <option value="kn-IN">ಕನ್ನಡ (KN)</option>
                <option value="ml-IN">മലയാളം (ML)</option>
              </select>
            </div>
            <label style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.72rem", color: "var(--color-text-secondary)", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={autoSendVoice}
                onChange={(e) => setAutoSendVoice(e.target.checked)}
              />
              Hands-free Auto-Send
            </label>
          </div>
        </form>
      </aside>
    </>
  );
}
