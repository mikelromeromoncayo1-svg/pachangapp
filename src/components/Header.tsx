import React from 'react';
import type { SportType, UserProfile } from '../types';
import { PachangLogo } from './PachangLogo';
import { Info, Flame, Sun, Moon } from 'lucide-react';

interface HeaderProps {
  user: UserProfile;
  theme: 'dark' | 'light';
  sportMode: SportType;
  onToggleTheme: () => void;
  onOpenInfo: () => void;
  onOpenProfile: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  theme,
  sportMode,
  onToggleTheme,
  onOpenInfo,
  onOpenProfile,
}) => {
  const isBasket = sportMode === 'basket';

  return (
    <header className="sticky top-0 z-30 bg-[#090b0e]/95 backdrop-blur-xl border-b border-zinc-800/80 px-3 sm:px-4 py-2.5 shadow-sm">
      <div className="max-w-xl mx-auto flex items-center justify-between gap-2 min-w-0">
        {/* Brand: PachangAPP */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-10 h-10 shrink-0 rounded-xl bg-[#090b0e] flex items-center justify-center border border-white/70 shadow-[0_0_12px_rgba(255,255,255,0.28)] relative overflow-hidden">
            <PachangLogo className="w-8 h-8" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="font-display text-base sm:text-lg font-extrabold tracking-tight text-white m-0 uppercase leading-none truncate">
                Pachang<span className="text-[var(--accent)]">APP</span>
              </h1>
              <span
                className={`hidden sm:inline-block text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider border keep-white ${
                  isBasket
                    ? 'bg-orange-950 text-orange-300 border-orange-700/50'
                    : 'bg-[#064e3b] text-emerald-300 border-emerald-700/40'
                }`}
              >
                PAMPLONA
              </span>
            </div>
            <p className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider m-0 mt-0.5 truncate">
              {isBasket ? 'Street Basket · 3x3' : 'Street Fútbol · Sala'}
            </p>
          </div>
        </div>

        {/* Theme + Info + User Quick Bar */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Modo Día / Noche: Sol amarillo, Luna morada */}
          <button
            type="button"
            onClick={onToggleTheme}
            className="w-9 h-9 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 flex items-center justify-center cursor-pointer"
            title={theme === 'dark' ? 'Cambiar a Modo Día' : 'Cambiar a Modo Noche'}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#facc15]" />
            ) : (
              <Moon className="w-4 h-4 text-[#a855f7]" />
            )}
          </button>

          {/* Rules / Info (ⓘ) */}
          <button
            type="button"
            onClick={onOpenInfo}
            className="w-9 h-9 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 flex items-center justify-center cursor-pointer"
            title="Normas de juego y puntos de fiabilidad"
          >
            <Info className="w-4 h-4 text-[var(--accent)]" />
          </button>

          {/* User Profile Pill */}
          <button
            type="button"
            onClick={onOpenProfile}
            className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 cursor-pointer"
          >
            {user.avatarUrl.length > 4 ? (
              <img
                src={user.avatarUrl}
                alt={user.nick}
                className="w-6 h-6 rounded-full object-cover border border-[var(--accent)]"
              />
            ) : (
              <span className="text-base leading-none">{user.avatarUrl || '⚡'}</span>
            )}
            <div className="text-left">
              <div className="text-xs font-extrabold text-zinc-200 leading-tight max-w-[60px] sm:max-w-[88px] truncate">
                {user.nick}
              </div>
              <div className="flex items-center gap-0.5 text-[10px] font-black text-[#e879f9]">
                <Flame className="w-2.5 h-2.5 fill-[#d946ef] text-[#e879f9]" />
                <span>{user.reliabilityScore} PTS</span>
              </div>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
};
