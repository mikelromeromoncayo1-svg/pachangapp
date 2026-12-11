import type { SportType } from '../types';

export type AppLanguage = 'es' | 'en';

export interface AppPreferences {
  language: AppLanguage;
  defaultSport: SportType;
  hapticsEnabled: boolean;
  reducedMotion: boolean;
}

const STORAGE_PREFS_KEY = 'pachangapp_preferences_v1';

const DEFAULT_PREFS: AppPreferences = {
  language: 'es',
  defaultSport: 'futbol',
  hapticsEnabled: true,
  reducedMotion: false,
};

export function loadPreferences(): AppPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw);
    return {
      language: parsed.language === 'en' ? 'en' : 'es',
      defaultSport: parsed.defaultSport === 'basket' ? 'basket' : 'futbol',
      hapticsEnabled: typeof parsed.hapticsEnabled === 'boolean' ? parsed.hapticsEnabled : true,
      reducedMotion: typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : false,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePreferences(prefs: AppPreferences): void {
  try {
    localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(prefs));
    window.dispatchEvent(new CustomEvent('pachangapp:prefs-changed', { detail: prefs }));
  } catch {
    // ignore storage errors
  }
}
