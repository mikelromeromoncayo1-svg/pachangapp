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
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-[#090b0e]/95 backdrop-blur-lg border-t border-zinc-800 shadow-2xl">
      <div className="max-w-xl mx-auto flex items-center justify-around py-2 px-3">
        {/* Tab 1: Explorar */}
        <button
          type="button"
          onClick={() => onSelectTab('explore')}
          className={`flex flex-col items-center justify-center py-1.5 px-4 rounded-2xl transition cursor-pointer ${
            activeTab === 'explore'
              ? 'text-[#10b981] scale-105'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Compass className="w-5 h-5 stroke-[2.5]" />
          <span className="text-[10px] font-black uppercase tracking-wider mt-1">
            Explorar
          </span>
        </button>

        {/* Tab 2: Mis Citas & Chat */}
        <button
          type="button"
          onClick={() => onSelectTab('commitments')}
          className={`relative flex flex-col items-center justify-center py-1.5 px-4 rounded-2xl transition cursor-pointer ${
            activeTab === 'commitments'
              ? 'text-[#10b981] scale-105'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          {hasActiveCommitment && (
            <span className="absolute top-1 right-3 w-2.5 h-2.5 rounded-full bg-[#10b981] animate-ping" />
          )}
          <CalendarCheck className="w-5 h-5 stroke-[2.5]" />
          <span className="text-[10px] font-black uppercase tracking-wider mt-1">
            Mis Citas
          </span>
        </button>

        {/* Tab 3: Perfil */}
        <button
          type="button"
          onClick={() => onSelectTab('profile')}
          className={`flex flex-col items-center justify-center py-1.5 px-4 rounded-2xl transition cursor-pointer ${
            activeTab === 'profile'
              ? 'text-[#10b981] scale-105'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <User className="w-5 h-5 stroke-[2.5]" />
          <span className="text-[10px] font-black uppercase tracking-wider mt-1">
            Perfil
          </span>
        </button>
      </div>
    </nav>
  );
};
