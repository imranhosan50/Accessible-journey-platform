import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DEFAULT_PREFERENCES } from '@clearpath/shared';
import { api } from '../lib/api';
import type { IntegrationConfig, Preferences } from '../types';

type Theme = 'light' | 'dark';
type FontScale = 'normal' | 'large' | 'largest';
type ToastKind = 'success' | 'error' | 'info';
type Toast = { id: number; message: string; kind: ToastKind };

type AppContextValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  fontScale: FontScale;
  setFontScale: (scale: FontScale) => void;
  reduceMotion: boolean;
  setReduceMotion: (value: boolean) => void;
  preferences: Preferences;
  setPreferences: (preferences: Preferences) => void;
  language: 'en' | 'bn';
  setLanguage: (language: 'en' | 'bn') => void;
  config: IntegrationConfig | null;
  configError: string | null;
  online: boolean;
  toasts: Toast[];
  notify: (message: string, kind?: ToastKind) => void;
  dismissToast: (id: number) => void;
};

const AppContext = createContext<AppContextValue | null>(null);

const stored = <T,>(key: string, fallback: T): T => {
  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
};

const persist = (key: string, value: unknown) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage may be unavailable; settings still work for this session.
  }
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => stored<Theme>('clearpath_theme', 'light'));
  const [fontScale, setFontScale] = useState<FontScale>(() => stored<FontScale>('clearpath_font', 'normal'));
  const [reduceMotion, setReduceMotion] = useState<boolean>(() => stored('clearpath_motion', false));
  const [preferences, setPreferences] = useState<Preferences>(() => ({
    ...DEFAULT_PREFERENCES,
    ...stored<Partial<Preferences>>('clearpath_preferences', {})
  }));
  const [language, setLanguage] = useState<'en' | 'bn'>(() => {
    const savedPreferences = stored<Partial<Preferences>>('clearpath_preferences', {});
    return stored<'en' | 'bn'>('clearpath_language', savedPreferences.language || 'en');
  });
  const [config, setConfig] = useState<IntegrationConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    persist('clearpath_theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.fontScale = fontScale;
    persist('clearpath_font', fontScale);
  }, [fontScale]);

  useEffect(() => {
    document.documentElement.dataset.reduceMotion = String(reduceMotion);
    persist('clearpath_motion', reduceMotion);
  }, [reduceMotion]);

  useEffect(() => {
    persist('clearpath_preferences', preferences);
  }, [preferences]);

  useEffect(() => {
    document.documentElement.lang = language;
    persist('clearpath_language', language);
  }, [language]);

  useEffect(() => {
    api.config()
      .then(setConfig)
      .catch((error: Error) => setConfigError(error.message));
  }, []);

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // Keep the session language and the saved route preferences in sync so a
  // language change is included when preferences are saved to an account.
  const updateLanguage = useCallback((next: 'en' | 'bn') => {
    setLanguage(next);
    setPreferences((current) => ({ ...current, language: next }));
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback((message: string, kind: ToastKind = 'info') => {
    const id = ++toastId.current;
    setToasts((current) => [...current, { id, message, kind }]);
    window.setTimeout(() => dismissToast(id), 5000);
  }, [dismissToast]);

  const value = useMemo(() => ({
    theme, setTheme, fontScale, setFontScale, reduceMotion, setReduceMotion,
    preferences, setPreferences, language, setLanguage: updateLanguage, config, configError,
    online, toasts, notify, dismissToast
  }), [
    theme, fontScale, reduceMotion, preferences, language, updateLanguage, config, configError,
    online, toasts, notify, dismissToast
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider.');
  return context;
}
