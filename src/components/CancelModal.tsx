import React, { useState } from 'react';
import type { PlayerRecord, Court } from '../types';
import { X, Clock, AlertTriangle } from 'lucide-react';

interface CancelModalProps {
  isOpen: boolean;
  onClose: () => void;
  player: PlayerRecord;
  court: Court;
  onConfirmCancel: (playerId: string) => void;
  onChangeTime: (playerId: string, newTime: string) => void;
}

const TIME_SLOTS = [
  '16:30', '17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00'
];

export const CancelModal: React.FC<CancelModalProps> = ({
  isOpen,
  onClose,
  player,
  court,
  onConfirmCancel,
  onChangeTime,
}) => {
  const [mode, setMode] = useState<'choose' | 'change_time'>('choose');
  const [selectedTime, setSelectedTime] = useState<string>(player.targetTime);

  if (!isOpen) return null;

  const handleSaveTime = () => {
    onChangeTime(player.id, selectedTime);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-md p-5 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white uppercase tracking-tight m-0">
                Gestionar mi compromiso
              </h2>
              <p className="text-xs text-zinc-400 m-0">
                {court.name} • {player.targetTime}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {mode === 'choose' ? (
          <div className="space-y-4">
            <p className="text-xs text-zinc-300 leading-relaxed">
              ¿No vas a poder ir a las <strong className="text-white">{player.targetTime}</strong>? Tienes dos opciones:
            </p>

            {/* Opción 1: Cambiar hora (0 penalización) */}
            <button
              onClick={() => setMode('change_time')}
              className="w-full p-3.5 rounded-2xl bg-zinc-800/80 hover:bg-zinc-800 border border-zinc-700/80 text-left transition cursor-pointer group space-y-1"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-[var(--accent)] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  Cambiar la hora de mi cita
                </span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded bg-[var(--accent)]/20 text-[var(--accent)] border border-[var(--accent)]/30">
                  0 PTS (SIN PENALIZACIÓN)
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-normal">
                Si vas a llegar un poco más tarde o antes, ajusta tu hora para que tus compañeros lo sepan sin perder fiabilidad.
              </p>
            </button>

            {/* Opción 2: Cancelar definitivamente (0 pts >1h, -3 pts <1h) */}
            {(() => {
              const [y, m, d] = player.targetDate.split('-').map(Number);
              const [hh, mm] = player.targetTime.split(':').map(Number);
              const targetMs = new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
              const minutesLeft = (targetMs - Date.now()) / (1000 * 60);
              const isLate = minutesLeft <= 60;
              return (
                <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                      Cancelar compromiso
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                      {isLate ? '-3 PUNTOS' : '0 PTS (GRATIS)'}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-normal">
                    {isLate ? (
                      <>
                        Al cancelar con menos de 1 hora se restan <strong>3 puntos</strong> (en lugar de los <strong>-5 pts</strong> si no avisas y no confirmas).
                      </>
                    ) : (
                      <>
                        Como avisas con más de 1 hora de antelación, cancelar es <strong>gratis (0 pts)</strong> y ayudas al grupo a organizarse.
                      </>
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onConfirmCancel(player.id);
                      onClose();
                    }}
                    className="w-full py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/40 text-xs font-bold transition cursor-pointer"
                  >
                    {isLate ? 'Confirmar cancelación (-3 pts)' : 'Confirmar cancelación (gratis)'}
                  </button>
                </div>
              );
            })()}
          </div>
        ) : (
          /* Modo cambiar hora */
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-zinc-300 mb-2">
                Selecciona la nueva hora para hoy
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {TIME_SLOTS.map((time) => (
                  <button
                    key={time}
                    type="button"
                    onClick={() => setSelectedTime(time)}
                    className={`py-2 rounded-xl text-xs font-black border transition cursor-pointer ${
                      selectedTime === time
                        ? 'bg-[var(--accent)] text-black border-[var(--accent)]'
                        : 'bg-zinc-800 text-zinc-300 border-zinc-700 hover:border-zinc-600'
                    }`}
                  >
                    {time}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMode('choose')}
                className="w-1/3 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-bold hover:bg-zinc-700 transition cursor-pointer"
              >
                Atrás
              </button>
              <button
                type="button"
                onClick={handleSaveTime}
                className="w-2/3 py-2.5 rounded-xl bg-[var(--accent)] hover:brightness-110 text-black text-xs font-black uppercase tracking-wider transition cursor-pointer"
              >
                Guardar nueva hora
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
