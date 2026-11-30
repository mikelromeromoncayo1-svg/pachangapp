import React from 'react';
import type { Court, PlayerRecord, SportType } from '../types';
import { Users, Zap } from 'lucide-react';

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
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-black uppercase tracking-widest text-zinc-400">
          SELECCIONAR CANCHA
        </span>
        <span className="text-[11px] font-black text-[#10b981]">
          {courts.length} CANCHAS
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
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
              className={`group relative flex flex-col p-2.5 rounded-2xl border text-left transition-all cursor-pointer overflow-hidden ${
                isSelected
                  ? 'bg-[#0f1318] border-[#10b981] shadow-xl shadow-[#10b981]/15 ring-2 ring-[#10b981]/30'
                  : 'bg-[#0c0f14] border-zinc-800 hover:border-zinc-700 hover:bg-[#12161e]'
              }`}
            >
              {/* Thumbnail preview con la foto real */}
              <div className="relative h-16 w-full rounded-xl overflow-hidden mb-2 bg-zinc-800 border border-zinc-700/60">
                <img
                  src={court.photoUrl}
                  alt={court.name}
                  className={`w-full h-full object-cover transition-transform duration-500 ${
                    isSelected ? 'scale-110 brightness-100' : 'brightness-75 group-hover:brightness-95'
                  }`}
                />
                {totalCount > 0 && (
                  <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-md bg-black/85 backdrop-blur-md text-[10px] font-black text-[#10b981] border border-[#10b981]/40 flex items-center gap-0.5 shadow-md">
                    <Users className="w-2.5 h-2.5" />
                    {totalCount}
                  </span>
                )}
              </div>

              <span className="text-xs font-black uppercase tracking-tight text-white truncate w-full">
                {court.name.replace('Pistas de ', '').replace('Canchas de ', '').replace('Pistas Deportivas ', '')}
              </span>

              <span className="text-[10px] text-zinc-400 font-medium truncate w-full mt-0.5">
                {court.neighborhood}
              </span>

              {confirmedCount > 0 ? (
                <span className="text-[9px] text-[#10b981] font-black uppercase mt-1.5 flex items-center gap-1">
                  <Zap className="w-2.5 h-2.5 fill-[#f97316] text-[#f97316]" />
                  {confirmedCount} en pista
                </span>
              ) : (
                <span className="text-[9px] text-zinc-500 font-medium mt-1.5">
                  {totalCount === 0 ? 'Sin gente aún' : `${totalCount} apuntados`}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
