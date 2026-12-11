import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Compass,
  MessageCircle,
  MapPin,
  Bell,
  KeyRound,
  Check,
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { TierIcon } from './TierIcon';
import { triggerHaptic } from '../utils/haptics';

interface TutorialCarouselModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TutorialCarouselModal: React.FC<TutorialCarouselModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { t, lang } = useI18n();
  const [step, setStep] = useState(0);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStep(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const slides = [
    {
      badge: t('tutorial_s1_badge'),
      title: t('tutorial_s1_title'),
      desc: t('tutorial_s1_desc'),
      accent: 'from-emerald-500/20 via-zinc-900 to-orange-500/20',
      visual: (
        <div className="relative flex flex-col items-center justify-center gap-3 py-2">
          <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-zinc-950/90 border border-white/15 shadow-lg">
            <span className="px-3 py-1.5 rounded-xl bg-emerald-500 text-black font-black text-xs flex items-center gap-1.5 shadow-[0_0_16px_rgba(16,185,129,0.5)]">
              ⚽ {t('explore_sport_futbol')}
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-orange-500/20 text-orange-300 border border-orange-500/40 font-black text-xs flex items-center gap-1.5">
              🏀 {t('explore_sport_basket')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-10 h-14 rounded-xl bg-zinc-800/60 border border-zinc-700/60 opacity-50 scale-90" />
            <div className="w-28 h-16 rounded-2xl bg-zinc-900 border-2 border-white/80 shadow-[0_0_20px_rgba(255,255,255,0.28)] flex flex-col items-center justify-center gap-1 px-2">
              <Compass className="w-5 h-5 text-[var(--accent)]" />
              <span className="text-[10px] font-black text-white uppercase tracking-wider truncate">
                Biurdana
              </span>
            </div>
            <div className="w-10 h-14 rounded-xl bg-zinc-800/60 border border-zinc-700/60 opacity-50 scale-90" />
          </div>
        </div>
      ),
    },
    {
      badge: t('tutorial_s2_badge'),
      title: t('tutorial_s2_title'),
      desc: t('tutorial_s2_desc'),
      accent: 'from-emerald-500/20 via-zinc-900 to-cyan-500/15',
      visual: (
        <div className="w-full max-w-[240px] mx-auto space-y-2 py-1">
          <div className="flex items-center gap-2 p-2.5 rounded-2xl bg-zinc-950/90 border-2 border-[var(--accent)] shadow-[0_0_18px_rgba(var(--accent-rgb),0.28)]">
            <div className="w-7 h-7 rounded-full bg-[var(--accent)] text-black font-black text-xs flex items-center justify-center shrink-0">
              ⚡
            </div>
            <div className="min-w-0 flex-1 text-left">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-black text-white">Mikel</span>
                <span className="px-1.5 py-0.5 rounded-md bg-[var(--accent)] text-black text-[8px] font-black uppercase">
                  {lang === 'en' ? 'TODAY 19:00' : 'HOY 19:00'}
                </span>
              </div>
              <p className="text-[10px] text-zinc-300 m-0 truncate">
                {lang === 'en' ? 'Bringing the ball, who is in?' : 'Llevo balón, ¿quién baja?'}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-end gap-1.5 opacity-75">
            <MessageCircle className="w-3.5 h-3.5 text-zinc-400" />
            <span className="text-[10px] font-bold text-zinc-400">
              {lang === 'en' ? 'Live court chat' : 'Chat en vivo de la pista'}
            </span>
          </div>
        </div>
      ),
    },
    {
      badge: t('tutorial_s3_badge'),
      title: t('tutorial_s3_title'),
      desc: t('tutorial_s3_desc'),
      accent: 'from-fuchsia-500/20 via-zinc-900 to-sky-500/20',
      visual: (
        <div className="flex items-center justify-center gap-4 py-2">
          <div className="relative w-16 h-16 rounded-2xl bg-zinc-950 border border-[var(--accent)]/60 flex flex-col items-center justify-center shadow-[0_0_20px_rgba(var(--accent-rgb),0.25)]">
            <MapPin className="w-6 h-6 text-[var(--accent)]" />
            <span className="text-[9px] font-black text-white mt-0.5">≤ 150m</span>
          </div>
          <div className="text-left space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-black text-xs">
              +10 PTS
            </div>
            <div className="flex items-center gap-1.5">
              <TierIcon tierId="fire" className="w-5 h-5" />
              <TierIcon tierId="blue_fire" className="w-5 h-5" />
              <TierIcon tierId="cosmic" className="w-5 h-5" />
              <TierIcon tierId="lightning" className="w-5 h-5" />
            </div>
          </div>
        </div>
      ),
    },
    {
      badge: t('tutorial_s4_badge'),
      title: t('tutorial_s4_title'),
      desc: t('tutorial_s4_desc'),
      accent: 'from-amber-500/20 via-zinc-900 to-rose-500/20',
      visual: (
        <div className="w-full max-w-[240px] mx-auto space-y-1.5 py-1">
          <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-[11px]">
            <span className="font-bold text-zinc-200">{lang === 'en' ? 'Cancel > 1h before' : 'Cancelar > 1h antes'}</span>
            <span className="font-black text-emerald-300">0 PTS</span>
          </div>
          <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-[11px]">
            <span className="font-bold text-zinc-200">{lang === 'en' ? 'Last minute (< 1h)' : 'Última hora (< 1h)'}</span>
            <span className="font-black text-amber-300">-3 PTS</span>
          </div>
          <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-[11px]">
            <span className="font-bold text-zinc-200 flex items-center gap-1">
              <Bell className="w-3 h-3 text-rose-400" />
              {lang === 'en' ? 'No-show (> 2h)' : 'No acudir (> 2h)'}
            </span>
            <span className="font-black text-rose-300">-5 PTS</span>
          </div>
        </div>
      ),
    },
    {
      badge: t('tutorial_s5_badge'),
      title: t('tutorial_s5_title'),
      desc: t('tutorial_s5_desc'),
      accent: 'from-sky-500/20 via-zinc-900 to-emerald-500/20',
      visual: (
        <div className="flex flex-col items-center justify-center gap-2 py-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white text-zinc-900 font-bold text-xs shadow-md">
            <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            <span>Google Sync</span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-700 font-mono text-xs font-black tracking-widest text-[var(--accent)]">
            <KeyRound className="w-3.5 h-3.5" />
            <span>PACH-7X9K-2M</span>
          </div>
        </div>
      ),
    },
  ];

  const total = slides.length;
  const current = slides[step];

  const goTo = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(total - 1, nextIdx));
    if (clamped !== step) {
      triggerHaptic('tick');
      setStep(clamped);
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) >= 45) {
      if (dx < 0) goTo(step + 1);
      else goTo(step - 1);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-zinc-900 border-2 border-white/75 shadow-[0_0_28px_rgba(255,255,255,0.2)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider text-white m-0">
              {t('tutorial_title')}
            </h2>
            <p className="text-[10px] font-bold text-zinc-400 m-0">
              {t('tutorial_step')} {step + 1} {t('tutorial_of')} {total}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 flex items-center justify-center cursor-pointer"
            aria-label={t('tutorial_skip')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Slide Content */}
        <div className="p-5 space-y-4">
          <div
            key={step}
            className={`min-h-[146px] rounded-2xl bg-gradient-to-br ${current.accent} border border-zinc-800 p-4 flex items-center justify-center animate-tab-enter`}
          >
            {current.visual}
          </div>

          <div key={`text-${step}`} className="text-center space-y-2 animate-tab-enter">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[var(--accent)]/15 border border-[var(--accent)]/40 text-[10px] font-black uppercase tracking-wider text-[var(--accent)]">
              {current.badge}
            </span>
            <h3 className="text-base font-black text-white m-0 leading-snug">
              {current.title}
            </h3>
            <p className="text-xs text-zinc-300 leading-relaxed m-0 min-h-[54px]">
              {current.desc}
            </p>
          </div>

          {/* Dots */}
          <div className="flex items-center justify-center gap-1.5 pt-1">
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => goTo(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === step
                    ? 'w-7 bg-[var(--accent)] shadow-[0_0_10px_rgba(var(--accent-rgb),0.7)]'
                    : 'w-2 bg-zinc-700 hover:bg-zinc-600'
                }`}
                aria-label={`${t('tutorial_step')} ${idx + 1}`}
              />
            ))}
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => goTo(step - 1)}
              className="px-3.5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{t('tutorial_prev')}</span>
            </button>

            {step < total - 1 ? (
              <button
                type="button"
                onClick={() => goTo(step + 1)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[var(--accent)] hover:brightness-110 text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer shadow-lg"
              >
                <span>{t('tutorial_next')}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('success');
                  onClose();
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[var(--accent)] hover:brightness-110 text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>{t('tutorial_done')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
