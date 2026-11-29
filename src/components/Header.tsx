import React from 'react';
import type { UserProfile } from '../types';
import { Info, Flame } from 'lucide-react';

interface HeaderProps {
  user: UserProfile;
  onOpenInfo: () => void;
  onOpenProfile: () => void;
}

export const Header: React.FC<HeaderProps> = ({ user, onOpenInfo, onOpenProfile }) => {
  return (
    <header className="sticky top-0 z-30 bg-[#090b0e]/95 backdrop-blur-md border-b border-zinc-800/80 px-4 py-2.5 shadow-xl">
      <div className="max-w-xl mx-auto flex items-center justify-between">
        {/* Brand: PachangAPP */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#10b981] to-emerald-700 text-black flex items-center justify-center font-black text-xl tracking-tighter shadow-md shadow-[#10b981]/20">
            ⚡
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-lg font-black tracking-tighter text-white m-0 uppercase leading-none">
                Pachang<span className="text-[#10b981]">APP</span>
              </h1>
              <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-[#064e3b] text-emerald-300 uppercase tracking-wider border border-emerald-700/50">
                PAMPLONA
              </span>
            </div>
            <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider m-0 mt-0.5">
              Street Fútbol & Basket
            </p>
          </div>
        </div>

        {/* User & Info Quick Bar */}
        <div className="flex items-center gap-2">
          {/* Rules / Info (ⓘ) */}
          <button
            onClick={onOpenInfo}
            className="w-9 h-9 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white transition border border-zinc-800 flex items-center justify-center cursor-pointer active:scale-95"
            title="Normas de juego y puntos de fiabilidad"
          >
            <Info className="w-4 h-4 text-[#10b981]" />
          </button>

          {/* User Profile Pill */}
          <button
            onClick={onOpenProfile}
            className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 transition cursor-pointer active:scale-95"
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
              <div className="text-xs font-black uppercase text-zinc-200 leading-tight max-w-[80px] truncate">
                {user.nick}
              </div>
              <div className="flex items-center gap-1 text-[10px] font-black text-[#10b981]">
                <Flame className="w-2.5 h-2.5 fill-[#10b981]" />
                <span>{user.reliabilityScore} PTS</span>
              </div>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
};
