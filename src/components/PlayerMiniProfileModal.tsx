import React from 'react';
import type { PlayerRecord } from '../types';
import { getReliabilityTier } from '../utils/tiers';
import { TierIcon } from './TierIcon';
import { X, Award, UserPlus, UserCheck, CheckCircle2, Clock } from 'lucide-react';

interface PlayerMiniProfileModalProps {
  player: PlayerRecord | null;
  courtName: string;
  isCurrentUser: boolean;
  isFollowing: boolean;
  onToggleFollow: (nick: string) => void;
  onClose: () => void;
}

/**
 * Mini-perfil rápido (#34) al tocar el avatar o nick de cualquier jugador apuntado.
 */
export const PlayerMiniProfileModal: React.FC<PlayerMiniProfileModalProps> = ({
  player,
  courtName,
  isCurrentUser,
  isFollowing,
  onToggleFollow,
  onClose,
}) => {
  if (!player) return null;

  const tier = getReliabilityTier(player.reliabilityScore);
  const isConfirmed = player.status === 'confirmed';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xs rounded-3xl bg-[#0c0f14] border-2 p-5 text-center space-y-4 shadow-2xl animate-tab-enter"
        style={{
          borderColor: tier.textColor,
          boxShadow: `0 0 32px ${tier.glowRgba}`,
        }}
      >
        <div className="flex justify-end -mt-1 -mr-1">
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Avatar + Escudo */}
        <div className="-mt-4 flex flex-col items-center gap-2">
          <div className="relative">
            {player.avatarUrl && player.avatarUrl.length > 4 ? (
              <img
                src={player.avatarUrl}
                alt={player.nick}
                className="w-20 h-20 rounded-3xl object-cover border-2 shadow-xl"
                style={{ borderColor: tier.textColor }}
              />
            ) : (
              <div
                className="w-20 h-20 rounded-3xl bg-zinc-900 border-2 flex items-center justify-center text-4xl shadow-xl"
                style={{ borderColor: tier.textColor }}
              >
                {player.avatarUrl || (player.sport === 'basket' ? '🏀' : '⚽')}
              </div>
            )}
            <div className="absolute -bottom-2 -right-2 w-9 h-9 rounded-xl bg-zinc-950/90 border border-zinc-700 flex items-center justify-center p-1 shadow-lg">
              <TierIcon tierId={tier.id} className="w-7 h-7" />
            </div>
          </div>

          <div>
            <h3 className="text-lg font-black text-white m-0">{player.nick}</h3>
            <span className="text-[11px] font-bold text-zinc-400 flex items-center justify-center gap-1 mt-0.5">
              {isConfirmed ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span className="text-[var(--accent)]">Confirmado GPS en {courtName.replace('Pistas de ', '').replace('Canchas de ', '')}</span>
                </>
              ) : (
                <>
                  <Clock className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Apuntado a las {player.targetTime}</span>
                </>
              )}
            </span>
          </div>
        </div>

        {/* Estadísticas */}
        <div className="grid grid-cols-2 gap-2">
          <div className="p-2.5 rounded-2xl bg-zinc-950/80 border border-zinc-800">
            <div className="text-[10px] font-bold uppercase text-zinc-500">Fiabilidad</div>
            <div className="text-xl font-black mt-0.5" style={{ color: tier.textColor }}>
              {player.reliabilityScore} <span className="text-[10px]">PTS</span>
            </div>
          </div>
          <div className="p-2.5 rounded-2xl bg-zinc-950/80 border border-zinc-800">
            <div className="text-[10px] font-bold uppercase text-zinc-500">En esta pista</div>
            <div className="text-xl font-black text-sky-400 mt-0.5 flex items-center justify-center gap-1">
              <Award className="w-4 h-4" />
              <span>{player.courtAttendanceCount || 0}</span>
            </div>
          </div>
        </div>

        {player.hasBall && (
          <div className="px-3 py-1.5 rounded-xl bg-[var(--accent)]/15 border border-[var(--accent)]/40 text-[var(--accent)] text-xs font-black">
            {player.sport === 'basket' ? '🏀 Lleva balón de basket' : '⚽ Lleva balón de fútbol'}
          </div>
        )}

        {player.notes && (
          <p className="text-xs text-zinc-300 bg-zinc-950/70 border border-zinc-800 rounded-xl p-2.5 m-0 italic">
            "{player.notes}"
          </p>
        )}

        {!isCurrentUser && (
          <button
            type="button"
            onClick={() => onToggleFollow(player.nick)}
            className={`w-full py-2.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95 ${
              isFollowing
                ? 'bg-amber-400/20 text-amber-300 border border-amber-400/50'
                : 'bg-[var(--accent)] text-black shadow-lg'
            }`}
          >
            {isFollowing ? (
              <>
                <UserCheck className="w-4 h-4" />
                <span>Colega guardado</span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                <span>Seguir como colega</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
};
