import React from 'react';
import type { ReliabilityTier } from '../utils/tiers';
import { TierIcon } from './TierIcon';
import { Sparkles } from 'lucide-react';

interface RankUpModalProps {
  newTier: ReliabilityTier | null;
  newScore: number;
  onClose: () => void;
}

/**
 * Celebración cinemática (#13) cuando el usuario desbloquea un escudo metálico superior.
 */
export const RankUpModal: React.FC<RankUpModalProps> = ({ newTier, newScore, onClose }) => {
  if (!newTier) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[80] flex items-center justify-center p-5 bg-black/88 backdrop-blur-md animate-fade-in cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-xs rounded-3xl bg-[#0b0e14] border-2 p-6 text-center space-y-4 overflow-hidden shadow-2xl animate-brick-drop"
        style={{
          borderColor: newTier.textColor,
          boxShadow: `0 0 48px ${newTier.glowRgba}`,
        }}
      >
        {/* Aura radial giratoria detrás del escudo */}
        <div
          className="pointer-events-none absolute -inset-12 opacity-40 blur-2xl animate-pulse"
          style={{
            background: `radial-gradient(circle, ${newTier.glowRgba} 0%, transparent 65%)`,
          }}
        />

        <div className="relative z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[10px] font-black uppercase tracking-widest text-white">
          <Sparkles className="w-3.5 h-3.5" style={{ color: newTier.textColor }} />
          <span>¡Nuevo Escudo!</span>
        </div>

        <div className="relative z-10 flex justify-center py-2">
          <TierIcon tierId={newTier.id} className="w-28 h-28 animate-score-pop" />
        </div>

        <div className="relative z-10 space-y-1">
          <div
            className="text-3xl font-black tracking-tight drop-shadow"
            style={{ color: newTier.textColor }}
          >
            {newScore} <span className="text-sm">PTS</span>
          </div>
          <p className="text-xs text-zinc-300 m-0">
            Has subido de categoría por tu fiabilidad en pista.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="relative z-10 w-full py-2.5 rounded-xl font-black text-xs uppercase tracking-wider text-black cursor-pointer transition active:scale-95"
          style={{ backgroundColor: newTier.textColor }}
        >
          ¡A seguir jugando!
        </button>
      </div>
    </div>
  );
};
