import React, { useState, useMemo, useEffect } from 'react';
import type { Court, SportType, UserProfile } from '../types';
import { getTodayDateString } from '../utils/storage';
import { X, Camera, Users } from 'lucide-react';

interface JoinModalProps {
  isOpen: boolean;
  onClose: () => void;
  court: Court;
  defaultSport: SportType;
  defaultTime?: string;
  selectedDate: string;
  selectedDateLabel: string;
  user: UserProfile;
  onJoin: (data: {
    sport: SportType;
    targetTime: string;
    nick: string;
    avatarUrl?: string;
    notes?: string;
    extraFriends?: number;
    hasBall?: boolean;
  }) => void;
}

const TIME_SLOTS = [
  '10:00', '11:00', '12:00', '16:00', '16:30',
  '17:00', '17:30', '18:00', '18:30', '19:00',
  '19:30', '20:00', '20:30', '21:00', '21:30',
];

const QUICK_NOTES = [
  '⚽ Llevo balón',
  '🧤 Falta portero',
  '🔥 Pachanga tranquila',
  '⚡ Buscamos 1-2 más',
];

function isTimeSlotPassed(slot: string, selectedDate: string): boolean {
  if (selectedDate !== getTodayDateString()) return false;
  const [h, m] = slot.split(':').map(Number);
  const now = new Date();
  const slotMins = h * 60 + m;
  const nowMins = now.getHours() * 60 + now.getMinutes();
  return slotMins < nowMins - 15;
}

