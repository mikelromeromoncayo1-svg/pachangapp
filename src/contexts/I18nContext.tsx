import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import {
  loadPreferences,
  savePreferences,
  type AppLanguage,
  type AppPreferences,
} from '../utils/preferences';
import { translate, type TranslationKey } from '../utils/i18n';

interface I18nContextValue {
  lang: AppLanguage;
  prefs: AppPreferences;
  setLang: (lang: AppLanguage) => void;
  updatePrefs: (partial: Partial<AppPreferences>) => void;
  t: (key: TranslationKey) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [prefs, setPrefs] = useState<AppPreferences>(() => loadPreferences());

  useEffect(() => {
    document.documentElement.lang = prefs.language;
  }, [prefs.language]);

  const updatePrefs = useCallback((partial: Partial<AppPreferences>) => {
    setPrefs((prev) => {
      const next: AppPreferences = { ...prev, ...partial };
      savePreferences(next);
      return next;
    });
  }, []);

  const setLang = useCallback(
    (language: AppLanguage) => {
      updatePrefs({ language });
    },
    [updatePrefs]
  );

  const t = useCallback(
    (key: TranslationKey) => translate(prefs.language, key),
    [prefs.language]
  );

  return (
    <I18nContext.Provider
      value={{
        lang: prefs.language,
        prefs,
        setLang,
        updatePrefs,
        t,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}
