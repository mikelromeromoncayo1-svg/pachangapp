import React, { useState, useEffect, useCallback } from 'react';
import { X, ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { triggerHaptic } from '../utils/haptics';
import type { ActiveTab } from './BottomNav';
import type { TranslationKey } from '../utils/i18n';

interface TutorialCarouselModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: ActiveTab;
  onNavigateTab: (tab: ActiveTab) => void;
}

interface TourStep {
  tab: ActiveTab;
  target: string;
  badgeKey: TranslationKey;
  titleKey: TranslationKey;
  descKey: TranslationKey;
  preferredPlacement?: 'top' | 'bottom';
}

const TOUR_STEPS: TourStep[] = [
  {
    tab: 'explore',
    target: 'sport-switch',
    badgeKey: 'tutorial_s1_badge',
    titleKey: 'tutorial_s1_title',
    descKey: 'tutorial_s1_desc',
    preferredPlacement: 'bottom',
  },
  {
    tab: 'explore',
    target: 'explore-filters',
    badgeKey: 'tutorial_s2_badge',
    titleKey: 'tutorial_s2_title',
    descKey: 'tutorial_s2_desc',
    preferredPlacement: 'bottom',
  },
  {
    tab: 'explore',
    target: 'court-selector',
    badgeKey: 'tutorial_s3_badge',
    titleKey: 'tutorial_s3_title',
    descKey: 'tutorial_s3_desc',
    preferredPlacement: 'bottom',
  },
  {
    tab: 'explore',
    target: 'court-chat',
    badgeKey: 'tutorial_s4_badge',
    titleKey: 'tutorial_s4_title',
    descKey: 'tutorial_s4_desc',
    preferredPlacement: 'top',
  },
  {
    tab: 'explore',
    target: 'join-btn',
    badgeKey: 'tutorial_s5_badge',
    titleKey: 'tutorial_s5_title',
    descKey: 'tutorial_s5_desc',
    preferredPlacement: 'top',
  },
  {
    tab: 'commitments',
    target: 'commitments-area',
    badgeKey: 'tutorial_s6_badge',
    titleKey: 'tutorial_s6_title',
    descKey: 'tutorial_s6_desc',
    preferredPlacement: 'bottom',
  },
  {
    tab: 'profile',
    target: 'profile-cards',
    badgeKey: 'tutorial_s7_badge',
    titleKey: 'tutorial_s7_title',
    descKey: 'tutorial_s7_desc',
    preferredPlacement: 'bottom',
  },
  {
    tab: 'profile',
    target: 'profile-settings',
    badgeKey: 'tutorial_s8_badge',
    titleKey: 'tutorial_s8_title',
    descKey: 'tutorial_s8_desc',
    preferredPlacement: 'bottom',
  },
];

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export const TutorialCarouselModal: React.FC<TutorialCarouselModalProps> = ({
  isOpen,
  onClose,
  activeTab,
  onNavigateTab,
}) => {
  const { t } = useI18n();
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<SpotlightRect | null>(null);

  const current = TOUR_STEPS[step];
  const total = TOUR_STEPS.length;

  // Reiniciar al abrir
  useEffect(() => {
    if (isOpen) {
      setStep(0);
      setRect(null);
    }
  }, [isOpen]);

  // Cambiar automáticamente a la pestaña del paso actual
  useEffect(() => {
    if (!isOpen) return;
    if (activeTab !== current.tab) {
      onNavigateTab(current.tab);
    }
  }, [isOpen, current.tab, activeTab, onNavigateTab]);

  // Medir y seguir el elemento real en pantalla
  const measureTarget = useCallback((shouldScroll: boolean) => {
    const el = document.querySelector(`[data-tour="${current.target}"]`) as HTMLElement | null;
    if (!el) return false;

    if (shouldScroll) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return false;

    const pad = 6;
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const clampedTop = Math.max(8, Math.min(vh - 60, r.top - pad));
    const maxHeight = Math.min(r.height + pad * 2, vh * 0.42);
    const clampedLeft = Math.max(6, r.left - pad);
    const clampedWidth = Math.min(vw - clampedLeft - 6, r.width + pad * 2);

    setRect({
      top: clampedTop,
      left: clampedLeft,
      width: Math.max(40, clampedWidth),
      height: Math.max(36, maxHeight),
    });
    return true;
  }, [current.target]);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    let attempts = 0;
    let scrolledOnce = false;

    const tryFind = () => {
      if (cancelled) return;
      const found = measureTarget(!scrolledOnce);
      if (found) {
        scrolledOnce = true;
        // Re-medir tras completar el scroll suave
        window.setTimeout(() => {
          if (!cancelled) measureTarget(false);
        }, 320);
        window.setTimeout(() => {
          if (!cancelled) measureTarget(false);
        }, 650);
      } else if (attempts < 25) {
        attempts += 1;
        window.setTimeout(tryFind, 80);
      } else {
        setRect(null);
      }
    };

    const startTimer = window.setTimeout(tryFind, 60);

    const onUpdate = () => measureTarget(false);
    window.addEventListener('scroll', onUpdate, true);
    window.addEventListener('resize', onUpdate);

    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      window.removeEventListener('scroll', onUpdate, true);
      window.removeEventListener('resize', onUpdate);
    };
  }, [isOpen, step, activeTab, measureTarget]);

  if (!isOpen) return null;

  const goTo = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(total - 1, nextIdx));
    if (clamped !== step) {
      triggerHaptic('tick');
      setStep(clamped);
    }
  };

  const handleFinish = () => {
    triggerHaptic('success');
    onNavigateTab('explore');
    onClose();
  };

  // Decidir si el comentario + flecha va arriba o abajo del foco
  const vh = typeof window !== 'undefined' ? window.innerHeight : 700;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;

  let placeAbove = current.preferredPlacement === 'top';
  if (rect) {
    const spaceBelow = vh - (rect.top + rect.height);
    const spaceAbove = rect.top;
    if (placeAbove && spaceAbove < 215 && spaceBelow > spaceAbove) {
      placeAbove = false;
    } else if (!placeAbove && spaceBelow < 215 && spaceAbove > spaceBelow) {
      placeAbove = true;
    }
  }

  // Posición horizontal de la flecha apuntando al centro del foco
  const cardWidth = Math.min(vw - 24, 380);
  const cardLeft = (vw - cardWidth) / 2;
  const targetCenterX = rect ? rect.left + rect.width / 2 : vw / 2;
  const arrowLeftInCard = Math.max(24, Math.min(cardWidth - 44, targetCenterX - cardLeft - 12));

  const cardStyle: React.CSSProperties = rect
    ? placeAbove
      ? {
          bottom: Math.max(16, vh - rect.top + 18),
          left: cardLeft,
          width: cardWidth,
        }
      : {
          top: Math.min(vh - 230, rect.top + rect.height + 18),
          left: cardLeft,
          width: cardWidth,
        }
    : {
        top: '50%',
        left: cardLeft,
        width: cardWidth,
        transform: 'translateY(-50%)',
      };

  return (
    <div
      className="fixed inset-0 z-[80] overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={t('tutorial_title')}
    >
      {/* Fondo oscuro con recorte real (spotlight) sobre el elemento de la app */}
      {rect ? (
        <div
          className="fixed rounded-2xl pointer-events-none transition-all duration-300 ease-out"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow:
              '0 0 0 9999px rgba(0, 0, 0, 0.78), 0 0 0 3px var(--accent), 0 0 28px rgba(var(--accent-rgb), 0.75)',
          }}
        />
      ) : (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs" />
      )}

      {/* Capa clicable transparente para bloquear toques accidentales fuera del comentario */}
      <div className="fixed inset-0" />

      {/* Tarjeta de comentario con flecha animada apuntando al elemento */}
      <div
        key={step}
        className="fixed z-10 rounded-3xl bg-zinc-900/98 border-2 border-white/80 shadow-[0_12px_40px_rgba(0,0,0,0.75)] p-4 space-y-3 animate-tab-enter"
        style={cardStyle}
      >
        {/* Flecha apuntando hacia el foco */}
        {rect && (
          <div
            className={`pointer-events-none absolute flex items-center justify-center ${
              placeAbove ? '-bottom-6' : '-top-6'
            }`}
            style={{ left: arrowLeftInCard }}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              className="text-[var(--accent)] drop-shadow-[0_0_8px_rgba(var(--accent-rgb),0.9)] animate-bounce"
            >
              {placeAbove ? (
                <path
                  d="M12 4v14m0 0l-6-6m6 6l6-6"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : (
                <path
                  d="M12 20V6m0 0l-6 6m6-6l6 6"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </svg>
          </div>
        )}

        {/* Cabecera + barra de progreso */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-[var(--accent)]/15 border border-[var(--accent)]/45 text-[10px] font-black uppercase tracking-wider text-[var(--accent)]">
            {t(current.badgeKey)}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold text-zinc-300 cursor-pointer"
            aria-label={t('tutorial_skip')}
          >
            <span>{t('tutorial_skip')}</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Texto claro y directo */}
        <div className="space-y-1">
          <h3 className="text-sm sm:text-base font-black text-white m-0 leading-snug">
            {t(current.titleKey)}
          </h3>
          <p className="text-xs text-zinc-300 leading-relaxed m-0">
            {t(current.descKey)}
          </p>
        </div>

        {/* Puntos de progreso clicables */}
        <div className="flex items-center justify-center gap-1.5 pt-0.5">
          {TOUR_STEPS.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => goTo(idx)}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === step
                  ? 'w-6 bg-[var(--accent)] shadow-[0_0_8px_rgba(var(--accent-rgb),0.8)]'
                  : idx < step
                  ? 'w-2 bg-[var(--accent)]/50'
                  : 'w-2 bg-zinc-700'
              }`}
              aria-label={`${t('tutorial_step')} ${idx + 1}`}
            />
          ))}
        </div>

        {/* Controles */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => goTo(step - 1)}
            className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{t('tutorial_prev')}</span>
          </button>

          {step < total - 1 ? (
            <button
              type="button"
              onClick={() => goTo(step + 1)}
              className="flex-1 py-2 px-4 rounded-xl bg-[var(--accent)] hover:brightness-110 text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer shadow-lg"
            >
              <span>{t('tutorial_next')}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="flex-1 py-2 px-4 rounded-xl bg-[var(--accent)] hover:brightness-110 text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>{t('tutorial_done')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
