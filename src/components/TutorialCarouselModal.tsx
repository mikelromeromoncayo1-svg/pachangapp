import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Check,
  Play,
  Pause,
  RotateCcw,
  MapPin,
  MessageCircle,
  Bell,
  KeyRound,
  Share2,
  Map,
  Flame,
  Copy,
  Sun,
  Moon,
  Sparkles,
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { TierIcon } from './TierIcon';
import { triggerHaptic } from '../utils/haptics';
import type { ReliabilityTierId } from '../utils/tiers';

interface TutorialCarouselModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SLIDE_DURATION_MS = 4800;
const TOTAL_SLIDES = 7;

const TIER_SEQUENCE: { id: ReliabilityTierId; nameEs: string; nameEn: string; pts: string }[] = [
  { id: 'spark', nameEs: 'Chispa', nameEn: 'Spark', pts: '<80' },
  { id: 'ember', nameEs: 'Brasa', nameEn: 'Ember', pts: '80+' },
  { id: 'fire', nameEs: 'Fuego', nameEn: 'Fire', pts: '100+' },
  { id: 'purple_fire', nameEs: 'Fuego Morado', nameEn: 'Purple Fire', pts: '120+' },
  { id: 'blue_fire', nameEs: 'Fuego Azul', nameEn: 'Blue Fire', pts: '150+' },
  { id: 'cosmic', nameEs: 'Modo Espacial', nameEn: 'Cosmic Mode', pts: '200+' },
  { id: 'lightning', nameEs: 'Modo Rayo', nameEn: 'Lightning Mode', pts: '280+' },
];

/** Indicador visual de toque con onda expansiva tipo vídeo tutorial */
const TapCursor: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`pointer-events-none relative inline-flex items-center justify-center ${className}`}>
    <span className="absolute w-7 h-7 rounded-full border-2 border-white/90 animate-tut-ripple" />
    <span className="relative w-5 h-5 rounded-full bg-white text-black text-[11px] flex items-center justify-center shadow-[0_2px_10px_rgba(0,0,0,0.6)] animate-tut-hand">
      👆
    </span>
  </span>
);

