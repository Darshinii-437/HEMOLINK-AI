import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

interface AccessibilityContextValue {
  isOnline: boolean;
  announcement: string;
  announce: (msg: string) => void;
  readingPage: boolean;
  readPageAloud: (langCode: string) => void;
  stopReadingPage: () => void;
}

const LEGACY_KEYS = [
  "hemolink.a11y.fontScale",
  "hemolink.a11y.highContrast",
  "hemolink.a11y.lowDataMode",
];

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [announcement, setAnnouncement] = useState("");
  const [readingPage, setReadingPage] = useState(false);

  useEffect(() => {
    // Clear any previously saved font/contrast/low-data flags so standard layout stays crisp.
    const root = document.documentElement;
    delete root.dataset.fontScale;
    delete root.dataset.contrast;
    delete root.dataset.lowData;
    try {
      for (const k of LEGACY_KEYS) {
        window.localStorage.removeItem(k);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      setAnnouncement("Back online. Live updates resumed.");
    };
    const onOffline = () => {
      setIsOnline(false);
      setAnnouncement(
        "You are offline. Educational guides, blood group reference, and emergency helplines remain available."
      );
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const announce = useCallback((msg: string) => {
    setAnnouncement("");
    window.setTimeout(() => setAnnouncement(msg), 40);
  }, []);

  const stopReadingPage = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setReadingPage(false);
  }, []);

  const readPageAloud = useCallback(
    (langCode: string) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        announce("Read aloud is not supported in this browser.");
        return;
      }
      stopReadingPage();
      const mainEl = document.getElementById("main-content") ?? document.querySelector("main");
      const rawText = (mainEl?.textContent ?? document.body.textContent ?? "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 1400);
      if (!rawText) return;

      try {
        window.speechSynthesis.resume?.();
        const utter = new SpeechSynthesisUtterance(rawText);
        utter.lang = langCode;
        const voices = window.speechSynthesis.getVoices?.() ?? [];
        const base = langCode.toLowerCase().split("-")[0];
        const match =
          voices.find((v) => v.lang.toLowerCase() === langCode.toLowerCase()) ??
          voices.find((v) => v.lang.toLowerCase().startsWith(base));
        if (match) utter.voice = match;
        utter.onend = () => setReadingPage(false);
        utter.onerror = () => setReadingPage(false);
        setReadingPage(true);
        window.speechSynthesis.speak(utter);
      } catch {
        setReadingPage(false);
      }
    },
    [announce, stopReadingPage]
  );

  useEffect(() => () => stopReadingPage(), [stopReadingPage]);

  return (
    <AccessibilityContext.Provider
      value={{
        isOnline,
        announcement,
        announce,
        readingPage,
        readPageAloud,
        stopReadingPage,
      }}
    >
      {children}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {announcement}
      </div>
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility(): AccessibilityContextValue {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    // Graceful fallback inside isolated unit tests
    return {
      isOnline: true,
      announcement: "",
      announce: () => {},
      readingPage: false,
      readPageAloud: () => {},
      stopReadingPage: () => {},
    };
  }
  return ctx;
}
