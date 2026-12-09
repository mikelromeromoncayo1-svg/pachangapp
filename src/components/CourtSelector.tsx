import React, { useRef, useState } from 'react';
import type { Court, PlayerRecord, SportType } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { Users, Zap, ChevronLeft, ChevronRight } from 'lucide-react';

interface CourtSelectorProps {
  courts: Court[];
  selectedCourtId: string;
  onSelectCourt: (courtId: string) => void;
  players: PlayerRecord[];
  sportMode: SportType;
  onResetFavorites?: () => void;
}

const SWIPE_THRESHOLD_PX = 55;

export const CourtSelector: React.FC<CourtSelectorProps> = ({
  courts,
  selectedCourtId,
  onSelectCourt,
  players,
  sportMode,
  onResetFavorites,
}) => {
  const [slideDir, setSlideDir] = useState<'left' | 'right' | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  if (courts.length === 0) {
    return (
      <div className="p-5 rounded-3xl bg-[#0c0f14] border border-zinc-800 text-center space-y-2.5">
        <p className="text-xs text-zinc-400 font-semibold m-0">
          No tienes canchas favoritas activas en este modo.
        </p>
        {onResetFavorites && (
          <button
            type="button"
            onClick={onResetFavorites}
            className="px-4 py-2 rounded-xl bg-[var(--accent)] text-black text-[11px] font-black uppercase tracking-wider cursor-pointer active:scale-95"
          >
            Mostrar todas las canchas
          </button>
        )}
      </div>
    );
  }

  const rawIndex = courts.findIndex((c) => c.id === selectedCourtId);
  const selectedIndex = rawIndex >= 0 ? rawIndex : 0;
  const total = courts.length;

  const prevIndex = (selectedIndex - 1 + total) % total;
  const nextIndex = (selectedIndex + 1) % total;

  const selectedCourt = courts[selectedIndex];
  const showLeftPeek = total >= 3 || (total === 2 && selectedIndex === 1);
  const showRightPeek = total >= 3 || (total === 2 && selectedIndex === 0);
  const prevCourt = showLeftPeek ? courts[prevIndex] : null;
  const nextCourt = showRightPeek ? courts[nextIndex] : null;

  const goPrev = () => {
    if (total <= 1) return;
    triggerHaptic('tick');
    setSlideDir('left');
    onSelectCourt(courts[prevIndex].id);
  };

  const goNext = () => {
    if (total <= 1) return;
    triggerHaptic('tick');
    setSlideDir('right');
    onSelectCourt(courts[nextIndex].id);
  };

  const handleSelectDirect = (idx: number) => {
    if (idx === selectedIndex) return;
    triggerHaptic('tick');
    setSlideDir(idx > selectedIndex ? 'right' : 'left');
    onSelectCourt(courts[idx].id);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || total <= 1) return;
    const touch = e.changedTouches[0];
    if (!touch) return;

    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    // Requiere deslizamiento horizontal firme (no demasiado sensible) para no chocar con el scroll vertical
    if (Math.abs(dx) >= SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx < 0) {
        goNext();
      } else {
        goPrev();
      }
    }
  };

  const getCourtCounts = (courtId: string) => {
    const courtPlayers = players.filter(
      (p) => p.courtId === courtId && p.sport === sportMode
    );
    const confirmedCount = courtPlayers
      .filter((p) => p.status === 'confirmed')
      .reduce((sum, p) => sum + 1 + (p.extraFriends || 0), 0);
    const totalCount = courtPlayers.reduce(
      (sum, p) => sum + 1 + (p.extraFriends || 0),
      0
    );
    return { confirmedCount, totalCount };
  };

  const formatShortName = (name: string) =>
    name
      .replace('Pistas de ', '')
      .replace('Canchas de ', '')
      .replace('Pistas Deportivas ', '');

  const centerCounts = getCourtCounts(selectedCourt.id);

  return (
    <div className="space-y-2">
      {/* Cabecera del selector */}
      <div className="flex items-center justify-between px-1">
        <span className="font-display text-[11px] font-bold uppercase tracking-widest text-zinc-400">
          {sportMode === 'basket'
            ? '🏀 Canchas de Basket · Pamplona'
            : '⚽ Canchas de Fútbol · Pamplona'}
        </span>
        <span className="text-[11px] font-extrabold text-[var(--accent)]">
          {selectedIndex + 1} / {total}
        </span>
      </div>

      {/* Carrusel horizontal con encaje central, laterales de refilón y flechas */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative overflow-hidden py-3 select-none"
      >
        {/* Indicadores sutiles de encaje central (arriba y abajo) */}
        <div className="pointer-events-none absolute top-0.5 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-[var(--accent)]/85 shadow-[0_0_8px_rgba(var(--accent-rgb),0.7)] z-30" />
        <div className="pointer-events-none absolute bottom-0.5 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-[var(--accent)]/85 shadow-[0_0_8px_rgba(var(--accent-rgb),0.7)] z-30" />

        <div className="relative flex items-center justify-center min-h-[156px]">
          {/* Tarjeta lateral IZQUIERDA (de refilón) */}
          {prevCourt && (
            <button
              type="button"
              onClick={goPrev}
              aria-label={`Ver ${prevCourt.name}`}
              className="absolute -left-10 sm:-left-6 z-10 w-[52%] sm:w-[46%] rounded-3xl bg-[#0c0f14] border border-zinc-800/80 overflow-hidden text-left opacity-40 hover:opacity-65 scale-[0.82] transition-all duration-300 cursor-pointer"
              style={{ transform: 'scale(0.82) perspective(700px) rotateY(14deg)' }}
            >
              <div className="court-hero-photo relative h-20 w-full overflow-hidden bg-zinc-900">
                <img
                  src={prevCourt.photoUrl}
                  alt={prevCourt.name}
                  className="w-full h-full object-cover brightness-75"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              </div>
              <div className="p-2.5">
                <span className="font-display text-xs font-extrabold text-zinc-200 truncate block">
                  {formatShortName(prevCourt.name)}
                </span>
                <span className="text-[10px] text-zinc-500 truncate block">
                  {prevCourt.neighborhood}
                </span>
              </div>
            </button>
          )}

          {/* Tarjeta lateral DERECHA (de refilón) */}
          {nextCourt && (
            <button
              type="button"
              onClick={goNext}
              aria-label={`Ver ${nextCourt.name}`}
              className="absolute -right-10 sm:-right-6 z-10 w-[52%] sm:w-[46%] rounded-3xl bg-[#0c0f14] border border-zinc-800/80 overflow-hidden text-left opacity-40 hover:opacity-65 scale-[0.82] transition-all duration-300 cursor-pointer"
              style={{ transform: 'scale(0.82) perspective(700px) rotateY(-14deg)' }}
            >
              <div className="court-hero-photo relative h-20 w-full overflow-hidden bg-zinc-900">
                <img
                  src={nextCourt.photoUrl}
                  alt={nextCourt.name}
                  className="w-full h-full object-cover brightness-75"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              </div>
              <div className="p-2.5">
                <span className="font-display text-xs font-extrabold text-zinc-200 truncate block">
                  {formatShortName(nextCourt.name)}
                </span>
                <span className="text-[10px] text-zinc-500 truncate block">
                  {nextCourt.neighborhood}
                </span>
              </div>
            </button>
          )}

          {/* Tarjeta CENTRAL SELECCIONADA (con efecto de encaje + destello foil al cambiar) */}
          <div
            key={`${sportMode}-${selectedCourt.id}`}
            className={`relative z-20 w-[68%] sm:w-[60%] rounded-3xl bg-[#0f1318] ring-2 ring-[var(--accent)] shadow-2xl shadow-[rgba(var(--accent-rgb),0.22)] overflow-hidden text-left ${
              slideDir === 'right'
                ? 'animate-reel-right'
                : slideDir === 'left'
                ? 'animate-reel-left'
                : ''
            }`}
          >
            <div className="foil-sheen-layer z-30" />
            <div className="court-hero-photo relative h-24 w-full overflow-hidden bg-zinc-900">
              <img
                src={selectedCourt.photoUrl}
                alt={selectedCourt.name}
                className="w-full h-full object-cover scale-105 brightness-100"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />

              {centerCounts.totalCount > 0 && (
                <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/80 backdrop-blur-md text-[10px] font-black text-[var(--accent)] flex items-center gap-1 shadow-md">
                  <Users className="w-2.5 h-2.5" />
                  {centerCounts.totalCount}
                </span>
              )}

              {centerCounts.confirmedCount > 0 && (
                <span className="absolute bottom-2 left-2.5 text-[9px] text-white font-black uppercase flex items-center gap-1 bg-black/70 backdrop-blur-md px-2 py-0.5 rounded-full">
                  <Zap className="w-2.5 h-2.5 fill-[var(--accent)] text-[var(--accent)]" />
                  {centerCounts.confirmedCount} en pista
                </span>
              )}
            </div>

            <div className="p-3 flex flex-col gap-0.5">
              <span className="font-display text-sm font-extrabold text-white truncate w-full leading-tight">
                {formatShortName(selectedCourt.name)}
              </span>

              <div className="flex items-center justify-between gap-2 mt-0.5">
                <span className="text-[11px] text-zinc-400 font-medium truncate">
                  {selectedCourt.neighborhood}
                </span>
                {centerCounts.confirmedCount === 0 && (
                  <span className="text-[10px] text-[var(--accent)] font-bold shrink-0">
                    {centerCounts.totalCount === 0
                      ? 'Libre'
                      : `${centerCounts.totalCount} ap.`}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Botones de flecha izquierda / derecha */}
          {total > 1 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Cancha anterior"
                className="absolute left-1 sm:left-2 z-30 w-9 h-9 rounded-full bg-zinc-950/90 hover:bg-zinc-900 border border-zinc-700/80 hover:border-[var(--accent)] text-white hover:text-[var(--accent)] flex items-center justify-center shadow-xl backdrop-blur-md cursor-pointer active:scale-90"
              >
                <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
              </button>

              <button
                type="button"
                onClick={goNext}
                aria-label="Siguiente cancha"
                className="absolute right-1 sm:right-2 z-30 w-9 h-9 rounded-full bg-zinc-950/90 hover:bg-zinc-900 border border-zinc-700/80 hover:border-[var(--accent)] text-white hover:text-[var(--accent)] flex items-center justify-center shadow-xl backdrop-blur-md cursor-pointer active:scale-90"
              >
                <ChevronRight className="w-5 h-5 stroke-[2.5]" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Puntos indicadores de cancha */}
      {total > 1 && (
        <div className="flex items-center justify-center gap-1.5">
          {courts.map((c, idx) => {
            const isActive = idx === selectedIndex;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelectDirect(idx)}
                aria-label={`Seleccionar ${c.name}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  isActive
                    ? 'w-6 bg-[var(--accent)] shadow-[0_0_8px_rgba(var(--accent-rgb),0.6)]'
                    : 'w-1.5 bg-zinc-700 hover:bg-zinc-500'
                }`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};
