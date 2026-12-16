import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  DEFAULT_CARD_LANGUAGE,
  isCardLanguageCode,
  type CardLanguageCode,
} from '../../shared/cardLanguages';

const BROWSE_LANG_KEY = 'mtg-builder.card-language';

function readStoredBrowseLanguage(): CardLanguageCode {
  try {
    const raw = localStorage.getItem(BROWSE_LANG_KEY);
    if (raw && isCardLanguageCode(raw)) return raw;
  } catch {
    // ignore
  }
  return DEFAULT_CARD_LANGUAGE;
}

interface CardLanguagePreferences {
  language: CardLanguageCode;
  available: CardLanguageCode[];
  setLanguage: (language: CardLanguageCode) => void;
}

const CardLanguageContext = createContext<CardLanguagePreferences | null>(null);

export function useCardLanguage() {
  const value = useContext(CardLanguageContext);
  if (!value) throw new Error('Missing CardLanguageProvider');
  return value;
}

function rememberLanguage(language: CardLanguageCode) {
  try {
    localStorage.setItem(BROWSE_LANG_KEY, language);
  } catch {
    // App settings still persist the preference when storage is unavailable.
  }
}

// Browsers stay mounted when switching views. Load the preference once per
// catalog and keep all of their searches and the active deck in sync.
export function CardLanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<CardLanguageCode>(readStoredBrowseLanguage);
  const [available, setAvailable] = useState<CardLanguageCode[]>([language]);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      window.electronAPI.getAvailableCardLanguages().catch(() => []),
      window.electronAPI.getAppSettings().catch(() => null),
    ]).then(([langs, settings]) => {
      if (cancelled) return;
      const codes = langs.filter(isCardLanguageCode);
      if (!codes.length) codes.push(DEFAULT_CARD_LANGUAGE);
      const saved = settings?.browseLanguage || readStoredBrowseLanguage();
      const next = codes.find(code => code === saved) ?? codes[0];
      setAvailable(codes);
      setLanguageState(next);
      rememberLanguage(next);
    });
    return () => { cancelled = true; };
  }, []);

  const setLanguage = useCallback((next: CardLanguageCode) => {
    setLanguageState(next);
    rememberLanguage(next);
    void window.electronAPI.updateAppSettings({ browseLanguage: next }).catch(() => {});
  }, []);

  return (
    <CardLanguageContext.Provider value={{ language, available, setLanguage }}>
      {children}
    </CardLanguageContext.Provider>
  );
}
