import React, { useRef, useEffect } from 'react';
import type { DayOption } from '../utils/storage';
import type { WeatherDay } from '../utils/weather';
import { useI18n } from '../contexts/I18nContext';
import { Map, LayoutGrid, Star, Lightbulb } from 'lucide-react';

const DAYS_SCROLL_KEY = 'pachangapp_days_carousel_scroll_v1';

interface ExploreHeaderProps {
  days: DayOption[];
  selectedDate: string;
  onSelectDate: (dateString: string) => void;
  viewMode: 'cards' | 'map';
  onSelectViewMode: (mode: 'cards' | 'map') => void;
  filterFavoritesOnly: boolean;
  onToggleFavoritesOnly: () => void;
  filterLightingOnly?: boolean;
  onToggleLightingOnly?: () => void;
  weatherByDate?: Record<string, WeatherDay>;
}

export const ExploreHeader: React.FC<ExploreHeaderProps> = ({
  days,
  selectedDate,
  onSelectDate,
  viewMode,
  onSelectViewMode,
  filterFavoritesOnly,
  onToggleFavoritesOnly,
  filterLightingOnly = false,
  onToggleLightingOnly,
  weatherByDate = {},
}) => {
  const { t } = useI18n();
  const daysScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = daysScrollRef.current;
    if (!el) return;
    try {
      const saved = localStorage.getItem(DAYS_SCROLL_KEY);
      if (saved) el.scrollLeft = Number(saved) || 0;
    } catch {}
  }, []);

  const handleDaysScroll = () => {
    const el = daysScrollRef.current;
    if (!el) return;
    try {
      localStorage.setItem(DAYS_SCROLL_KEY, String(Math.round(el.scrollLeft)));
    } catch {}
  };

  return (
    <div className="space-y-3">
      {/* 1. Selector de Fecha (Carrusel de 7 Días + Clima de Pamplona) */}
      <div
        ref={daysScrollRef}
        onScroll={handleDaysScroll}
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1"
      >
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
                  ? 'bg-gradient-to-b from-[var(--accent)] to-[var(--accent-dark)] text-black border-[var(--accent)] shadow-lg shadow-[rgba(var(--accent-rgb),0.28)] scale-105 font-black'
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

      {/* 2. Switcher de Vista + Favoritas (encuadre limpio en una sola fila) */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center bg-[#0c0f14] p-1 rounded-2xl border border-zinc-800 shadow-inner shrink-0">
          <button
            type="button"
            onClick={() => onSelectViewMode('cards')}
            className={`py-1.5 px-3 rounded-xl text-xs font-black uppercase flex items-center gap-1.5 transition cursor-pointer ${
              viewMode === 'cards'
                ? 'bg-[var(--accent)] text-black shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{t('explore_list')}</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectViewMode('map')}
            className={`py-1.5 px-3 rounded-xl text-xs font-black uppercase flex items-center gap-1.5 transition cursor-pointer ${
              viewMode === 'map'
                ? 'bg-[var(--accent)] text-black shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Map className="w-3.5 h-3.5" />
            <span>{t('explore_map')}</span>
          </button>
        </div>

        {/* Chips de filtro: Con focos + Solo favoritas (compactos para 360px sin desborde) */}
        <div className="flex items-center gap-1.5 min-w-0">
          {onToggleLightingOnly && (
            <button
              type="button"
              onClick={onToggleLightingOnly}
              className={`px-2.5 py-2 rounded-2xl text-[11px] font-bold transition cursor-pointer flex items-center gap-1 shrink-0 ${
                filterLightingOnly
                  ? 'bg-sky-400/20 text-sky-300 border border-sky-400/45 shadow-sm'
                  : 'bg-[#0f1318] text-zinc-400 border border-zinc-800 hover:text-zinc-200'
              }`}
              title={t('explore_lights_only')}
            >
              <Lightbulb
                className={`w-3.5 h-3.5 shrink-0 ${
                  filterLightingOnly ? 'text-sky-300' : 'text-zinc-400'
                }`}
              />
              <span className="hidden xs:inline sm:inline">{t('explore_lights_only')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleFavoritesOnly}
            className={`px-2.5 py-2 rounded-2xl text-[11px] font-bold transition cursor-pointer flex items-center gap-1 truncate ${
              filterFavoritesOnly
                ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40 shadow-sm'
                : 'bg-[#0f1318] text-zinc-400 border border-zinc-800 hover:text-zinc-200'
            }`}
          >
            <Star
              className={`w-3.5 h-3.5 shrink-0 ${
                filterFavoritesOnly ? 'fill-amber-400 text-amber-400' : 'text-zinc-400'
              }`}
            />
            <span className="truncate">{t('explore_favorites_only')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
