import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type FontScale = "normal" | "large" | "xlarge";

interface AccessibilityContextValue {
  fontScale: FontScale;
  cycleFontScale: (direction: "up" | "down" | "reset") => void;
  highContrast: boolean;
  toggleHighContrast: () => void;
  lowDataMode: boolean;
  toggleLowDataMode: () => void;
  isOnline: boolean;
  announcement: string;
  announce: (msg: string) => void;
  readingPage: boolean;
  readPageAloud: (langCode: string) => void;
  stopReadingPage: () => void;
}

const STORAGE_KEYS = {
  fontScale: "hemolink.a11y.fontScale",
  highContrast: "hemolink.a11y.highContrast",
  lowDataMode: "hemolink.a11y.lowDataMode",
};

const SCALE_ORDER: FontScale[] = ["normal", "large", "xlarge"];

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

function readStored(key: string, fallback: string): string {
  try {
    const val = window.localStorage.getItem(key);
    return val ?? fallback;
  } catch {
    return fallback;
  }
}

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [fontScale, setFontScale] = useState<FontScale>(() => {
    const saved = readStored(STORAGE_KEYS.fontScale, "normal");
    return SCALE_ORDER.includes(saved as FontScale) ? (saved as FontScale) : "normal";
  });
  const [highContrast, setHighContrast] = useState<boolean>(
    () => readStored(STORAGE_KEYS.highContrast, "false") === "true"
  );
  const [lowDataMode, setLowDataMode] = useState<boolean>(
    () => readStored(STORAGE_KEYS.lowDataMode, "false") === "true"
  );
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [announcement, setAnnouncement] = useState("");
  const [readingPage, setReadingPage] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.fontScale = fontScale;
    root.dataset.contrast = highContrast ? "high" : "default";
    root.dataset.lowData = lowDataMode ? "true" : "false";
    try {
      window.localStorage.setItem(STORAGE_KEYS.fontScale, fontScale);
      window.localStorage.setItem(STORAGE_KEYS.highContrast, String(highContrast));
      window.localStorage.setItem(STORAGE_KEYS.lowDataMode, String(lowDataMode));
    } catch {
      // Ignore storage quota errors
    }
  }, [fontScale, highContrast, lowDataMode]);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      setAnnouncement("Back online. Live updates resumed.");
    };
    const onOffline = () => {
      setIsOnline(false);
      setAnnouncement("You are offline. Educational guides, blood group reference, and emergency helplines remain available.");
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

  const cycleFontScale = useCallback(
    (direction: "up" | "down" | "reset") => {
      setFontScale((prev) => {
        if (direction === "reset") {
          announce("Text size reset to normal.");
          return "normal";
        }
        const idx = SCALE_ORDER.indexOf(prev);
        const nextIdx =
          direction === "up"
            ? Math.min(SCALE_ORDER.length - 1, idx + 1)
            : Math.max(0, idx - 1);
        const next = SCALE_ORDER[nextIdx];
        announce(`Text size set to ${next}.`);
        return next;
      });
    },
    [announce]
  );

  const toggleHighContrast = useCallback(() => {
    setHighContrast((prev) => {
      const next = !prev;
      announce(next ? "High-contrast solid mode enabled." : "Standard theme restored.");
      return next;
    });
  }, [announce]);

  const toggleLowDataMode = useCallback(() => {
    setLowDataMode((prev) => {
      const next = !prev;
      announce(next ? "Low-data mode enabled. Background animation paused." : "Standard visual mode restored.");
      return next;
    });
  }, [announce]);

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
        fontScale,
        cycleFontScale,
        highContrast,
        toggleHighContrast,
        lowDataMode,
        toggleLowDataMode,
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
      fontScale: "normal",
      cycleFontScale: () => {},
      highContrast: false,
      toggleHighContrast: () => {},
      lowDataMode: false,
      toggleLowDataMode: () => {},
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
