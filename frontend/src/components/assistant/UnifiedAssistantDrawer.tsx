import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Bot, Mic, MicOff, Send, Square, Volume2, VolumeX, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useI18n } from "../../i18n/I18nContext";
import { confirmAssistantAction, sendAssistantMessage } from "../../services/platformApi";
import { ROLE_LABELS, type LanguageCode, type UserRole } from "../../types/auth";
import type { AgentCapability, PendingAgentAction } from "../../types/domain";
import { mapAuthError } from "../../utils/authErrors";
import { ErrorBanner } from "../common/ErrorBanner";
import { StatusBadge } from "../common/StatusBadge";

interface ChatEntry {
  id: string;
  role: "user" | "assistant";
  text: string;
  lang?: LanguageCode;
  capability?: AgentCapability;
  sources?: string[];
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

const CAPABILITY_TONE: Record<AgentCapability, "teal" | "mint" | "amber"> = {
  understand: "teal",
  guide: "mint",
  act: "amber",
};

const ROLE_PROMPTS: Record<UserRole, string[]> = {
  donor: [
    "Can I donate after a tattoo?",
    "How often can I donate blood?",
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

/**
 * Single unified Agentic AI Assistant interface for HEMO LINK AI.
 * Houses UNDERSTAND, GUIDE, and ACT with role-aware chips, streaming voice input,
 * exact language-matched replies & TTS voices, and full Stop Voice controls.
 */
export function UnifiedAssistantDrawer({
  open,
  onClose,
  currentModule,
}: UnifiedAssistantDrawerProps) {
  const { profile, getToken } = useAuth();
  const { language, t, speechLang } = useI18n();
  const userRole: UserRole = profile?.verifiedRole ?? "donor";

  const [voiceLang, setVoiceLang] = useState<string>("auto");
  const [messages, setMessages] = useState<ChatEntry[]>([]);
  const [input, setInput] = useState("");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [sending, setSending] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAgentAction | null>(null);
  const [activeWorkflow, setActiveWorkflow] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [voiceWarning, setVoiceWarning] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const committedTextRef = useRef("");

  const activeSpeechCode = voiceLang === "auto" ? speechLang : voiceLang;
  const rolePrompts = useMemo(() => ROLE_PROMPTS[userRole] ?? ROLE_PROMPTS.donor, [userRole]);

  const stopSpeaking = useCallback(() => {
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

  const speak = useCallback(
    (text: string, replyLang?: LanguageCode, msgId?: string, force = false) => {
      if ((!voiceEnabled && !force) || typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(stripForSpeech(text));
        const targetCode = replyLang ? appLangToSpeechCode(replyLang) : activeSpeechCode;
        utter.lang = targetCode;
        const voice = pickBestVoice(targetCode);
        if (voice) {
          utter.voice = voice;
        }
        utter.rate = 0.98;
        utter.onstart = () => {
          setIsSpeaking(true);
          setSpeakingMsgId(msgId ?? null);
        };
        utter.onend = () => {
          setIsSpeaking(false);
          setSpeakingMsgId(null);
        };
        utter.onerror = () => {
          setIsSpeaking(false);
          setSpeakingMsgId(null);
        };
        setIsSpeaking(true);
        setSpeakingMsgId(msgId ?? null);
        window.speechSynthesis.speak(utter);
      } catch {
        setIsSpeaking(false);
        setSpeakingMsgId(null);
      }
    },
    [voiceEnabled, activeSpeechCode]
  );

  useEffect(() => {
    if (!open) {
      stopSpeaking();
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
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose, stopSpeaking]);

  useEffect(() => () => stopSpeaking(), [stopSpeaking]);

  if (!open) return null;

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

  const handleSend = async (overrideText?: string) => {
    const query = (overrideText ?? input).trim();
    if (!query || sending) return;

    stopSpeaking();
    setLiveTranscript("");
    setError(null);
    setSending(true);
    if (!overrideText) setInput("");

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
          disclaimer: resp.safetyDisclaimer,
        },
      ]);
      speak(resp.reply, resp.language, replyId);
    } catch (err) {
      setError(mapAuthError(err).message);
    } finally {
      setSending(false);
    }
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
    stopSpeaking();
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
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

    try {
      const rec = new SpeechCtor();
      rec.lang = activeSpeechCode;
      rec.continuous = false;
      // Stream interim words immediately so typing feels instant!
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onresult = (event) => {
        let finalText = "";
        let interimText = "";
        for (let i = 0; i < event.results.length; i++) {
          const item = event.results[i];
          const chunk = item?.[0]?.transcript ?? "";
          if (item?.isFinal) {
            finalText += chunk;
          } else {
            interimText += chunk;
          }
        }
        const combined = [committedTextRef.current, finalText.trim(), interimText.trim()]
          .filter(Boolean)
          .join(" ");
        setInput(combined);
        setLiveTranscript(interimText.trim());
      };

      rec.onerror = (ev) => {
        setListening(false);
        setLiveTranscript("");
        if (ev?.error === "not-allowed") {
          setVoiceWarning("Microphone access denied. Allow mic permission in the browser address bar.");
        } else if (ev?.error === "no-speech") {
          setVoiceWarning("No speech detected. Select your speaking language below and try again.");
        } else {
          setVoiceWarning(t("voiceUnsupported"));
        }
      };

      rec.onend = () => {
        setListening(false);
        setLiveTranscript("");
      };

      recognitionRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setLiveTranscript("");
      setVoiceWarning(t("voiceUnsupported"));
    }
  };

  return (
    <>
      <div className="ai-drawer-backdrop" onClick={handleClose} aria-hidden="true" />
      <aside className="ai-drawer" aria-label={t("assistantTitle")}>
        <div className="ai-drawer-header">
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <span className="pillar-icon" aria-hidden="true">
              <Bot size={18} />
            </span>
            <div>
              <h2 style={{ fontSize: "1rem" }}>{t("assistantTitle")}</h2>
              <p style={{ fontSize: "0.73rem", color: "var(--color-mint)" }}>
                {ROLE_LABELS[userRole]} Mode
              </p>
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
                {m.sources && m.sources.length > 0 && (
                  <p style={{ fontSize: "0.72rem", color: "var(--color-text-muted)" }}>
                    Source: {m.sources.join(" · ")}
                  </p>
                )}
                {m.disclaimer && (
                  <p style={{ fontSize: "0.72rem", color: "var(--color-amber)" }}>{m.disclaimer}</p>
                )}
              </div>
            );
          })}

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
        </div>

        <form className="ai-drawer-composer" onSubmit={handleSubmit}>
          {isSpeaking && (
            <button
              type="button"
              className="btn-danger btn-sm"
              style={{ width: "100%", marginBottom: "0.2rem" }}
              onClick={stopSpeaking}
            >
              <Square size={12} fill="currentColor" aria-hidden="true" />
              Stop Voice Playback
            </button>
          )}
          {listening && (
            <div style={{ fontSize: "0.74rem", color: "var(--color-mint)", padding: "0.1rem 0.2rem" }}>
              Listening ({activeSpeechCode})… {liveTranscript || "Speak clearly now"}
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
          <div className="ai-composer-row">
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
              style={{ width: 122, padding: "0.35rem 0.45rem", fontSize: "0.74rem" }}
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
            <p style={{ fontSize: "0.7rem", color: "var(--color-text-muted)" }}>
              Pick your speaking language for accurate voice recognition.
            </p>
          </div>
        </form>
      </aside>
    </>
  );
}
