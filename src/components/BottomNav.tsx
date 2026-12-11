import React from 'react';
import { Compass, CalendarCheck, User } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';
import { useI18n } from '../contexts/I18nContext';

export type ActiveTab = 'explore' | 'commitments' | 'profile';

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  hasActiveCommitment: boolean;
  unreadChatCount?: number;
}

const TAB_INDEX: Record<ActiveTab, number> = {
  explore: 0,
  commitments: 1,
  profile: 2,
};

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  hasActiveCommitment,
  unreadChatCount = 0,
}) => {
  const { t } = useI18n();
  const activeIdx = TAB_INDEX[activeTab];

  const handleSelect = (tab: ActiveTab) => {
    if (tab !== activeTab) {
      triggerHaptic('tap');
    }
    onSelectTab(tab);
  };

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-[#090b0e]/95 backdrop-blur-xl border-t border-zinc-800/80 pb-[env(safe-area-inset-bottom)]">
      <div className="relative max-w-xl mx-auto px-2 sm:px-4">
        {/* Indicador luminoso deslizante sobre la pestaña activa */}
        <div className="pointer-events-none relative h-0.5 w-full">
          <div
            className="w-1/3 h-full flex justify-center transition-transform duration-300 ease-out"
            style={{ transform: `translateX(${activeIdx * 100}%)` }}
          >
            <span className="w-12 h-[3px] -mt-[1px] rounded-full bg-[var(--accent)] shadow-[0_0_12px_rgba(var(--accent-rgb),0.9)]" />
          </div>
        </div>

        <div className="grid grid-cols-3 py-1.5">
          <button
            type="button"
            onClick={() => handleSelect('explore')}
            className={`flex flex-col items-center justify-center py-1.5 px-5 rounded-2xl cursor-pointer transition-colors ${
              activeTab === 'explore'
                ? 'text-[var(--accent)]'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Compass className={`w-5 h-5 transition-transform duration-200 ${activeTab === 'explore' ? 'stroke-[2.6] scale-110' : 'stroke-[2]'}`} />
            <span className="text-[10px] font-bold uppercase tracking-wider mt-0.5">
              {t('nav_explore')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSelect('commitments')}
            className={`relative flex flex-col items-center justify-center py-1.5 px-5 rounded-2xl cursor-pointer transition-colors ${
              activeTab === 'commitments'
                ? 'text-[var(--accent)]'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            {unreadChatCount > 0 ? (
              <span className="absolute top-1 right-3.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white keep-white text-[9px] font-black flex items-center justify-center leading-none shadow-md">
                {unreadChatCount > 9 ? '9+' : unreadChatCount}
              </span>
            ) : (
              hasActiveCommitment && (
                <span
                  className="pointer-events-none absolute top-1 right-4 flex items-center justify-center w-3 h-3"
                  aria-label="Cita activa"
                >
                  <span className="absolute inset-0 rounded-full bg-[var(--accent)] opacity-55 animate-ping" />
                  <span className="relative w-2 h-2 rounded-full bg-[var(--accent)] ring-2 ring-[#090b0e] shadow-[0_0_10px_var(--accent)]" />
                </span>
              )
            )}
            <CalendarCheck className={`w-5 h-5 transition-transform duration-200 ${activeTab === 'commitments' ? 'stroke-[2.6] scale-110' : 'stroke-[2]'}`} />
            <span className="text-[10px] font-bold uppercase tracking-wider mt-0.5">
              {t('nav_commitments')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSelect('profile')}
            className={`flex flex-col items-center justify-center py-1.5 px-5 rounded-2xl cursor-pointer transition-colors ${
              activeTab === 'profile'
                ? 'text-[var(--accent)]'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <User className={`w-5 h-5 transition-transform duration-200 ${activeTab === 'profile' ? 'stroke-[2.6] scale-110' : 'stroke-[2]'}`} />
            <span className="text-[10px] font-bold uppercase tracking-wider mt-0.5">
              {t('nav_profile')}
            </span>
          </button>
        </div>
      </div>
    </nav>
  );
};
