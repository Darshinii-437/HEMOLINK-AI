import { useRef, useState, type FormEvent } from "react";
import { Bot, Mic, MicOff, Send, Volume2, VolumeX, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useI18n } from "../../i18n/I18nContext";
import { confirmAssistantAction, sendAssistantMessage } from "../../services/platformApi";
import type { AgentCapability, PendingAgentAction } from "../../types/domain";
import { mapAuthError } from "../../utils/authErrors";
import { ErrorBanner } from "../common/ErrorBanner";
import { StatusBadge } from "../common/StatusBadge";

interface ChatEntry {
  id: string;
  role: "user" | "assistant";
  text: string;
  capability?: AgentCapability;
  sources?: string[];
  disclaimer?: string | null;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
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

/**
 * Single unified Agentic AI Assistant interface for HEMO LINK AI.
 * Houses UNDERSTAND, GUIDE, and ACT inside one central orchestrator + voice I/O.
 */
export function UnifiedAssistantDrawer({
  open,
  onClose,
  currentModule,
}: UnifiedAssistantDrawerProps) {
  const { getToken } = useAuth();
  const { language, t, speechLang } = useI18n();
  const [voiceLang, setVoiceLang] = useState<string>("auto");

  const [messages, setMessages] = useState<ChatEntry[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAgentAction | null>(null);
  const [activeWorkflow, setActiveWorkflow] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceWarning, setVoiceWarning] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  if (!open) return null;

  const speak = (text: string) => {
    if (!voiceEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = speechLang;
      window.speechSynthesis.speak(utter);
    } catch {
      // Text response remains unaffected if TTS fails.
    }
  };

  const handleSend = async (overrideText?: string) => {
    const query = (overrideText ?? input).trim();
    if (!query || sending) return;

    setError(null);
    setSending(true);
    if (!overrideText) setInput("");

    const userMsg: ChatEntry = {
      id: `${Date.now()}-u`,
      role: "user",
      text: query,
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const resp = await sendAssistantMessage(getToken, {
        message: query,
        language,
        currentModule,
      });
      setActiveWorkflow(resp.activeWorkflow ?? null);
      setPendingAction(resp.pendingAction ?? null);
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-a`,
          role: "assistant",
          text: resp.reply,
          capability: resp.capabilityUsed,
          sources: resp.sources,
          disclaimer: resp.safetyDisclaimer,
        },
      ]);
      speak(resp.reply);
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
    setSending(true);
    setError(null);
    try {
      const resp = await confirmAssistantAction(getToken, {
        actionToken: pendingAction.token,
        confirm,
      });
      setPendingAction(null);
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-c`,
          role: "assistant",
          text: resp.reply,
          capability: resp.capabilityUsed,
        },
      ]);
      speak(resp.reply);
    } catch (err) {
      setError(mapAuthError(err).message);
    } finally {
      setSending(false);
    }
  };

  const toggleVoiceInput = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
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
    try {
      const rec = new SpeechCtor();
      rec.lang = voiceLang === "auto" ? speechLang : voiceLang;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim() ?? "";
        if (transcript) {
          setInput(transcript);
        }
        setListening(false);
      };
      rec.onerror = () => {
        setListening(false);
        setVoiceWarning(t("voiceUnsupported"));
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setVoiceWarning(t("voiceUnsupported"));
    }
  };

  return (
    <>
      <div className="ai-drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <aside className="ai-drawer" aria-label={t("assistantTitle")}>
        <div className="ai-drawer-header">
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <span className="pillar-icon" aria-hidden="true">
              <Bot size={18} />
            </span>
            <div>
              <h2 style={{ fontSize: "1rem" }}>{t("assistantTitle")}</h2>
              <p style={{ fontSize: "0.73rem", color: "var(--color-text-muted)" }}>
                {t("assistantSubtitle")}
              </p>
            </div>
          </div>
          <div style={{ display: "flex", gap: "0.35rem" }}>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setVoiceEnabled((v) => !v)}
              aria-label={voiceEnabled ? "Mute voice output" : "Enable voice output"}
              title={voiceEnabled ? "TTS On" : "TTS Off"}
            >
              {voiceEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={onClose}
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
                <p>{t("medicalSafetyNotice")}</p>
              </div>
              <div className="prompt-chip-row">
                {[
                  "Is O+ blood available?",
                  "How can I register as a donor?",
                  "Explain blood components and FEFO",
                  "Organ donation registration",
                ].map((prompt) => (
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

          {messages.map((m) => (
            <div
              key={m.id}
              className={`ai-msg ${m.role === "user" ? "ai-msg--user" : "ai-msg--assistant"}`}
            >
              {m.capability && (
                <div>
                  <StatusBadge
                    tone={CAPABILITY_TONE[m.capability]}
                    label={m.capability.toUpperCase()}
                    showDot={false}
                  />
                </div>
              )}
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
          ))}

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
            <select
              aria-label="Voice language"
              className="lang-select"
              style={{ width: 92, padding: "0.35rem 0.4rem", fontSize: "0.74rem" }}
              value={voiceLang}
              onChange={(e) => setVoiceLang(e.target.value)}
            >
              <option value="auto">Auto</option>
              <option value="en-IN">EN</option>
              <option value="ta-IN">தமிழ்</option>
              <option value="hi-IN">हिन्दी</option>
              <option value="te-IN">తెలుగు</option>
              <option value="kn-IN">ಕನ್ನಡ</option>
              <option value="ml-IN">മലയാളം</option>
            </select>
            <p style={{ fontSize: "0.7rem", color: "var(--color-text-muted)" }}>
              Auto-detects English, Tamil, Tanglish, Hindi &amp; Hinglish.
            </p>
          </div>
        </form>
      </aside>
    </>
  );
}
