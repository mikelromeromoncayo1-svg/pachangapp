import React from 'react';
import type { SportType, UserProfile } from '../types';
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
          <div className="w-9 h-9 shrink-0 rounded-xl bg-[#0b0e13] flex items-center justify-center shadow-lg border border-[var(--accent)]/60 relative overflow-hidden">
            <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="boltGradHeader" x1="16" y1="5" x2="13" y2="29" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#fef08a" />
                  <stop offset="45%" stopColor="#fb923c" />
                  <stop offset="100%" stopColor="#ea580c" />
                </linearGradient>
              </defs>
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M9 28L13.2 8H22.8C26.9 8 29.2 10.3 28.5 14.3C27.8 18.3 24.8 20.6 20.5 20.6H15.8L14.5 28H9ZM16.6 16.4H20.3C22.2 16.4 23.3 15.6 23.6 14.1C23.9 12.6 22.9 12.0 21.0 12.0H17.4L16.6 16.4Z"
                fill={isBasket ? '#f97316' : '#10b981'}
              />
              <path
                d="M17.2 5.2L9.8 17.3H14.5L11.2 29.6L21.1 14.9H16.1L19.4 5.2H17.2Z"
                fill="url(#boltGradHeader)"
                stroke="#0b0e13"
                strokeWidth="0.9"
                strokeLinejoin="round"
                style={{ filter: 'drop-shadow(0 0 2.5px rgba(249,115,22,0.85))' }}
              />
              {/* Destello brillante */}
              <path d="M17.6 7.2L12.8 15.8H15.2L17.6 7.2Z" fill="#fffbeb" opacity="0.85" />
              <path d="M18.6 3.5L19.1 5.1L20.7 5.6L19.1 6.1L18.6 7.7L18.1 6.1L16.5 5.6L18.1 5.1Z" fill="#ffffff" />
            </svg>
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
              <div className="flex items-center gap-0.5 text-[10px] font-black text-[var(--accent)]">
                <Flame className="w-2.5 h-2.5 fill-[#ef4444] text-[#ef4444]" />
                <span>{user.reliabilityScore} PTS</span>
              </div>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
};
