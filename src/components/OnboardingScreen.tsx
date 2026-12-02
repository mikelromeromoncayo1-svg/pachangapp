import React, { useState, useRef } from 'react';
import type { Court, SportType, UserProfile } from '../types';
import { DEFAULT_AVATARS, compressImageFile } from '../utils/storage';
import { Camera, ArrowRight, ShieldCheck, Star } from 'lucide-react';

interface OnboardingScreenProps {
  courts: Court[];
  onComplete: (profile: UserProfile, preferredSport: SportType | 'all') => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ courts, onComplete }) => {
  const [nick, setNick] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('⚡');
  const [preferredSport, setPreferredSport] = useState<SportType | 'all'>('all');
  const [favoriteCourtIds, setFavoriteCourtIds] = useState<string[]>(() =>
    courts[0]?.id ? [courts[0].id] : ['biurdana']
  );
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleFavoriteCourt = (courtId: string) => {
    setFavoriteCourtIds((prev) =>
      prev.includes(courtId)
        ? prev.length > 1
          ? prev.filter((id) => id !== courtId)
          : prev
        : [...prev, courtId]
    );
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const base64 = await compressImageFile(file, 350, 0.85);
      setAvatarUrl(base64);
    } catch (err) {
      console.error('Error al subir foto', err);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nick.trim();
    if (trimmed.length < 2) {
      setError('Elige un nick de al menos 2 letras para que te reconozcan en la pista.');
      return;
    }

    const newProfile: UserProfile = {
      id: 'user_' + Math.random().toString(36).substring(2, 10),
      nick: trimmed,
      avatarUrl,
      reliabilityScore: 100,
      courtStats: {
        biurdana: 0,
        mendillorri: 0,
        cuatrovientos: 0,
      },
      favoriteCourtIds,
      isDeveloper: false,
    };

    onComplete(newProfile, preferredSport);
  };

  return (
    <div className="min-h-screen bg-[#090b0e] text-zinc-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#0c0f14] border border-zinc-800 rounded-3xl p-6 shadow-2xl space-y-5">
        {/* Marca + Logo P Electrizante */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-[#10b981] via-emerald-500 to-[#064e3b] flex items-center justify-center shadow-xl shadow-[#10b981]/30 border border-emerald-400/50">
            <svg viewBox="0 0 36 36" className="w-9 h-9" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M10 29L13.5 7H22.5C27.2 7 29.8 9.8 29.1 14.3C28.4 18.8 25.2 21.5 20.3 21.5H15.8L14.6 29H10Z"
                fill="#090b0e"
              />
              <path
                d="M16.5 16.8H20.2C22.4 16.8 23.8 15.8 24.1 14C24.4 12.2 23.3 11.4 21.1 11.4H17.4L16.5 16.8Z"
                fill="#10b981"
              />
              <path
                d="M14.5 5L8.5 16.5H13.5L10.5 27L19 14.5H14L17 5H14.5Z"
                fill="#f97316"
                stroke="#090b0e"
                strokeWidth="0.8"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div>
            <h1 className="text-2xl font-black tracking-tighter text-white uppercase m-0">
              Pachang<span className="text-[#10b981]">APP</span>
            </h1>
            <p className="text-xs font-bold text-[#10b981] uppercase tracking-widest mt-0.5">
              Pamplona Street Fútbol & Basket
            </p>
          </div>

          <p className="text-xs text-zinc-400 max-w-xs mx-auto leading-relaxed">
            Crea tu ficha en 5 segundos para apuntarte a las canchas de tu barrio. Sin correos ni contraseñas.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 1. Nick */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-zinc-300 mb-1.5">
              1. Tu Nick o Nombre de pista
            </label>
            <input
              type="text"
              required
              maxLength={22}
              value={nick}
              onChange={(e) => {
                setNick(e.target.value);
                setError(null);
              }}
              placeholder="Ej: Mikel_9, Iñaki_Basket, Sara..."
              className="w-full px-4 py-3 rounded-2xl bg-zinc-900 border border-zinc-700 text-white placeholder-zinc-500 font-bold text-sm focus:outline-none focus:border-[#10b981]"
            />
            {error && <p className="text-[11px] text-rose-400 font-bold mt-1">{error}</p>}
          </div>

          {/* 2. Avatar o Foto voluntaria */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-black uppercase tracking-wider text-zinc-300">
                2. Avatar o Foto (Voluntaria)
              </label>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-[11px] font-bold text-[#10b981] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                Subir de galería
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoUpload}
              />
            </div>

            <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-zinc-900/80 border border-zinc-800">
              <div className="w-12 h-12 rounded-2xl bg-zinc-800 border-2 border-[#10b981] flex items-center justify-center text-2xl shrink-0 overflow-hidden">
                {avatarUrl.length > 4 ? (
                  <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  avatarUrl
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DEFAULT_AVATARS.slice(0, 8).map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setAvatarUrl(emoji)}
                    className={`w-7 h-7 rounded-lg text-sm flex items-center justify-center transition cursor-pointer ${
                      avatarUrl === emoji
                        ? 'bg-[#10b981] text-black scale-110'
                        : 'bg-zinc-800 hover:bg-zinc-700'
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 3. Deporte favorito */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-zinc-300 mb-1.5">
              3. ¿A qué sueles jugar?
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setPreferredSport('all')}
                className={`py-2 rounded-xl border text-xs font-black uppercase transition cursor-pointer ${
                  preferredSport === 'all'
                    ? 'bg-[#10b981] text-black border-[#10b981]'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                🔥 Ambos
              </button>
              <button
                type="button"
                onClick={() => setPreferredSport('futbol')}
                className={`py-2 rounded-xl border text-xs font-black uppercase transition cursor-pointer ${
                  preferredSport === 'futbol'
                    ? 'bg-[#10b981] text-black border-[#10b981]'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                ⚽ Fútbol
              </button>
              <button
                type="button"
                onClick={() => setPreferredSport('basket')}
                className={`py-2 rounded-xl border text-xs font-black uppercase transition cursor-pointer ${
                  preferredSport === 'basket'
                    ? 'bg-[#10b981] text-black border-[#10b981]'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                🏀 Basket
              </button>
            </div>
          </div>

          {/* 4. Canchas favoritas */}
          {courts.length > 0 && (
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-zinc-300 mb-1.5">
                4. Tus canchas favoritas
              </label>
              <div className="flex flex-wrap gap-1.5">
                {courts.map((c) => {
                  const isFav = favoriteCourtIds.includes(c.id);
                  const shortName = c.name
                    .replace('Canchas de ', '')
                    .replace('Pistas Deportivas ', '')
                    .replace('Pistas de ', '');
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleFavoriteCourt(c.id)}
                      className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                        isFav
                          ? 'bg-[#10b981]/15 text-[#10b981] border-[#10b981]/60'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-[#10b981] text-[#10b981]' : ''}`} />
                      <span>{shortName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#10b981] to-emerald-600 hover:brightness-110 text-black font-black text-sm uppercase tracking-wider shadow-xl shadow-[#10b981]/20 flex items-center justify-center gap-2 transition active:scale-98 cursor-pointer"
          >
            <span>Entrar a las canchas</span>
            <ArrowRight className="w-4 h-4 stroke-[3]" />
          </button>

          <p className="text-[10px] text-zinc-500 text-center flex items-center justify-center gap-1 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#10b981]" />
            Empiezas con 100 pts de fiabilidad. Tu perfil se guarda en este dispositivo.
          </p>
        </form>
      </div>
    </div>
  );
};
