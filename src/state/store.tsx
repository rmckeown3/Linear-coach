import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { RESULTS_ENDPOINT } from "../config.ts";
import { completeSession, freshProgress, type Progress, type SessionState } from "./model.ts";
import { enqueueResult, flushQueue } from "./sync.ts";

const KEY = "linear-coach-v1";
const THEME_KEY = "linear-coach-theme";

function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshProgress();
    const parsed = JSON.parse(raw) as Progress;
    if (parsed.version !== 1) return freshProgress();
    const base = freshProgress();
    return { ...base, ...parsed, skills: { ...base.skills, ...parsed.skills }, syncQueue: parsed.syncQueue ?? [] };
  } catch {
    return freshProgress();
  }
}

function initialTheme(): "light" | "dark" {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

interface Store {
  progress: Progress;
  theme: "light" | "dark";
  toggleTheme: () => void;
  startSession: (session: SessionState) => void;
  patchSession: (patch: Partial<SessionState>) => void;
  finishSession: (session: SessionState) => void;
  discardSession: () => void;
  resetProgress: () => void;
}

const Context = createContext<Store | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(loadProgress);
  const [theme, setTheme] = useState<"light" | "dark">(initialTheme);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(progress));
  }, [progress]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
    const color = theme === "dark" ? "#101114" : "#0f6e6b";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    const send = async () => {
      let snapshot: Progress["syncQueue"] = [];
      setProgress((current) => {
        snapshot = current.syncQueue;
        return current;
      });
      await Promise.resolve();
      if (cancelled || snapshot.length === 0) return;
      const remaining = await flushQueue(snapshot, RESULTS_ENDPOINT);
      if (cancelled) return;
      setProgress((current) => ({ ...current, syncQueue: [...remaining, ...current.syncQueue.slice(snapshot.length)] }));
    };
    void send();
    const onOnline = () => void send();
    window.addEventListener("online", onOnline);
    return () => {
      cancelled = true;
      window.removeEventListener("online", onOnline);
    };
  }, []);

  const api = useMemo<Store>(() => {
    return {
      progress,
      theme,
      toggleTheme: () => setTheme((current) => (current === "dark" ? "light" : "dark")),
      startSession: (session) => setProgress((current) => ({ ...current, activeSession: session })),
      patchSession: (patch) =>
        setProgress((current) =>
          current.activeSession ? { ...current, activeSession: { ...current.activeSession, ...patch } } : current,
        ),
      finishSession: (session) => {
        setProgress((current) => {
          const completed = completeSession(current, session);
          const syncQueue = enqueueResult(completed.progress.syncQueue, completed.record, RESULTS_ENDPOINT);
          const next = { ...completed.progress, syncQueue };
          void flushQueue(syncQueue, RESULTS_ENDPOINT).then((remaining) => {
            setProgress((latest) => ({ ...latest, syncQueue: remaining.length ? remaining : latest.syncQueue.filter((item) => !syncQueue.includes(item)) }));
          });
          return next;
        });
      },
      discardSession: () => setProgress((current) => ({ ...current, activeSession: null })),
      resetProgress: () => setProgress(freshProgress()),
    };
  }, [progress, theme]);

  return <Context.Provider value={api}>{children}</Context.Provider>;
}

export function useStore(): Store {
  const store = useContext(Context);
  if (!store) throw new Error("Store missing");
  return store;
}
