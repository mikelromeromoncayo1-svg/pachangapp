import React, { useState } from 'react';
import type { UserProfile, Court } from '../types';
import { DEFAULT_AVATARS } from '../utils/storage';
import { X, Flame, Award } from 'lucide-react';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  courts: Court[];
  onSave: (updated: UserProfile) => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  user,
  courts,
  onSave,
}) => {
  if (!isOpen) return null;

  const [nick, setNick] = useState(user.nick);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nick.trim()) return;

    onSave({
      ...user,
      nick: nick.trim(),
      avatarUrl: avatarUrl.trim() || '⚽',
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-black text-white m-0">
              Tu Perfil de Jugador
            </h2>
            <p className="text-xs text-slate-400 m-0">
              Personaliza tu nick, foto y revisa tus estadísticas
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          {/* Avatar Preview & Picker */}
          <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-800/50 border border-slate-700/60">
            <div className="relative mb-3">
              {avatarUrl.length > 4 ? (
                <img
                  src={avatarUrl}
                  alt={nick}
                  className="w-16 h-16 rounded-full object-cover border-4 border-emerald-500 shadow-lg"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-slate-800 border-4 border-emerald-500 flex items-center justify-center text-3xl shadow-lg">
                  {avatarUrl || '⚽'}
                </div>
              )}
            </div>

            <span className="text-xs font-bold text-slate-300 mb-2">
              Elige un icono rápido o sube enlace de foto:
            </span>

            <div className="flex flex-wrap justify-center gap-1.5">
              {DEFAULT_AVATARS.map((emoji: string) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setAvatarUrl(emoji)}
                  className={`w-8 h-8 rounded-lg text-sm border flex items-center justify-center transition cursor-pointer ${
                    avatarUrl === emoji
                      ? 'bg-emerald-500/20 border-emerald-400 scale-110'
                      : 'bg-slate-800 border-slate-700 hover:border-slate-600'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>

            <div className="w-full mt-3">
              <input
                type="text"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="O pega URL de foto (imgur, gravatar...)"
                className="w-full px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-emerald-500 text-center"
              />
            </div>
          </div>

          {/* Nick Input */}
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              Tu Nick
            </label>
            <input
              type="text"
              required
              value={nick}
              onChange={(e) => setNick(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Stats Breakdown */}
          <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
              Tus Estadísticas en Pamplona
            </span>

            <div className="flex items-center justify-between p-2 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-xs text-slate-300 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-400 fill-amber-400" />
                Puntos de Fiabilidad
              </span>
              <span className="text-sm font-black text-amber-400">
                {user.reliabilityScore} pts
              </span>
            </div>

            <div className="space-y-1.5 pt-1">
              <span className="text-[11px] font-semibold text-slate-400 block">
                Partidos confirmados por cancha:
              </span>
              {courts.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-slate-900/40"
                >
                  <span className="text-slate-300 font-medium">{c.name}:</span>
                  <span className="font-bold text-cyan-400 flex items-center gap-1">
                    <Award className="w-3 h-3" />
                    {user.courtStats[c.id] || 0} jugados
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="w-1/3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="w-2/3 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm shadow-md shadow-emerald-500/20 transition cursor-pointer"
            >
              Guardar Cambios
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
