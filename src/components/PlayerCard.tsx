import React, { useState } from 'react';
import type { PlayerRecord } from '../types';
import { getReliabilityTier, getPlayedBadgeClass } from '../utils/tiers';
import { TierIcon } from './TierIcon';
import { CheckCircle2, Clock, Award, Info, MessageSquare, XCircle, Users, Flag, UserPlus, UserCheck } from 'lucide-react';

interface PlayerCardProps {
  player: PlayerRecord;
  courtName: string;
  isCurrentUser: boolean;
  isFollowing?: boolean;
  onToggleFollow?: (nick: string) => void;
  onOpenMiniProfile?: (player: PlayerRecord) => void;
  onConfirmAtLocation: (player: PlayerRecord) => void;
  onOpenCancelModal?: (player: PlayerRecord) => void;
  onOpenInfo: () => void;
  onReportAvatar?: (player: PlayerRecord) => void;
}

export const PlayerCard: React.FC<PlayerCardProps> = ({
  player,
  isCurrentUser,
  isFollowing = false,
  onToggleFollow,
  onOpenMiniProfile,
  onConfirmAtLocation,
  onOpenCancelModal,
  onOpenInfo,
  onReportAvatar,
}) => {
  const isConfirmed = player.status === 'confirmed';
  const [avatarReported, setAvatarReported] = useState(false);
  const hasCustomPhoto = Boolean(player.avatarUrl && player.avatarUrl.length > 4);
  const tier = getReliabilityTier(player.reliabilityScore);
  const playedStyle = getPlayedBadgeClass(player.courtAttendanceCount);

  return (
    <div
      className="card-orbit-border shadow-lg"
      style={
        {
          '--orbit-c1': tier.orbitColor1,
          '--orbit-c2': tier.orbitColor2,
        } as React.CSSProperties
      }
    >
      <div
        className={`p-3.5 rounded-[15px] transition-all ${
          isConfirmed ? 'bg-[#0f1419]' : 'bg-[#0c0f14]'
        }`}
      >
      <div className="flex items-start justify-between gap-3">
        {/* Left: Avatar & Nick */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenMiniProfile?.(player)}
            className="relative cursor-pointer focus:outline-none text-left"
            title={`Ver perfil de ${player.nick}`}
          >
            {player.avatarUrl && player.avatarUrl.length > 4 ? (
              <img
                src={player.avatarUrl}
                alt={player.nick}
                className={`w-12 h-12 rounded-2xl object-cover border-2 ${
                  isConfirmed ? 'border-[var(--accent)]' : 'border-zinc-700'
                }`}
              />
            ) : (
              <div
                className={`w-12 h-12 rounded-2xl bg-zinc-800 border-2 flex items-center justify-center text-2xl ${
                  isConfirmed ? 'border-[var(--accent)]' : 'border-zinc-700'
                }`}
              >
                {player.avatarUrl || (player.sport === 'futbol' ? '⚽' : '🏀')}
              </div>
            )}

            {/* Sport Indicator Mini Badge */}
            <span className="absolute -bottom-1 -right-1 text-xs bg-black rounded-lg px-1 py-0.5 border border-zinc-700 font-bold">
              {player.sport === 'futbol' ? '⚽' : '🏀'}
            </span>
          </button>

          <div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenMiniProfile?.(player)}
                className="font-black text-white text-sm tracking-wide hover:text-[var(--accent)] transition cursor-pointer bg-transparent border-0 p-0"
              >
                {player.nick}
              </button>
              {isCurrentUser && (
                <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-[var(--accent)] text-black">
                  TÚ
                </span>
              )}
              {!isCurrentUser && onToggleFollow && (
                <button
                  type="button"
                  onClick={() => onToggleFollow(player.nick)}
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border transition cursor-pointer ${
                    isFollowing
                      ? 'bg-amber-400/20 text-amber-300 border-amber-400/45'
                      : 'bg-zinc-900 text-zinc-400 border-zinc-700 hover:text-white'
                  }`}
                  title={isFollowing ? 'Dejar de seguir colega' : 'Añadir a colegas'}
                >
                  {isFollowing ? (
                    <>
                      <UserCheck className="w-2.5 h-2.5" />
                      <span>Colega</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-2.5 h-2.5" />
                      <span>Seguir</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Badges de Reputación y Asistencias con escala visual progresiva */}
            <div className="flex items-center flex-wrap gap-1.5 mt-1.5">
              {/* Puntos de Fiabilidad (Fuego -> Morado -> Azul -> Espacial -> Rayo) */}
              <button
                type="button"
                onClick={onOpenInfo}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-black uppercase tracking-wider cursor-pointer transition ${tier.badgeClass}`}
                title={`${tier.label} · Puntos de fiabilidad (pulsa para info)`}
              >
                <TierIcon tierId={tier.id} className="w-3.5 h-3.5" />
                <span>{player.reliabilityScore} PTS</span>
                <Info className="w-2.5 h-2.5 opacity-60 ml-0.5" />
              </button>

              {/* Asistencias en esta Cancha */}
              <button
                type="button"
                onClick={onOpenInfo}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-black uppercase tracking-wider cursor-pointer transition ${playedStyle.className}`}
                title="Veces confirmadas jugadas en esta cancha"
              >
                <Award className="w-3 h-3" style={{ color: playedStyle.iconColor }} />
                <span>{player.courtAttendanceCount} JUGADOS AQUÍ</span>
              </button>

              {/* Acompañantes (+amigos) */}
              {player.extraFriends && player.extraFriends > 0 ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/40 text-[10px] font-black uppercase tracking-wider">
                  <Users className="w-3 h-3" />
                  +{player.extraFriends} {player.extraFriends === 1 ? 'amigo' : 'amigos'} ({1 + player.extraFriends} total)
                </span>
              ) : null}

              {/* Lleva balón */}
              {player.hasBall && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-400/30 text-[10px] font-black uppercase tracking-wider">
                  {player.sport === 'basket' ? '🏀 Lleva balón' : '⚽ Lleva balón'}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Estado & Hora */}
        <div className="text-right flex flex-col items-end">
          {isConfirmed ? (
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[var(--accent)] text-black text-xs font-black uppercase tracking-wider shadow-sm">
              <CheckCircle2 className="w-3.5 h-3.5 text-black" />
              <span>EN PISTA</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-zinc-900 text-zinc-200 border border-zinc-700 text-xs font-black tracking-wider">
              <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{player.targetTime}</span>
            </div>
          )}

          <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mt-1">
            {isConfirmed ? 'Confirmado GPS' : 'Comprometido'}
          </span>

          {!isCurrentUser && hasCustomPhoto && onReportAvatar && (
            <button
              type="button"
              disabled={avatarReported}
              onClick={() => {
                if (avatarReported) return;
                if (window.confirm(`¿Reportar la foto de perfil de "${player.nick}" como inapropiada (+18 / ofensiva)?`)) {
                  onReportAvatar(player);
                  setAvatarReported(true);
                }
              }}
              className={`mt-1.5 inline-flex items-center gap-1 text-[9px] font-bold transition cursor-pointer disabled:cursor-default ${
                avatarReported
                  ? 'text-amber-400'
                  : 'text-zinc-500 hover:text-rose-400'
              }`}
              title="Reportar foto de perfil inapropiada"
            >
              <Flag className="w-2.5 h-2.5" />
              <span>{avatarReported ? 'Foto reportada' : 'Reportar foto'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Notas / Mensaje adicional */}
      {player.notes && (
        <div className="mt-2.5 text-xs text-zinc-300 bg-black/50 px-3 py-2 rounded-xl border border-zinc-800 flex items-start gap-2">
          <MessageSquare className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 mt-0.5" />
          <span className="font-medium">"{player.notes}"</span>
        </div>
      )}

      {/* Barra de acción para el usuario actual si aún no ha confirmado en el sitio */}
      {isCurrentUser && !isConfirmed && (
        <div className="mt-3 pt-2.5 border-t border-zinc-800 flex items-center justify-between gap-2">
          <button
            onClick={() => onOpenCancelModal && onOpenCancelModal(player)}
            className="px-2.5 py-1.5 bg-zinc-800 hover:bg-zinc-750 text-zinc-400 hover:text-white font-bold text-xs rounded-xl border border-zinc-700 transition cursor-pointer flex items-center gap-1"
            title="Cancelar o cambiar hora de tu cita"
          >
            <XCircle className="w-3.5 h-3.5 text-zinc-400" />
            <span>Gestionar / Cancelar</span>
          </button>

          <button
            onClick={() => onConfirmAtLocation(player)}
            className="px-3.5 py-1.5 bg-gradient-to-r from-[var(--accent)] to-[var(--accent-dark)] hover:brightness-110 text-black font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition active:scale-95 cursor-pointer flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Confirmar en pista (GPS)
          </button>
        </div>
      )}
      </div>
    </div>
  );
};
