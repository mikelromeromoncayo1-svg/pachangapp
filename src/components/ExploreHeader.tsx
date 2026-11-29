import React from 'react';
import type { SportType } from '../types';
import type { DayOption } from '../utils/storage';
import type { WeatherDay } from '../utils/weather';
import { Map, LayoutGrid, Star } from 'lucide-react';

interface ExploreHeaderProps {
  days: DayOption[];
  selectedDate: string;
  onSelectDate: (dateString: string) => void;
  activeSport: SportType | 'all';
  onSelectSport: (sport: SportType | 'all') => void;
  viewMode: 'cards' | 'map';
  onSelectViewMode: (mode: 'cards' | 'map') => void;
  filterFavoritesOnly: boolean;
  onToggleFavoritesOnly: () => void;
  weatherByDate?: Record<string, WeatherDay>;
}

export const ExploreHeader: React.FC<ExploreHeaderProps> = ({
  days,
  selectedDate,
  onSelectDate,
  activeSport,
  onSelectSport,
  viewMode,
  onSelectViewMode,
  filterFavoritesOnly,
  onToggleFavoritesOnly,
  weatherByDate = {},
}) => {
  return (
    <div className="space-y-3">
      {/* 1. Selector de Fecha (Carrusel de 7 Días + Clima de Pamplona) */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
        {days.map((day) => {
          const isSelected = day.dateString === selectedDate;
          const weather = weatherByDate[day.dateString];
          return (
            <button
              key={day.dateString}
              type="button"
              onClick={() => onSelectDate(day.dateString)}
              className={`flex flex-col items-center justify-center min-w-[60px] py-2 px-2 rounded-2xl border transition-all cursor-pointer shrink-0 ${
                isSelected
                  ? 'bg-gradient-to-b from-[#10b981] to-emerald-600 text-black border-[#10b981] shadow-lg shadow-[#10b981]/25 scale-105 font-black'
                  : 'bg-[#0f1318] text-zinc-400 border-zinc-800/80 hover:border-zinc-700 hover:text-white'
              }`}
            >
              <span
                className={`text-[9px] font-black uppercase tracking-wider ${
                  isSelected ? 'text-black/80' : 'text-zinc-500'
                }`}
              >
                {day.dayName}
              </span>
              <span className="text-sm font-black mt-0.5 leading-none">
                {day.dayNumber}
              </span>
              {weather ? (
                <div className="flex items-center gap-0.5 mt-1 text-[9px] font-bold leading-none">
                  <span>{weather.icon}</span>
                  <span>{weather.tempMax}°</span>
                  {weather.rainProb >= 30 && (
                    <span className={isSelected ? 'text-black/80' : 'text-sky-400'}>
                      💧{weather.rainProb}%
                    </span>
                  )}
                </div>
              ) : (
                <span
                  className={`text-[8px] font-bold uppercase mt-1 ${
                    isSelected ? 'text-black/70' : 'text-zinc-500'
                  }`}
                >
                  {day.monthName}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 2. Switcher de Vista (Segmented Control súper claro Lista vs Mapa) */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center bg-[#0c0f14] p-1 rounded-2xl border border-zinc-800 shadow-inner">
          <button
            type="button"
            onClick={() => onSelectViewMode('cards')}
            className={`py-1.5 px-3 rounded-xl text-xs font-black uppercase flex items-center gap-1.5 transition cursor-pointer ${
              viewMode === 'cards'
                ? 'bg-[#10b981] text-black shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Lista</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectViewMode('map')}
            className={`py-1.5 px-3 rounded-xl text-xs font-black uppercase flex items-center gap-1.5 transition cursor-pointer ${
              viewMode === 'map'
                ? 'bg-[#10b981] text-black shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Map className="w-3.5 h-3.5" />
            <span>Mapa</span>
          </button>
        </div>

        {/* Filtro de Deporte */}
        <div className="flex items-center gap-1 bg-[#0c0f14] p-1 rounded-2xl border border-zinc-800">
          <button
            type="button"
            onClick={() => onSelectSport('all')}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black uppercase transition cursor-pointer ${
              activeSport === 'all'
                ? 'bg-zinc-800 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Todos
          </button>
          <button
            type="button"
            onClick={() => onSelectSport('futbol')}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black uppercase transition cursor-pointer flex items-center gap-1 ${
              activeSport === 'futbol'
                ? 'bg-[#10b981] text-black'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <span>⚽</span> Fútbol
          </button>
          <button
            type="button"
            onClick={() => onSelectSport('basket')}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black uppercase transition cursor-pointer flex items-center gap-1 ${
              activeSport === 'basket'
                ? 'bg-[#10b981] text-black'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <span>🏀</span> Basket
          </button>
        </div>
      </div>

      {/* 3. Chip de filtro: Solo Favoritas */}
      <div className="flex items-center justify-between px-1">
        <button
          type="button"
          onClick={onToggleFavoritesOnly}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
            filterFavoritesOnly
              ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40 shadow-sm'
              : 'bg-[#0f1318] text-zinc-400 border border-zinc-800 hover:text-zinc-200'
          }`}
        >
          <Star
            className={`w-3.5 h-3.5 ${
              filterFavoritesOnly ? 'fill-amber-400 text-amber-400' : 'text-zinc-400'
            }`}
          />
          <span>Solo mis canchas favoritas</span>
        </button>

        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
          Pamplona
        </span>
      </div>
    </div>
  );
};
