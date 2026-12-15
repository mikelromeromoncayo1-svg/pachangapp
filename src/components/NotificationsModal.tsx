import React from 'react';
import type { AppNotification } from '../types';
import { Bell, X, CheckCheck, Trash2, AlertTriangle, Flame, Info, Trophy } from 'lucide-react';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onVoteMvp?: (notifId: string, candidateNick: string) => void;
}

function formatNotifTime(ts: number): string {
  const diffMin = Math.floor((Date.now() - ts) / 60_000);
  if (diffMin < 1) return 'Ahora mismo';
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Hace ${diffHours} h`;
  const d = new Date(ts);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ${String(
    d.getHours()
  ).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkRead,
  onMarkAllRead,
  onClearAll,
  onVoteMvp,
}) => {
  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#0c0f14] border border-zinc-800 rounded-t-3xl sm:rounded-3xl w-full max-w-md p-5 shadow-2xl space-y-3.5 max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800 shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-[var(--accent)]/12 text-[var(--accent)] border border-[var(--accent)]/30">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black text-white uppercase tracking-tight m-0">
                  Notificaciones
                </h2>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black leading-none">
                    {unreadCount}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-zinc-400 m-0">
                Avisos de citas y puntos de fiabilidad
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Acciones rápidas */}
        {notifications.length > 0 && (
          <div className="flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              disabled={unreadCount === 0}
              onClick={onMarkAllRead}
              className="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-bold text-zinc-300 flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-default"
            >
              <CheckCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Marcar todo leído</span>
            </button>

            <button
              type="button"
              onClick={onClearAll}
              className="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-rose-500/15 border border-zinc-800 hover:border-rose-500/30 text-[11px] font-bold text-zinc-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Vaciar</span>
            </button>
          </div>
        )}

        {/* Lista de notificaciones */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
          {notifications.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto text-zinc-500">
                <Bell className="w-5 h-5" />
              </div>
              <p className="text-xs font-bold text-zinc-300 m-0">
                No tienes notificaciones todavía
              </p>
              <p className="text-[11px] text-zinc-500 max-w-xs mx-auto m-0">
                Aquí se guardarán tus avisos de citas no confirmadas, cancelaciones y puntos ganados con GPS.
              </p>
            </div>
          ) : (
            notifications.map((notif) => {
              const isPenalty = notif.type === 'penalty' || (notif.pointsDelta !== undefined && notif.pointsDelta < 0);
              const isPositive = notif.type === 'points' && (notif.pointsDelta ?? 0) > 0;
              const isMvp = notif.type === 'mvp_vote';

              return (
                <div
                  key={notif.id}
                  onClick={() => !isMvp && onMarkRead(notif.id)}
                  className={`w-full text-left p-3 rounded-2xl border transition flex items-start gap-2.5 ${
                    !isMvp ? 'cursor-pointer' : ''
                  } ${
                    !notif.read
                      ? isPenalty
                        ? 'bg-rose-500/10 border-rose-500/45 shadow-md'
                        : isMvp
                        ? 'bg-amber-500/10 border-amber-400/50 shadow-md'
                        : 'bg-[var(--accent)]/10 border-[var(--accent)]/45 shadow-md'
                      : 'bg-zinc-900/70 border-zinc-800/80 opacity-75 hover:opacity-100'
                  }`}
                >
                  {/* Icono de tipo */}
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      isPenalty
                        ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        : isMvp
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                        : isPositive
                        ? 'bg-fuchsia-500/15 text-[#e879f9] border border-fuchsia-500/30'
                        : 'bg-zinc-800 text-[var(--accent)] border border-zinc-700'
                    }`}
                  >
                    {isPenalty ? (
                      <AlertTriangle className="w-4 h-4" />
                    ) : isMvp ? (
                      <Trophy className="w-4 h-4" />
                    ) : isPositive ? (
                      <Flame className="w-4 h-4 fill-[#d946ef] text-[#e879f9]" />
                    ) : (
                      <Info className="w-4 h-4" />
                    )}
                  </div>

                  {/* Contenido */}
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-white truncate flex items-center gap-1.5">
                        {!notif.read && (
                          <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                        )}
                        {notif.title}
                      </span>

                      {notif.pointsDelta !== undefined && notif.pointsDelta !== 0 && (
                        <span
                          className={`text-[10px] font-black px-1.5 py-0.5 rounded-md shrink-0 ${
                            notif.pointsDelta < 0
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : 'bg-fuchsia-500/15 text-[#e879f9] border border-fuchsia-500/30'
                          }`}
                        >
                          {notif.pointsDelta > 0 ? `+${notif.pointsDelta}` : notif.pointsDelta} PTS
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-zinc-300 leading-relaxed m-0">
                      {notif.message}
                    </p>

                    {/* Votación interactiva de MVP (#38) */}
                    {isMvp && notif.mvpCandidates && notif.mvpCandidates.length > 0 && (
                      <div className="pt-1.5 space-y-1.5">
                        {notif.mvpVotedFor ? (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-400/45 text-amber-200 text-[11px] font-black">
                            <Trophy className="w-3.5 h-3.5 text-amber-300" />
                            <span>Votaste MVP a {notif.mvpVotedFor}</span>
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {notif.mvpCandidates.map((cand) => (
                              <button
                                key={cand}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onVoteMvp?.(notif.id, cand);
                                }}
                                className="px-2.5 py-1 rounded-xl bg-zinc-800 hover:bg-amber-400 hover:text-black border border-amber-400/40 text-amber-200 text-[11px] font-black transition cursor-pointer active:scale-95"
                              >
                                🏆 {cand}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-0.5">
                      <span className="text-[10px] text-zinc-500 font-semibold">
                        {formatNotifTime(notif.createdAt)}
                      </span>
                      {!notif.read && !isMvp && (
                        <span className="text-[9px] font-bold uppercase tracking-wider text-rose-400">
                          Toca para marcar leída
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