export const TutorialCarouselModal: React.FC<TutorialCarouselModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { t, lang } = useI18n();
  const [step, setStep] = useState(0);
  const [progress, setProgress] = useState(0); // 0..100
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const stepRef = useRef(0);

  useEffect(() => {
    if (isOpen) {
      stepRef.current = 0;
      elapsedRef.current = 0;
      setStep(0);
      setProgress(0);
      setIsPaused(false);
    }
  }, [isOpen]);

  // Timeline 60fps limpio sin setState anidado
  useEffect(() => {
    if (!isOpen || isPaused) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(100, now - lastTime);
      lastTime = now;
      elapsedRef.current += dt;

      if (elapsedRef.current >= SLIDE_DURATION_MS) {
        elapsedRef.current = 0;
        const nextStep = stepRef.current < TOTAL_SLIDES - 1 ? stepRef.current + 1 : 0;
        stepRef.current = nextStep;
        setStep(nextStep);
        setProgress(0);
      } else {
        setProgress((elapsedRef.current / SLIDE_DURATION_MS) * 100);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, isPaused]);

  const goTo = useCallback((nextIdx: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_SLIDES - 1, nextIdx));
    triggerHaptic('tick');
    stepRef.current = clamped;
    elapsedRef.current = 0;
    setStep(clamped);
    setProgress(0);
  }, []);

  if (!isOpen) return null;

  // 4 fases por escena (0..3) sincronizadas con la barra Stories
  const phase = progress < 25 ? 0 : progress < 50 ? 1 : progress < 75 ? 2 : 3;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) >= 40) {
      if (dx < 0) goTo(step + 1);
      else goTo(step - 1);
    }
  };

  const renderScene = () => {
    switch (step) {
      // ESCENA 1: EXPLORAR, CAMBIO DE DEPORTE Y CARRUSEL + MAPA
      case 0: {
        const isBasketDemo = phase >= 1;
        const courtIndex = phase < 2 ? 0 : phase === 2 ? 1 : 2;
        const demoCourts = ['Biurdana', 'Mendillorri', 'Cuatrovientos'];
        const accentColor = isBasketDemo ? '#f97316' : '#10b981';

        return (
          <div className="w-full h-full flex flex-col items-center justify-between gap-2.5 py-1">
            {/* Switch Fútbol / Basket */}
            <div className="relative flex items-center gap-1.5 p-1 rounded-2xl bg-zinc-950/90 border border-white/15 shadow-lg">
              <div
                className={`px-3 py-1.5 rounded-xl font-black text-[11px] flex items-center gap-1 transition-all duration-300 ${
                  !isBasketDemo
                    ? 'bg-emerald-500 text-black shadow-[0_0_16px_rgba(16,185,129,0.6)] scale-105'
                    : 'text-zinc-400'
                }`}
              >
                <span>⚽</span>
                <span>{t('explore_sport_futbol')}</span>
              </div>
              <div
                className={`relative px-3 py-1.5 rounded-xl font-black text-[11px] flex items-center gap-1 transition-all duration-300 ${
                  isBasketDemo
                    ? 'bg-orange-500 text-black shadow-[0_0_16px_rgba(249,115,22,0.6)] scale-105'
                    : 'text-zinc-400'
                }`}
              >
                <span>🏀</span>
                <span>{t('explore_sport_basket')}</span>
                {phase === 0 && <TapCursor className="absolute -bottom-2.5 -right-2" />}
              </div>
            </div>

            {/* Mini Carrusel de Pistas */}
            <div className="flex items-center justify-center gap-2 w-full overflow-hidden px-1">
              <div className="w-14 h-16 rounded-xl bg-zinc-800/60 border border-zinc-700/60 opacity-45 scale-90 flex items-center justify-center text-[9px] font-bold text-zinc-400 shrink-0 transition-all duration-300">
                {demoCourts[(courtIndex + 2) % 3].slice(0, 6)}
              </div>
              <div
                key={`${courtIndex}-${isBasketDemo ? 'b' : 'f'}`}
                className="w-32 h-20 rounded-2xl bg-zinc-950/95 border-2 flex flex-col items-center justify-center gap-1 px-2 shrink-0 animate-tab-enter"
                style={{
                  borderColor: 'rgba(255,255,255,0.85)',
                  boxShadow: `0 0 24px ${accentColor}66`,
                }}
              >
                <span className="text-base animate-bounce">{isBasketDemo ? '🏀' : '⚽'}</span>
                <span className="text-[11px] font-black text-white uppercase tracking-wider truncate">
                  {demoCourts[courtIndex]}
                </span>
                <span
                  className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full text-black transition-colors duration-300"
                  style={{ backgroundColor: accentColor }}
                >
                  {courtIndex + 4} {lang === 'en' ? 'players' : 'apuntados'}
                </span>
              </div>
              <div className="w-14 h-16 rounded-xl bg-zinc-800/60 border border-zinc-700/60 opacity-45 scale-90 flex items-center justify-center text-[9px] font-bold text-zinc-400 shrink-0 transition-all duration-300">
                {demoCourts[(courtIndex + 1) % 3].slice(0, 6)}
              </div>
            </div>

            {/* Botón Mapa */}
            <div
              className={`relative inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black border transition-all duration-300 ${
                phase === 3
                  ? 'bg-white text-zinc-900 border-white shadow-[0_0_16px_rgba(255,255,255,0.5)] scale-105'
                  : 'bg-zinc-900/80 text-zinc-300 border-zinc-700'
              }`}
            >
              <Map className="w-3 h-3" style={{ color: phase === 3 ? '#090b0e' : accentColor }} />
              <span>{lang === 'en' ? 'Pamplona Map' : 'Mapa de Pamplona'}</span>
              {phase === 2 && <TapCursor className="absolute -bottom-2.5 -right-2" />}
            </div>
          </div>
        );
      }

      // ESCENA 2: APUNTARSE Y TARJETA CON ÓRBITA NEÓN
      case 1: {
        const joined = phase >= 2;
        const capacityPct = joined ? 50 : 40;
        const capacityCount = joined ? '5/10' : '4/10';

        return (
          <div className="w-full max-w-[255px] mx-auto flex flex-col gap-2 py-1">
            {/* Cabecera de capacidad */}
            <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-2xl bg-zinc-950/90 border border-zinc-800">
              <div className="text-left min-w-0">
                <div className="text-[10px] font-black text-zinc-400 uppercase">
                  {lang === 'en' ? 'TODAY · 19:00' : 'HOY · 19:00'}
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <div className="w-20 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
                      style={{ width: `${capacityPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-black text-[var(--accent)]">{capacityCount}</span>
                </div>
              </div>
              <div
                className={`relative px-3 py-1.5 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all duration-300 ${
                  joined
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-[var(--accent)] text-black shadow-[0_0_16px_rgba(var(--accent-rgb),0.55)] animate-pulse'
                }`}
              >
                {joined ? (lang === 'en' ? 'Joined ✓' : 'Apuntado ✓') : lang === 'en' ? '+ Join' : '+ Me apunto'}
                {phase === 0 && <TapCursor className="absolute -bottom-2.5 -right-2" />}
              </div>
            </div>

            {phase === 1 ? (
              <div className="px-3 py-2.5 rounded-2xl bg-zinc-950 border border-[var(--accent)]/70 flex items-center justify-between gap-2 animate-tab-enter">
                <span className="px-2 py-1 rounded-lg bg-[var(--accent)] text-black font-black text-[10px]">
                  {lang === 'en' ? 'TODAY' : 'HOY'}
                </span>
                <span className="px-2 py-1 rounded-lg bg-zinc-800 text-white font-black text-[10px] border border-white/25">
                  19:00
                </span>
                <span className="text-[10px] font-bold text-zinc-300">⚡ {lang === 'en' ? 'Confirm' : 'Confirmar'}</span>
              </div>
            ) : (
              <div
                className={`relative rounded-2xl transition-all duration-500 ${
                  joined ? 'card-orbit-border p-[2px]' : 'border border-zinc-800 opacity-55'
                }`}
              >
                <div className="p-2.5 rounded-[14px] bg-zinc-950/95 flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-[var(--accent)] text-black font-black text-sm flex items-center justify-center shrink-0">
                    ⚡
                  </div>
                  <div className="min-w-0 flex-1 text-left">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-black text-white truncate">
                        {lang === 'en' ? 'You' : 'Tú'}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-[var(--accent)] text-black text-[8px] font-black uppercase">
                        19:00
                      </span>
                    </div>
                    <span className="text-[10px] text-zinc-400">
                      {joined
                        ? lang === 'en'
                          ? 'Neon orbit active'
                          : 'Órbita neón activa'
                        : lang === 'en'
                        ? 'Tap Join to reserve'
                        : 'Pulsa Me apunto'}
                    </span>
                  </div>
                  {joined && <Sparkles className="w-4 h-4 text-[var(--accent)] animate-spin shrink-0" />}
                </div>
              </div>
            )}
          </div>
        );
      }

      // ESCENA 3: CHAT EN VIVO Y ESCENA VIVA
      case 2: {
        const sentMsg = phase >= 2;
        const gotReply = phase >= 3;

        return (
          <div className="w-full max-w-[260px] mx-auto flex flex-col gap-2 py-1">
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-950/90 via-zinc-900 to-emerald-950/80 border border-white/15">
              <div className="flex items-center gap-1.5">
                <MessageCircle className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span className="text-[10px] font-black text-white">Biurdana · 19°C 🌙</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-ping" />
                <span className="text-[9px] font-bold text-[var(--accent)]">
                  {lang === 'en' ? '4 TODAY' : '4 HOY'}
                </span>
              </div>
            </div>

            <div className="space-y-1.5 min-h-[76px] flex flex-col justify-center">
              {sentMsg ? (
                <div className="self-end max-w-[85%] px-2.5 py-1.5 rounded-2xl rounded-br-sm bg-[var(--accent)] text-black text-[10px] font-black shadow animate-tab-enter">
                  {lang === 'en' ? 'Bringing the ball! ⚽' : '¡Llevo balón! ⚽'}
                </div>
              ) : (
                <div className="flex items-center gap-1.5 justify-center">
                  <div className="relative px-2.5 py-1 rounded-full bg-zinc-900 border border-[var(--accent)]/70 text-[10px] font-bold text-zinc-100">
                    {lang === 'en' ? 'Bringing the ball ⚽' : 'Llevo balón ⚽'}
                    {phase === 1 && <TapCursor className="absolute -bottom-2.5 -right-2" />}
                  </div>
                  <div className="px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-700 text-[10px] font-bold text-zinc-400">
                    {lang === 'en' ? 'Who is in?' : '¿Bajamos?'}
                  </div>
                </div>
              )}

              {phase === 2 && (
                <div className="self-start px-2.5 py-1 rounded-2xl bg-zinc-900 border border-zinc-700 flex items-center gap-1 animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: '120ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: '240ms' }} />
                </div>
              )}

              {gotReply && (
                <div className="self-start max-w-[85%] px-2.5 py-1.5 rounded-2xl rounded-bl-sm bg-zinc-950 border border-[var(--accent)]/75 text-white text-[10px] font-bold flex items-center gap-1.5 animate-tab-enter">
                  <span className="px-1 py-0.5 rounded bg-[var(--accent)] text-black text-[8px] font-black">
                    HOY
                  </span>
                  <span>{lang === 'en' ? "I'm down! 🔥" : '¡Yo bajo también! 🔥'}</span>
                </div>
              )}
            </div>
          </div>
        );
      }

      // ESCENA 4: CHECK-IN GPS CON RADAR EN VIVO
      case 3: {
        const distance = phase === 0 ? 420 : phase === 1 ? 110 : 65;
        const inRange = distance <= 150;
        const confirmed = phase === 3;

        return (
          <div className="flex items-center justify-center gap-4 py-1 w-full">
            <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
              <div
                className={`absolute inset-0 rounded-full border-2 animate-tut-radar ${
                  inRange ? 'border-[var(--accent)]' : 'border-zinc-500'
                }`}
              />
              <div
                className={`absolute inset-2 rounded-full border animate-tut-radar ${
                  inRange ? 'border-[var(--accent)]/70' : 'border-zinc-600/60'
                }`}
                style={{ animationDelay: '0.6s' }}
              />
              <div
                className={`relative w-14 h-14 rounded-2xl bg-zinc-950 border-2 flex flex-col items-center justify-center transition-all duration-300 ${
                  inRange
                    ? 'border-[var(--accent)] shadow-[0_0_22px_rgba(var(--accent-rgb),0.55)]'
                    : 'border-zinc-700'
                }`}
              >
                <MapPin className={`w-5 h-5 ${inRange ? 'text-[var(--accent)] animate-bounce' : 'text-zinc-400'}`} />
                <span className="text-[10px] font-black text-white mt-0.5">{distance}m</span>
              </div>
            </div>

            <div className="flex flex-col items-start gap-2 min-w-[130px]">
              <span
                className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full transition-colors ${
                  inRange
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                {inRange ? '≤ 150m OK' : '> 150m'}
              </span>

              {confirmed ? (
                <div className="px-3 py-1.5 rounded-xl bg-emerald-500 text-black font-black text-xs shadow-[0_0_20px_rgba(16,185,129,0.6)] animate-tut-float">
                  +10 PTS ✓
                </div>
              ) : (
                <div
                  className={`relative px-3 py-1.5 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all ${
                    inRange
                      ? 'bg-[var(--accent)] text-black shadow-lg'
                      : 'bg-zinc-800 text-zinc-500'
                  }`}
                >
                  {lang === 'en' ? 'Check in GPS' : 'Confirmar GPS'}
                  {phase === 2 && <TapCursor className="absolute -bottom-2.5 -right-2" />}
                </div>
              )}
            </div>
          </div>
        );
      }

      // ESCENA 5: 7 RANGOS ANIMADOS Y COMPROMISO
      case 4: {
        const activeTierIdx = Math.min(
          TIER_SEQUENCE.length - 1,
          Math.floor((progress / 100) * TIER_SEQUENCE.length)
        );
        const activeTier = TIER_SEQUENCE[activeTierIdx];

        return (
          <div className="w-full max-w-[260px] mx-auto flex flex-col gap-2 py-1">
            <div className="flex items-center justify-between gap-1 px-2 py-1.5 rounded-2xl bg-zinc-950/90 border border-zinc-800">
              {TIER_SEQUENCE.map((tier, idx) => (
                <div
                  key={tier.id}
                  className={`p-1 rounded-xl transition-all duration-300 ${
                    idx === activeTierIdx
                      ? 'bg-[var(--accent)]/25 scale-125 ring-2 ring-[var(--accent)] shadow-[0_0_12px_rgba(var(--accent-rgb),0.5)]'
                      : idx < activeTierIdx
                      ? 'opacity-85'
                      : 'opacity-35'
                  }`}
                >
                  <TierIcon tierId={tier.id} className="w-4 h-4" />
                </div>
              ))}
            </div>
            <div className="text-center text-[10px] font-black text-[var(--accent)] uppercase tracking-wider">
              {lang === 'en' ? activeTier.nameEn : activeTier.nameEs} · {activeTier.pts} PTS
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className={`px-1.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 transition-transform ${phase === 1 ? 'scale-105' : ''}`}>
                <div className="text-[9px] font-bold text-zinc-300">&gt; 1h</div>
                <div className="text-[10px] font-black text-emerald-300">0 PTS</div>
              </div>
              <div className={`px-1.5 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 transition-transform ${phase === 2 ? 'scale-105' : ''}`}>
                <div className="text-[9px] font-bold text-zinc-300">&lt; 1h</div>
                <div className="text-[10px] font-black text-amber-300">-3 PTS</div>
              </div>
              <div className={`px-1.5 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 transition-transform ${phase === 3 ? 'scale-105' : ''}`}>
                <div className="text-[9px] font-bold text-zinc-300 flex items-center justify-center gap-0.5">
                  <Bell className="w-2.5 h-2.5 text-rose-400 animate-bell-ring" />
                  <span>&gt;2h</span>
                </div>
                <div className="text-[10px] font-black text-rose-300">-5 PTS</div>
              </div>
            </div>
          </div>
        );
      }

      // ESCENA 6: PERFIL PRO HOLOGRÁFICO Y COMPARTIR
      case 5: {
        const shared = phase >= 2;
        return (
          <div className="w-full max-w-[255px] mx-auto flex flex-col gap-2 py-1">
            <div className="relative overflow-hidden p-2.5 rounded-2xl bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 border-2 border-[var(--accent)]/75 shadow-[0_0_24px_rgba(var(--accent-rgb),0.3)] flex items-center justify-between gap-2">
              {/* Destello foil continuo */}
              <span
                className="pointer-events-none absolute inset-0 opacity-40"
                style={{
                  background:
                    'linear-gradient(115deg, transparent 30%, rgba(255,255,255,0.45) 50%, transparent 70%)',
                  animation: 'foilSheenSweep 2.2s ease-in-out infinite',
                }}
              />
              <div className="relative flex items-center gap-2 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[var(--accent)]/20 border border-[var(--accent)]/50 flex items-center justify-center shrink-0">
                  <TierIcon tierId="cosmic" className="w-6 h-6" />
                </div>
                <div className="text-left min-w-0">
                  <div className="text-[11px] font-black text-white truncate">PachangPRO</div>
                  <div className="text-[9px] font-bold text-[var(--accent)] flex items-center gap-1">
                    <Flame className="w-3 h-3 animate-pulse" />
                    <span>210 PTS · 🔥 5</span>
                  </div>
                </div>
              </div>
              <div className="relative px-2.5 py-1.5 rounded-xl bg-[var(--accent)] text-black text-[10px] font-black flex items-center gap-1 shrink-0">
                <Share2 className="w-3 h-3" />
                <span>{lang === 'en' ? 'Share' : 'Enviar'}</span>
                {phase === 1 && <TapCursor className="absolute -bottom-2.5 -right-2" />}
              </div>
            </div>

            <div
              className={`px-3 py-1.5 rounded-xl border text-[10px] font-mono flex items-center justify-between transition-all duration-300 ${
                shared
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 opacity-100 translate-y-0'
                  : 'bg-zinc-900/50 border-zinc-800 text-zinc-500 opacity-45 translate-y-1'
              }`}
            >
              <span className="truncate">pachangapp/?court=biurdana</span>
              <span className="font-sans font-black shrink-0 ml-2">
                {shared ? (lang === 'en' ? 'Copied ✓' : 'Copiado ✓') : 'URL'}
              </span>
            </div>
          </div>
        );
      }

      // ESCENA 7: CUENTA SEGURA Y TEMAS
      default: {
        const googleSynced = phase >= 1;
        const codeCopied = phase >= 2;
        const isDayDemo = phase === 3;

        return (
          <div className="w-full max-w-[255px] mx-auto flex flex-col items-center gap-2 py-1">
            <div
              className={`relative w-full flex items-center justify-between px-3 py-1.5 rounded-xl font-bold text-[11px] shadow transition-all duration-300 ${
                googleSynced
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-white text-zinc-900'
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="font-black">G</span>
                <span>{googleSynced ? 'Google Sync ✓' : 'Google Sign-In'}</span>
              </span>
              {phase === 0 && <TapCursor />}
            </div>

            <div className="w-full flex items-center justify-between px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-700 font-mono text-[11px] font-black tracking-wider text-[var(--accent)]">
              <span className="flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5" />
                <span>PACH-7X9K-2M</span>
              </span>
              <span className="text-[10px] font-sans flex items-center gap-1 text-zinc-300">
                <Copy className="w-3 h-3" />
                {codeCopied ? '✓' : ''}
              </span>
            </div>

            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-950/90 border border-zinc-800 text-[10px] font-bold transition-all">
              <span className={`flex items-center gap-1 transition-all ${!isDayDemo ? 'text-[var(--accent)] scale-105' : 'text-zinc-500'}`}>
                <Moon className="w-3 h-3" /> {lang === 'en' ? 'Night' : 'Noche'}
              </span>
              <span className="text-zinc-600">/</span>
              <span className={`flex items-center gap-1 transition-all ${isDayDemo ? 'text-amber-400 scale-105' : 'text-zinc-500'}`}>
                <Sun className="w-3 h-3" /> {lang === 'en' ? 'Day' : 'Día'}
              </span>
            </div>
          </div>
        );
      }
    }
  };

  const slidesMeta = [
    {
      badge: t('tutorial_s1_badge'),
      title: t('tutorial_s1_title'),
      desc: t('tutorial_s1_desc'),
      accent: 'from-emerald-500/20 via-zinc-900 to-orange-500/20',
    },
    {
      badge: t('tutorial_s2_badge'),
      title: t('tutorial_s2_title'),
      desc: t('tutorial_s2_desc'),
      accent: 'from-emerald-500/20 via-zinc-900 to-cyan-500/15',
    },
    {
      badge: t('tutorial_s3_badge'),
      title: t('tutorial_s3_title'),
      desc: t('tutorial_s3_desc'),
      accent: 'from-indigo-500/20 via-zinc-900 to-emerald-500/20',
    },
    {
      badge: t('tutorial_s4_badge'),
      title: t('tutorial_s4_title'),
      desc: t('tutorial_s4_desc'),
      accent: 'from-sky-500/20 via-zinc-900 to-emerald-500/20',
    },
    {
      badge: t('tutorial_s5_badge'),
      title: t('tutorial_s5_title'),
      desc: t('tutorial_s5_desc'),
      accent: 'from-fuchsia-500/20 via-zinc-900 to-amber-500/20',
    },
    {
      badge: t('tutorial_s6_badge'),
      title: t('tutorial_s6_title'),
      desc: t('tutorial_s6_desc'),
      accent: 'from-violet-500/20 via-zinc-900 to-cyan-500/20',
    },
    {
      badge: t('tutorial_s7_badge'),
      title: t('tutorial_s7_title'),
      desc: t('tutorial_s7_desc'),
      accent: 'from-sky-500/20 via-zinc-900 to-zinc-800/40',
    },
  ];

  const current = slidesMeta[step];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-zinc-900 border-2 border-white/75 shadow-[0_0_32px_rgba(255,255,255,0.22)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Barra Stories */}
        <div className="px-4 pt-3 pb-1 flex items-center gap-1">
          {slidesMeta.map((_, idx) => {
            const fillPct = idx < step ? 100 : idx === step ? progress : 0;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => goTo(idx)}
                className="flex-1 h-1.5 rounded-full bg-zinc-700/80 overflow-hidden cursor-pointer"
                aria-label={`${t('tutorial_step')} ${idx + 1}`}
              >
                <div
                  className="h-full bg-[var(--accent)] rounded-full transition-[width] duration-75"
                  style={{ width: `${fillPct}%` }}
                />
              </button>
            );
          })}
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800">
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-white m-0 truncate">
              {t('tutorial_title')}
            </h2>
            <p className="text-[10px] font-bold text-zinc-400 m-0">
              {t('tutorial_step')} {step + 1} {t('tutorial_of')} {TOTAL_SLIDES}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tick');
                elapsedRef.current = 0;
                setProgress(0);
              }}
              className="w-8 h-8 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 flex items-center justify-center cursor-pointer"
              aria-label={t('tutorial_replay')}
              title={t('tutorial_replay')}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tick');
                setIsPaused((p) => !p);
              }}
              className="w-8 h-8 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 flex items-center justify-center cursor-pointer"
              aria-label={isPaused ? t('tutorial_play') : t('tutorial_pause')}
              title={isPaused ? t('tutorial_play') : t('tutorial_pause')}
            >
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 flex items-center justify-center cursor-pointer"
              aria-label={t('tutorial_skip')}
              title={t('tutorial_skip')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Escena animada */}
        <div className="p-4 sm:p-5 space-y-3.5">
          <div
            key={step}
            onMouseDown={() => setIsPaused(true)}
            onMouseUp={() => setIsPaused(false)}
            onMouseLeave={() => setIsPaused(false)}
            className={`min-h-[168px] rounded-2xl bg-gradient-to-br ${current.accent} border border-zinc-800 p-3.5 flex items-center justify-center animate-tab-enter select-none`}
          >
            {renderScene()}
          </div>

          <div key={`text-${step}`} className="text-center space-y-1.5 animate-tab-enter">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[var(--accent)]/15 border border-[var(--accent)]/40 text-[10px] font-black uppercase tracking-wider text-[var(--accent)]">
              {current.badge}
            </span>
            <h3 className="text-sm sm:text-base font-black text-white m-0 leading-snug">
              {current.title}
            </h3>
            <p className="text-xs text-zinc-300 leading-relaxed m-0 min-h-[48px]">
              {current.desc}
            </p>
          </div>

          {/* Controles */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => goTo(step - 1)}
              className="px-3 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{t('tutorial_prev')}</span>
            </button>

            {step < TOTAL_SLIDES - 1 ? (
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