export const JoinModal: React.FC<JoinModalProps> = ({
  isOpen,
  onClose,
  court,
  defaultSport,
  defaultTime,
  selectedDate,
  selectedDateLabel,
  user,
  onJoin,
}) => {
  const availableSlots = useMemo(
    () => TIME_SLOTS.filter((t) => !isTimeSlotPassed(t, selectedDate)),
    [selectedDate]
  );

  const [sport, setSport] = useState<SportType>(defaultSport);
  const [targetTime, setTargetTime] = useState<string>(
    availableSlots.includes('18:00') ? '18:00' : availableSlots[0] || '18:00'
  );
  const [nick, setNick] = useState<string>(user.nick);
  const [avatarUrl, setAvatarUrl] = useState<string>(user.avatarUrl);
  const [notes, setNotes] = useState<string>('');
  const [extraFriends, setExtraFriends] = useState<number>(0);
  const [hasBall, setHasBall] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen && defaultTime) {
      setTargetTime(defaultTime);
    }
  }, [isOpen, defaultTime]);

  if (!isOpen) return null;

  const handleQuickNote = (preset: string) => {
    if (preset.includes('balón')) {
      setHasBall(!hasBall);
    }
    setNotes((prev) => {
      if (prev.includes(preset)) {
        return prev.replace(preset, '').replace(/\s*\/\s*$/, '').replace(/^\s*\/\s*/, '').trim();
      }
      return prev.trim() ? `${prev.trim()} / ${preset}` : preset;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nick.trim()) return;

    onJoin({
      sport,
      targetTime,
      nick: nick.trim(),
      avatarUrl: avatarUrl || undefined,
      notes: notes.trim() || undefined,
      extraFriends,
      hasBall,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#090b0e] border border-zinc-800 rounded-t-3xl sm:rounded-3xl w-full max-w-lg p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div>
            <h2 className="text-lg font-black text-white uppercase tracking-tight m-0">
              Apuntarse a la Pachanga
            </h2>
            <p className="text-xs text-[#10b981] font-bold uppercase tracking-wider m-0 mt-0.5">
              {court.name} ({court.neighborhood})
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Deporte */}
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              ¿A qué vas a jugar?
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSport('futbol')}
                className={`py-2.5 px-3 rounded-xl border flex items-center justify-center gap-2 font-bold text-sm transition cursor-pointer ${
                  sport === 'futbol'
                    ? 'bg-[#10b981] text-black border-[#10b981] shadow-md'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                <span className="text-lg">⚽</span> Fútbol Sala
              </button>
              <button
                type="button"
                onClick={() => setSport('basket')}
                className={`py-2.5 px-3 rounded-xl border flex items-center justify-center gap-2 font-bold text-sm transition cursor-pointer ${
                  sport === 'basket'
                    ? 'bg-[#10b981] text-black border-[#10b981] shadow-md'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                <span className="text-lg">🏀</span> Baloncesto 3x3
              </button>
            </div>
          </div>

          {/* Hora prevista */}
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              Hora prevista ({selectedDateLabel})
            </label>
            {availableSlots.length === 0 ? (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold">
                Ya pasaron todas las horas de hoy. Cierra esta ventana y elige otro día arriba (ej. Mañana).
              </div>
            ) : (
              <div className="grid grid-cols-5 gap-1.5">
                {TIME_SLOTS.map((time) => {
                  const passed = isTimeSlotPassed(time, selectedDate);
                  return (
                    <button
                      key={time}
                      type="button"
                      disabled={passed}
                      onClick={() => setTargetTime(time)}
                      className={`py-2 rounded-xl text-xs font-bold border transition ${
                        passed
                          ? 'bg-zinc-950 text-zinc-700 border-zinc-900 cursor-not-allowed line-through'
                          : targetTime === time
                          ? 'bg-[#10b981] text-black border-[#10b981] shadow-md cursor-pointer'
                          : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700 cursor-pointer'
                      }`}
                    >
                      {time}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Nick */}
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              Tu Nick o Nombre de cancha
            </label>
            <input
              type="text"
              required
              value={nick}
              onChange={(e) => setNick(e.target.value)}
              placeholder="Ej: Mikel_Basket, Iñigo, Dani..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Foto voluntaria (URL o Emoji) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-emerald-400" />
                Foto de perfil (Voluntaria para dar seriedad)
              </label>
              <span className="text-[10px] text-slate-400">Opcional</span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="Pega enlace de foto o escribe un emoji (🔥, ⚽, ⚡)"
                className="flex-1 px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-emerald-500"
              />
              <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-lg shrink-0">
                {avatarUrl.length <= 4 ? (
                  avatarUrl || '⚽'
                ) : (
                  <img
                    src={avatarUrl}
                    alt="preview"
                    className="w-full h-full rounded-xl object-cover"
                    onError={() => setAvatarUrl('⚽')}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Acompañantes (+amigos) */}
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#10b981]" />
              ¿Vas con amigos que no tienen la app?
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {[0, 1, 2, 3, 4].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setExtraFriends(count)}
                  className={`py-2 rounded-xl text-xs font-black border transition cursor-pointer ${
                    extraFriends === count
                      ? 'bg-[#10b981] text-black border-[#10b981] shadow-md'
                      : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  {count === 0 ? 'Solo yo' : `+${count}`}
                </button>
              ))}
            </div>
          </div>

          {/* Notas + Mensajes predeterminados */}
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              Aviso rápido o comentario
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {QUICK_NOTES.map((preset) => {
                const isActive = notes.includes(preset);
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleQuickNote(preset)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                      isActive
                        ? 'bg-[#10b981]/20 border-[#10b981] text-[#10b981]'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej: Llevo balón / Somos 3 / ¿Alguien para 3x3?"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Info de compromiso */}
          <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/20 text-[11px] text-emerald-300 space-y-1">
            <p className="font-bold flex items-center gap-1">
              ⚡ Estado inicial: Comprometido a ir
            </p>
            <p className="text-slate-400">
              Al llegar a la pista, pulsa "Confirmar en el lugar". El GPS validará tu asistencia y te sumará hasta +10 puntos de fiabilidad.
            </p>
          </div>

          {/* Botones */}
          <div className="pt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="w-1/3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="w-2/3 py-2.5 rounded-xl bg-gradient-to-r from-[#10b981] to-emerald-600 hover:brightness-110 text-black font-black uppercase tracking-wider text-xs shadow-xl transition cursor-pointer active:scale-95"
            >
              Confirmar mi compromiso
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
