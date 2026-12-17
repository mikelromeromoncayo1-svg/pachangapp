import React, { useState, useEffect } from 'react';
import type { UserProfile, ReportItem } from '../types';
import { useI18n } from '../contexts/I18nContext';
import { signInWithGoogle, signOutGoogle } from '../utils/supabase';
import { triggerHaptic } from '../utils/haptics';
import { checkForAppUpdate, applyAppUpdate } from '../utils/updater';
import {
  X,
  Globe,
  BookOpen,
  Sliders,
  Sun,
  Moon,
  Monitor,
  Vibrate,
  BatteryCharging,
  KeyRound,
  Copy,
  Check,
  Info,
  Smartphone,
  Send,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
  RefreshCw,
} from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  themeMode: 'dark' | 'light' | 'system' | 'amoled';
  onSelectThemeMode: (mode: 'dark' | 'light' | 'system' | 'amoled') => void;
  onOpenTutorial: () => void;
  onOpenInfo: () => void;
  onUpdateUser: (updated: UserProfile) => void;
  onSendReport: (report: Omit<ReportItem, 'id' | 'createdAt' | 'status'>) => void;
  onRecoverByCode?: (code: string) => Promise<boolean>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  user,
  themeMode,
  onSelectThemeMode,
  onOpenTutorial,
  onOpenInfo,
  onUpdateUser,
  onSendReport,
  onRecoverByCode,
}) => {
  const { lang, setLang, prefs, updatePrefs, t } = useI18n();

  const [copiedCode, setCopiedCode] = useState(false);
  const [showRecoverBox, setShowRecoverBox] = useState(false);
  const [recoverCodeInput, setRecoverCodeInput] = useState('');
  const [recoverStatus, setRecoverStatus] = useState<'idle' | 'loading' | 'error' | 'ok'>('idle');
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);

  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [updateCheckStatus, setUpdateCheckStatus] = useState<'idle' | 'checking' | 'available' | 'uptodate'>('idle');
  const [showFeedback, setShowFeedback] = useState(false);
  const [reportCategory, setReportCategory] = useState<ReportItem['category']>('sugerencia');
  const [reportMessage, setReportMessage] = useState('');
  const [reportSentNotice, setReportSentNotice] = useState(false);

  // Acceso oculto DEV (5 toques + PIN 2026)
  const [showDevUnlock, setShowDevUnlock] = useState(false);
  const [devTapCount, setDevTapCount] = useState(0);
  const [devPinInput, setDevPinInput] = useState('');
  const [devPinError, setDevPinError] = useState(false);

  // Resetear botón de Google si el usuario pulsa Atrás en el selector de cuenta (bfcache en móvil)
  useEffect(() => {
    const resetGoogle = () => setGoogleBusy(false);
    const onVis = () => {
      if (document.visibilityState === 'visible') setGoogleBusy(false);
    };
    window.addEventListener('pageshow', resetGoogle);
    window.addEventListener('focus', resetGoogle);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pageshow', resetGoogle);
      window.removeEventListener('focus', resetGoogle);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  if (!isOpen) return null;

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportMessage.trim()) return;
    onSendReport({
      userId: user.id,
      userNick: user.nick,
      category: reportCategory,
      message: reportMessage.trim(),
    });
    setReportMessage('');
    setReportSentNotice(true);
    setTimeout(() => setReportSentNotice(false), 3000);
  };

  const handleUnlockDev = (e: React.FormEvent) => {
    e.preventDefault();
    if (devPinInput.trim() === '2026') {
      onUpdateUser({ ...user, isDeveloper: true });
      setShowDevUnlock(false);
      setDevPinInput('');
      setDevPinError(false);
      onClose();
    } else {
      setDevPinError(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-zinc-900 border-t-2 sm:border-2 border-zinc-700/80 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header fijo */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800 shrink-0">
          <div>
            <h2 className="text-base font-black uppercase tracking-wider text-white m-0">
              {t('settings_title')}
            </h2>
            <p className="text-[11px] text-zinc-400 m-0">{t('settings_subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Contenido scrollable */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* 1. IDIOMA */}
          <section className="p-3.5 rounded-2xl bg-zinc-950/70 border border-zinc-800 space-y-2.5">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-zinc-400 m-0 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-[var(--accent)]" />
              {t('settings_section_language')}
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tick');
                  setLang('es');
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-black border transition cursor-pointer flex items-center justify-center gap-2 ${
                  lang === 'es'
                    ? 'bg-[var(--accent)] text-black border-[var(--accent)] shadow-md'
                    : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <span>🇪🇸</span>
                <span>{t('settings_lang_es')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tick');
                  setLang('en');
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-black border transition cursor-pointer flex items-center justify-center gap-2 ${
                  lang === 'en'
                    ? 'bg-[var(--accent)] text-black border-[var(--accent)] shadow-md'
                    : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <span>🇬🇧</span>
                <span>{t('settings_lang_en')}</span>
              </button>
            </div>
          </section>

          {/* 2. APRENDE A USAR PACHANGAPP */}
          <section className="p-3.5 rounded-2xl bg-gradient-to-br from-[var(--accent)]/15 via-zinc-950/80 to-zinc-950 border border-[var(--accent)]/40">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                onOpenTutorial();
              }}
              className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[var(--accent)]/20 border border-[var(--accent)]/40 flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5 text-[var(--accent)]" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-white uppercase tracking-wide">
                    {t('settings_guide_title')}
                  </div>
                  <p className="text-[11px] text-zinc-400 m-0 leading-snug">
                    {t('settings_guide_desc')}
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1.5 rounded-xl bg-[var(--accent)] text-black text-[10px] font-black uppercase tracking-wider shrink-0 flex items-center gap-0.5">
                <span>{t('settings_guide_cta')}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </button>
          </section>

          {/* 3. PREFERENCIAS */}
          <section className="p-3.5 rounded-2xl bg-zinc-950/70 border border-zinc-800 space-y-3">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-zinc-400 m-0 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-[var(--accent)]" />
              {t('settings_section_prefs')}
            </h3>

            {/* Deporte por defecto */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-200">{t('settings_default_sport')}</span>
              <div className="flex items-center gap-1 bg-zinc-900 p-1 rounded-xl border border-zinc-800 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('tick');
                    updatePrefs({ defaultSport: 'futbol' });
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition cursor-pointer ${
                    prefs.defaultSport === 'futbol'
                      ? 'bg-[#10b981] text-black'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  ⚽ {t('explore_sport_futbol')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('tick');
                    updatePrefs({ defaultSport: 'basket' });
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition cursor-pointer ${
                    prefs.defaultSport === 'basket'
                      ? 'bg-[#f97316] text-black'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  🏀 {t('explore_sport_basket')}
                </button>
              </div>
            </div>

            {/* Tema Día / Noche / AMOLED / Sistema */}
            <div className="space-y-2 pt-2 border-t border-zinc-800/70">
              <span className="text-xs font-bold text-zinc-200 block">{t('settings_theme')}</span>
              <div className="grid grid-cols-4 gap-1 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
                <button
                  type="button"
                  onClick={() => {
                    if (themeMode !== 'dark') {
                      triggerHaptic('tick');
                      onSelectThemeMode('dark');
                    }
                  }}
                  className={`py-1.5 px-1.5 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 transition cursor-pointer ${
                    themeMode === 'dark'
                      ? 'bg-zinc-700 text-white shadow-sm'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Moon className="w-3 h-3 text-[#a855f7] shrink-0" />
                  <span className="truncate">{t('settings_theme_dark')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (themeMode !== 'amoled') {
                      triggerHaptic('tick');
                      onSelectThemeMode('amoled');
                    }
                  }}
                  className={`py-1.5 px-1.5 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 transition cursor-pointer ${
                    themeMode === 'amoled'
                      ? 'bg-black text-white border border-zinc-600 shadow-sm'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <span className="truncate">OLED</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (themeMode !== 'light') {
                      triggerHaptic('tick');
                      onSelectThemeMode('light');
                    }
                  }}
                  className={`py-1.5 px-1.5 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 transition cursor-pointer ${
                    themeMode === 'light'
                      ? 'bg-amber-400 text-black shadow-sm'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Sun className="w-3 h-3 text-[#facc15] shrink-0" />
                  <span className="truncate">{t('settings_theme_light')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (themeMode !== 'system') {
                      triggerHaptic('tick');
                      onSelectThemeMode('system');
                    }
                  }}
                  className={`py-1.5 px-1.5 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 transition cursor-pointer ${
                    themeMode === 'system'
                      ? 'bg-[var(--accent)] text-black shadow-sm'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Monitor className="w-3 h-3 shrink-0" />
                  <span className="truncate">{t('settings_theme_system')}</span>
                </button>
              </div>
            </div>

            {/* Vibración háptica */}
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-zinc-800/70">
              <div className="min-w-0">
                <div className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
                  <Vibrate className="w-3.5 h-3.5 text-zinc-400" />
                  <span>{t('settings_haptics')}</span>
                </div>
                <p className="text-[10px] text-zinc-500 m-0">{t('settings_haptics_desc')}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.hapticsEnabled}
                onClick={() => updatePrefs({ hapticsEnabled: !prefs.hapticsEnabled })}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                  prefs.hapticsEnabled ? 'bg-[var(--accent)]' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    prefs.hapticsEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Modo ahorro batería */}
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-zinc-800/70">
              <div className="min-w-0">
                <div className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
                  <BatteryCharging className="w-3.5 h-3.5 text-zinc-400" />
                  <span>{t('settings_reduced_motion')}</span>
                </div>
                <p className="text-[10px] text-zinc-500 m-0">{t('settings_reduced_motion_desc')}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.reducedMotion}
                onClick={() => {
                  triggerHaptic('tick');
                  updatePrefs({ reducedMotion: !prefs.reducedMotion });
                }}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                  prefs.reducedMotion ? 'bg-[var(--accent)]' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    prefs.reducedMotion ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* 4. CUENTA Y SEGURIDAD */}
          <section className="p-3.5 rounded-2xl bg-zinc-950/70 border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[11px] font-black uppercase tracking-wider text-zinc-400 m-0 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-[var(--accent)]" />
                {t('settings_section_account')}
              </h3>
              {onRecoverByCode && (
                <button
                  type="button"
                  onClick={() => {
                    setShowRecoverBox((prev) => !prev);
                    setRecoverStatus('idle');
                  }}
                  className="text-[10px] font-black uppercase text-[var(--accent)] hover:underline cursor-pointer"
                >
                  {showRecoverBox ? t('settings_code_close') : t('settings_code_use_other')}
                </button>
              )}
            </div>

            {user.googleEmail ? (
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] font-black uppercase text-emerald-300 block">
                    {t('settings_google_connected')}
                  </span>
                  <span className="text-[11px] text-zinc-300 truncate block">{user.googleEmail}</span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await signOutGoogle();
                    onUpdateUser({ ...user, googleId: undefined, googleEmail: undefined });
                  }}
                  className="px-2.5 py-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold text-zinc-300 cursor-pointer shrink-0"
                >
                  {t('settings_google_unlink')}
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                <button
                  type="button"
                  disabled={googleBusy}
                  onClick={async () => {
                    setGoogleBusy(true);
                    setGoogleError(null);
                    const res = await signInWithGoogle();
                    if (!res.ok) {
                      setGoogleBusy(false);
                      setGoogleError(
                        res.error || 'Google Auth error'
                      );
                    }
                  }}
                  className="w-full py-2.5 px-3.5 rounded-xl bg-white hover:bg-zinc-100 text-zinc-900 font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition cursor-pointer active:scale-95 disabled:opacity-60"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" xmlns="http://www.w3.org/2000/svg">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                  <span>{googleBusy ? t('settings_google_connecting') : t('settings_google_link')}</span>
                </button>
                {googleError && (
                  <p className="text-[10px] text-rose-400 font-semibold m-0">{googleError}</p>
                )}
              </div>
            )}

            <p className="text-[11px] text-zinc-400 m-0">{t('settings_code_hint')}</p>

            <div className="flex items-center gap-2">
              <div className="flex-1 py-2 px-3 rounded-xl bg-zinc-900 border border-zinc-800 font-mono text-sm font-black tracking-widest text-white text-center select-all">
                {user.recoveryCode || '—'}
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (!user.recoveryCode) return;
                  try {
                    await navigator.clipboard.writeText(user.recoveryCode);
                  } catch {
                    const dummy = document.createElement('input');
                    dummy.value = user.recoveryCode;
                    document.body.appendChild(dummy);
                    dummy.select();
                    document.execCommand('copy');
                    document.body.removeChild(dummy);
                  }
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 2500);
                }}
                className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-black text-white flex items-center gap-1 cursor-pointer shrink-0"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>{t('settings_code_copied')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{t('settings_code_copy')}</span>
                  </>
                )}
              </button>
            </div>

            {showRecoverBox && onRecoverByCode && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!recoverCodeInput.trim()) return;
                  setRecoverStatus('loading');
                  const ok = await onRecoverByCode(recoverCodeInput.trim());
                  if (ok) {
                    setRecoverStatus('ok');
                    setRecoverCodeInput('');
                    setTimeout(() => setShowRecoverBox(false), 1800);
                  } else {
                    setRecoverStatus('error');
                  }
                }}
                className="pt-2 border-t border-zinc-800 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={recoverCodeInput}
                    onChange={(e) => {
                      setRecoverCodeInput(e.target.value.toUpperCase());
                      setRecoverStatus('idle');
                    }}
                    placeholder="PACH-XXXX-XX"
                    className="flex-1 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs font-mono font-bold text-white uppercase focus:outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="submit"
                    disabled={recoverStatus === 'loading'}
                    className="px-3 py-2 rounded-xl bg-[var(--accent)] text-black text-xs font-black uppercase cursor-pointer disabled:opacity-50"
                  >
                    {recoverStatus === 'loading' ? '...' : t('settings_code_load')}
                  </button>
                </div>
                {recoverStatus === 'error' && (
                  <p className="text-[11px] text-rose-400 font-bold m-0">
                    {t('settings_code_not_found')}
                  </p>
                )}
                {recoverStatus === 'ok' && (
                  <p className="text-[11px] text-[#10b981] font-bold m-0">
                    {t('settings_code_recovered')}
                  </p>
                )}
              </form>
            )}
          </section>

          {/* 5. AYUDA Y APP */}
          <section className="p-3.5 rounded-2xl bg-zinc-950/70 border border-zinc-800 space-y-2">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-zinc-400 m-0">
              {t('settings_section_help')}
            </h3>

            {/* Normas */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tick');
                onOpenInfo();
              }}
              className="w-full p-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800/90 border border-zinc-800 flex items-center justify-between gap-2 text-left cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Info className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white">{t('settings_rules_btn')}</div>
                  <div className="text-[10px] text-zinc-400 truncate">{t('settings_rules_desc')}</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
            </button>

            {/* Buscar actualizaciones en la app instalada */}
            <div className="rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden">
              <button
                type="button"
                disabled={updateCheckStatus === 'checking'}
                onClick={async () => {
                  triggerHaptic('tap');
                  if (updateCheckStatus === 'available') {
                    applyAppUpdate();
                    return;
                  }
                  setUpdateCheckStatus('checking');
                  const hasNew = await checkForAppUpdate();
                  setUpdateCheckStatus(hasNew ? 'available' : 'uptodate');
                  if (hasNew) triggerHaptic('success');
                }}
                className="w-full p-2.5 hover:bg-zinc-800/90 flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-60"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <RefreshCw
                    className={`w-4 h-4 text-[var(--accent)] shrink-0 ${
                      updateCheckStatus === 'checking' ? 'animate-spin' : ''
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white">
                      {updateCheckStatus === 'available'
                        ? lang === 'en'
                          ? 'New version ready — Tap to update'
                          : '¡Nueva versión lista! Pulsa para actualizar'
                        : lang === 'en'
                        ? 'Check for app updates'
                        : 'Buscar actualizaciones'}
                    </div>
                    <div className="text-[10px] text-zinc-400 truncate">
                      {updateCheckStatus === 'checking'
                        ? lang === 'en'
                          ? 'Checking server...'
                          : 'Comprobando última versión...'
                        : updateCheckStatus === 'uptodate'
                        ? lang === 'en'
                          ? 'You are on the latest version ✓'
                          : 'Ya tienes la última versión ✓'
                        : lang === 'en'
                        ? 'Update without uninstalling the app'
                        : 'Actualiza sin desinstalar ni volver a Google'}
                    </div>
                  </div>
                </div>
                {updateCheckStatus === 'available' ? (
                  <span className="px-2 py-1 rounded-lg bg-[var(--accent)] text-black font-black text-[10px] uppercase shrink-0">
                    {lang === 'en' ? 'Update' : 'Actualizar'}
                  </span>
                ) : (
                  <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
                )}
              </button>
              {updateCheckStatus === 'uptodate' && (
                <div className="px-3 pb-2.5 pt-1 border-t border-zinc-800/80 flex items-center justify-between gap-2">
                  <span className="text-[10px] text-zinc-400">
                    {lang === 'en' ? 'Still seeing old cache?' : '¿Sigues viendo algo antiguo?'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('tick');
                      applyAppUpdate();
                    }}
                    className="text-[10px] font-black text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    {lang === 'en' ? 'Force reload' : 'Forzar recarga'}
                  </button>
                </div>
              )}
            </div>

            {/* Instalar en móvil */}
            <div className="rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowInstallGuide((prev) => !prev)}
                className="w-full p-2.5 hover:bg-zinc-800/90 flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Smartphone className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white">{t('settings_install_btn')}</div>
                    <div className="text-[10px] text-zinc-400 truncate">{t('settings_install_desc')}</div>
                  </div>
                </div>
                {showInstallGuide ? (
                  <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
                )}
              </button>
              {showInstallGuide && (
                <div className="px-3 pb-3 pt-1 border-t border-zinc-800/80 space-y-1.5 text-[11px] text-zinc-300">
                  <p className="m-0">{t('settings_install_android')}</p>
                  <p className="m-0">{t('settings_install_ios')}</p>
                </div>
              )}
            </div>

            {/* Buzón de sugerencias */}
            <div className="rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowFeedback((prev) => !prev)}
                className="w-full p-2.5 hover:bg-zinc-800/90 flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Send className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white">{t('settings_feedback_title')}</div>
                    <div className="text-[10px] text-zinc-400 truncate">{t('settings_feedback_desc')}</div>
                  </div>
                </div>
                {showFeedback ? (
                  <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
                )}
              </button>

              {showFeedback && (
                <div className="p-3 border-t border-zinc-800/80 space-y-2.5">
                  <form onSubmit={handleSubmitReport} className="space-y-2 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setReportCategory('sugerencia')}
                        className={`py-1.5 px-2 rounded-xl border font-bold text-[11px] transition cursor-pointer ${
                          reportCategory === 'sugerencia'
                            ? 'bg-[var(--accent)] text-black border-[var(--accent)]'
                            : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                        }`}
                      >
                        {t('settings_feedback_suggest')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setReportCategory('cancha_rota')}
                        className={`py-1.5 px-2 rounded-xl border font-bold text-[11px] transition cursor-pointer ${
                          reportCategory === 'cancha_rota'
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                            : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                        }`}
                      >
                        {t('settings_feedback_broken')}
                      </button>
                    </div>

                    <textarea
                      required
                      rows={3}
                      value={reportMessage}
                      onChange={(e) => setReportMessage(e.target.value)}
                      placeholder={t('settings_feedback_placeholder')}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-white placeholder-zinc-500 text-xs focus:outline-none focus:border-[var(--accent)] resize-none"
                    />

                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-[var(--accent)] font-black text-xs uppercase tracking-wider border border-zinc-700 transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {t('settings_feedback_send')}
                    </button>
                  </form>

                  {reportSentNotice && (
                    <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" />
                      {t('settings_feedback_sent')}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Pie discreto con acceso oculto DEV */}
          {!user.isDeveloper && (
            <div className="pt-1 pb-2 text-center">
              {!showDevUnlock ? (
                <button
                  type="button"
                  onClick={() => {
                    const next = devTapCount + 1;
                    if (next >= 5) {
                      setShowDevUnlock(true);
                      setDevTapCount(0);
                    } else {
                      setDevTapCount(next);
                    }
                  }}
                  className="text-[10px] font-medium text-zinc-600 select-none cursor-default bg-transparent border-0"
                >
                  PachangAPP · Pamplona
                </button>
              ) : (
                <form
                  onSubmit={handleUnlockDev}
                  className="inline-flex items-center gap-1.5 bg-zinc-950 border border-zinc-800 p-1.5 rounded-xl"
                >
                  <input
                    type="password"
                    value={devPinInput}
                    onChange={(e) => {
                      setDevPinInput(e.target.value);
                      setDevPinError(false);
                    }}
                    placeholder="PIN DEV"
                    className="w-24 px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1 rounded-lg bg-[var(--accent)] text-black font-black text-[10px] uppercase cursor-pointer"
                  >
                    OK
                  </button>
                  {devPinError && <span className="text-[10px] text-rose-400 font-bold">Error</span>}
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
