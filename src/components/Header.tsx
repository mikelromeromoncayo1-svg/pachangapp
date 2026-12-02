import React from 'react';
import type { UserProfile } from '../types';
import { Info, Flame, Sun, Moon } from 'lucide-react';

interface HeaderProps {
  user: UserProfile;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenInfo: () => void;
  onOpenProfile: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  theme,
  onToggleTheme,
  onOpenInfo,
  onOpenProfile,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#090b0e]/95 backdrop-blur-xl border-b border-zinc-800/80 px-3 sm:px-4 py-2.5 shadow-sm">
      <div className="max-w-xl mx-auto flex items-center justify-between gap-2 min-w-0">
        {/* Brand: PachangAPP */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-9 h-9 shrink-0 rounded-xl bg-gradient-to-br from-[#10b981] via-emerald-500 to-[#064e3b] text-black flex items-center justify-center shadow-lg shadow-[#10b981]/25 border border-emerald-400/40 relative overflow-hidden">
            <svg viewBox="0 0 36 36" className="w-6 h-6" fill="none" xmlns="http://www.w3.org/2000/svg">
              {/* P deportiva con corte de rayo naranja eléctrico */}
              <path
                d="M10 29L13.5 7H22.5C27.2 7 29.8 9.8 29.1 14.3C28.4 18.8 25.2 21.5 20.3 21.5H15.8L14.6 29H10Z"
                fill="#090b0e"
              />
              <path
                d="M16.5 16.8H20.2C22.4 16.8 23.8 15.8 24.1 14C24.4 12.2 23.3 11.4 21.1 11.4H17.4L16.5 16.8Z"
                fill="#10b981"
              />
              {/* Destello naranja eléctrico */}
              <path
                d="M14.5 5L8.5 16.5H13.5L10.5 27L19 14.5H14L17 5H14.5Z"
                fill="#f97316"
                stroke="#090b0e"
                strokeWidth="0.7"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="font-display text-base sm:text-lg font-extrabold tracking-tight text-white m-0 uppercase leading-none truncate">
                Pachang<span className="text-[#10b981]">APP</span>
              </h1>
              <span className="hidden sm:inline-block text-[9px] font-black px-1.5 py-0.5 rounded-md bg-[#064e3b] text-emerald-300 uppercase tracking-wider border border-emerald-700/40 keep-white">
                PAMPLONA
              </span>
            </div>
            <p className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider m-0 mt-0.5 truncate">
              Street Fútbol & Basket
            </p>
          </div>
        </div>

        {/* Theme + Info + User Quick Bar */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Modo Día / Noche */}
          <button
            type="button"
            onClick={onToggleTheme}
            className="w-9 h-9 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 flex items-center justify-center cursor-pointer"
            title={theme === 'dark' ? 'Cambiar a Modo Día' : 'Cambiar a Modo Noche'}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#f97316]" />
            ) : (
              <Moon className="w-4 h-4 text-[#059669]" />
            )}
          </button>

          {/* Rules / Info (ⓘ) */}
          <button
            type="button"
            onClick={onOpenInfo}
            className="w-9 h-9 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 flex items-center justify-center cursor-pointer"
            title="Normas de juego y puntos de fiabilidad"
          >
            <Info className="w-4 h-4 text-[#10b981]" />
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
                className="w-6 h-6 rounded-full object-cover border border-[#10b981]"
              />
            ) : (
              <span className="text-base leading-none">{user.avatarUrl || '⚡'}</span>
            )}
            <div className="text-left">
              <div className="text-xs font-extrabold uppercase text-zinc-200 leading-tight max-w-[60px] sm:max-w-[88px] truncate">
                {user.nick}
              </div>
              <div className="flex items-center gap-0.5 text-[10px] font-black text-[#10b981]">
                <Flame className="w-2.5 h-2.5 fill-[#f97316] text-[#f97316]" />
                <span>{user.reliabilityScore} PTS</span>
              </div>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
};
