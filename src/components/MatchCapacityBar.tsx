import React from 'react';
import type { SportType } from '../types';
import { useI18n } from '../contexts/I18nContext';

interface MatchCapacityBarProps {
  sportMode: SportType;
  totalSignedUp: number;
  confirmedCount: number;
  compact?: boolean;
}

/**
 * Indicador visual de aforo con siluetas de cabezas 3D (Nano Banana):
 * - Fútbol Sala: 10 plazas (5v5)
 * - Street Basket: 6 plazas (3x3)
 * Muestra primero las cabezas confirmadas con GPS (con visto metálico currado),
 * luego las apuntadas y finalmente las vacías.
 */
export const MatchCapacityBar: React.FC<MatchCapacityBarProps> = ({
  sportMode,
  totalSignedUp,
  confirmedCount,
  compact = false,
}) => {
  const { lang } = useI18n();
  const target = sportMode === 'basket' ? 6 : 10;
  const clampedConfirmed = Math.min(target, Math.max(0, confirmedCount));
  const clampedJoined = Math.min(target - clampedConfirmed, Math.max(0, totalSignedUp - confirmedCount));
  const extraOverflow = Math.max(0, totalSignedUp - target);
  const missing = Math.max(0, target - totalSignedUp);

  const base = import.meta.env.BASE_URL || './';
  const emptySrc = `${base}heads/head_empty.png`;
  const joinedSrc = `${base}heads/head_joined.png`;
  const confirmedSrc = `${base}heads/head_confirmed.png`;

  const slots: Array<'confirmed' | 'joined' | 'empty'> = Array.from({ length: target }, (_, i) => {
    if (i < clampedConfirmed) return 'confirmed';
    if (i < clampedConfirmed + clampedJoined) return 'joined';
    return 'empty';
  });

  const statusLabel =
    missing === 0
      ? lang === 'en'
        ? 'Full match!'
        : '¡Partido completo!'
      : lang === 'en'
      ? `${missing} ${missing === 1 ? 'spot' : 'spots'} left`
      : missing === 1
      ? 'Falta 1 para llenar'
      : `Faltan ${missing} para llenar`;

  return (
    <div
      className={`rounded-2xl bg-zinc-950/75 border border-zinc-800/90 ${
        compact ? 'px-2.5 py-2 space-y-1.5' : 'px-3 py-2.5 space-y-2'
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-[10px]">
        <span className="font-black uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
          <span>
            {totalSignedUp}/{target}
          </span>
          <span className="text-zinc-500">·</span>
          <span className={missing === 0 ? 'text-[var(--accent)]' : 'text-zinc-400'}>
            {statusLabel}
          </span>
        </span>
        {confirmedCount > 0 && (
          <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-black text-[9px] uppercase tracking-wider shrink-0">
            ✓ {confirmedCount} GPS
          </span>
        )}
      </div>

      {/* Fila de cabezas 3D (sin desborde lateral en 360px) */}
      <div className="flex items-center justify-between gap-0.5">
        <div className="flex items-center gap-0.5 sm:gap-1 flex-wrap">
          {slots.map((state, idx) => {
            const src =
              state === 'confirmed'
                ? confirmedSrc
                : state === 'joined'
                ? joinedSrc
                : emptySrc;

            return (
              <img
                key={idx}
                src={src}
                alt={state}
                loading="lazy"
                decoding="async"
                className={`${
                  compact ? 'w-6 h-6' : 'w-7 h-7 sm:w-8 sm:h-8'
                } object-contain select-none transition-transform duration-300 ${
                  state === 'empty'
                    ? 'opacity-45'
                    : state === 'confirmed'
                    ? 'scale-105 drop-shadow-[0_0_6px_rgba(16,185,129,0.55)]'
                    : 'drop-shadow-[0_0_4px_rgba(255,255,255,0.25)]'
                }`}
              />
            );
          })}
        </div>

        {extraOverflow > 0 && (
          <span className="px-1.5 py-0.5 rounded-lg bg-[var(--accent)]/20 border border-[var(--accent)]/40 text-[var(--accent)] font-black text-[10px] shrink-0">
            +{extraOverflow}
          </span>
        )}
      </div>
    </div>
  );
};
