import React from 'react';
import { Compass, CalendarCheck, User } from 'lucide-react';

export type ActiveTab = 'explore' | 'commitments' | 'profile';

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  hasActiveCommitment: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  hasActiveCommitment,
}) => {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-[#090b0e]/95 backdrop-blur-xl border-t border-zinc-800/80 pb-[env(safe-area-inset-bottom)]">
      <div className="max-w-xl mx-auto grid grid-cols-3 py-1.5 px-2 sm:px-4">
        <button
          type="button"
          onClick={() => onSelectTab('explore')}
          className={`flex flex-col items-center justify-center py-1.5 px-5 rounded-2xl cursor-pointer ${
            activeTab === 'explore'
              ? 'text-[var(--accent)]'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Compass className={`w-5 h-5 ${activeTab === 'explore' ? 'stroke-[2.6]' : 'stroke-[2]'}`} />
          <span className="text-[10px] font-bold uppercase tracking-wider mt-0.5">
            Explorar
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('commitments')}
          className={`relative flex flex-col items-center justify-center py-1.5 px-5 rounded-2xl cursor-pointer ${
            activeTab === 'commitments'
              ? 'text-[var(--accent)]'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          {hasActiveCommitment && (
            <span className="absolute top-1.5 right-4 w-2 h-2 rounded-full bg-[var(--accent)] animate-ping" />
          )}
          <CalendarCheck className={`w-5 h-5 ${activeTab === 'commitments' ? 'stroke-[2.6]' : 'stroke-[2]'}`} />
          <span className="text-[10px] font-bold uppercase tracking-wider mt-0.5">
            Mis Citas
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('profile')}
          className={`flex flex-col items-center justify-center py-1.5 px-5 rounded-2xl cursor-pointer ${
            activeTab === 'profile'
              ? 'text-[var(--accent)]'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <User className={`w-5 h-5 ${activeTab === 'profile' ? 'stroke-[2.6]' : 'stroke-[2]'}`} />
          <span className="text-[10px] font-bold uppercase tracking-wider mt-0.5">
            Perfil
          </span>
        </button>
      </div>
    </nav>
  );
};
