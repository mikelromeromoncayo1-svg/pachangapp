import React, { useRef, useEffect } from 'react';
import type { Court, PlayerRecord, SportType } from '../types';
import { Users, Zap } from 'lucide-react';

const CAROUSEL_SCROLL_KEY = 'pachangapp_court_carousel_scroll_v1';

interface CourtSelectorProps {
  courts: Court[];
  selectedCourtId: string;
  onSelectCourt: (courtId: string) => void;
  players: PlayerRecord[];
  activeSport: SportType | 'all';
}

export const CourtSelector: React.FC<CourtSelectorProps> = ({
  courts,
  selectedCourtId,
  onSelectCourt,
  players,
  activeSport,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    try {
      const saved = localStorage.getItem(CAROUSEL_SCROLL_KEY);
      if (saved) {
        el.scrollLeft = Number(saved) || 0;
      }
    } catch {}
  }, []);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    try {
      localStorage.setItem(CAROUSEL_SCROLL_KEY, String(Math.round(el.scrollLeft)));
    } catch {}
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between px-1">
        <span className="font-display text-[11px] font-bold uppercase tracking-widest text-zinc-400">
          Canchas en Pamplona
        </span>
        <span className="text-[11px] font-extrabold text-[#10b981]">
          {courts.length} disponibles
        </span>
      </div>

      {/* Carrusel horizontal limpio con snap y margen vertical para no recortar el borde/brillo al seleccionar */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex items-stretch gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar py-2 px-1"
      >
        {courts.map((court) => {
          const isSelected = court.id === selectedCourtId;
          const courtPlayers = players.filter((p) => {
            const matchesCourt = p.courtId === court.id;
            const matchesSport = activeSport === 'all' || p.sport === activeSport;
            return matchesCourt && matchesSport;
          });

          const confirmedCount = courtPlayers
            .filter((p) => p.status === 'confirmed')
            .reduce((sum, p) => sum + 1 + (p.extraFriends || 0), 0);
          const totalCount = courtPlayers.reduce(
            (sum, p) => sum + 1 + (p.extraFriends || 0),
            0
          );

          return (
            <button
              key={court.id}
              onClick={() => onSelectCourt(court.id)}
              className={`group snap-start relative flex flex-col min-w-[200px] sm:min-w-[215px] rounded-3xl text-left transition-all cursor-pointer overflow-hidden ${
                isSelected
                  ? 'bg-[#0f1318] ring-2 ring-[#10b981] shadow-xl shadow-[#10b981]/15'
                  : 'bg-[#0c0f14] border border-zinc-800/70 hover:border-zinc-700'
              }`}
            >
              {/* Imagen limpia con gradiente sutil */}
              <div className="court-hero-photo relative h-24 w-full overflow-hidden bg-zinc-900">
                <img
                  src={court.photoUrl}
                  alt={court.name}
                  className={`w-full h-full object-cover transition-transform duration-500 ${
                    isSelected ? 'scale-105 brightness-100' : 'brightness-85 group-hover:scale-105 group-hover:brightness-95'
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />

                {totalCount > 0 && (
                  <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/80 backdrop-blur-md text-[10px] font-black text-[#10b981] flex items-center gap-1 shadow-md">
                    <Users className="w-2.5 h-2.5" />
                    {totalCount}
                  </span>
                )}

                {confirmedCount > 0 && (
                  <span className="absolute bottom-2 left-2.5 text-[9px] text-white font-black uppercase flex items-center gap-1 bg-black/70 backdrop-blur-md px-2 py-0.5 rounded-full">
                    <Zap className="w-2.5 h-2.5 fill-[#f97316] text-[#f97316]" />
                    {confirmedCount} en pista
                  </span>
                )}
              </div>

              <div className="p-3 flex flex-col gap-0.5">
                <span className="font-display text-sm font-extrabold text-white truncate w-full leading-tight">
                  {court.name.replace('Pistas de ', '').replace('Canchas de ', '').replace('Pistas Deportivas ', '')}
                </span>

                <div className="flex items-center justify-between gap-2 mt-0.5">
                  <span className="text-[11px] text-zinc-400 font-medium truncate">
                    {court.neighborhood}
                  </span>
                  {confirmedCount === 0 && (
                    <span className="text-[10px] text-zinc-500 font-semibold shrink-0">
                      {totalCount === 0 ? 'Libre' : `${totalCount} ap.`}
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
