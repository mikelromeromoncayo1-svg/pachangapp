import React, { useState, useRef } from 'react';
import type { Court, SportType, UserProfile } from '../types';
import { DEFAULT_AVATARS } from '../utils/storage';
import { AvatarCropModal } from './AvatarCropModal';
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
  const [cropSrc, setCropSrc] = useState<string | null>(null);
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

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCropSrc(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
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
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0b0e13] flex items-center justify-center shadow-xl shadow-[#10b981]/25 border border-[#10b981]/60">
            <svg viewBox="0 0 36 36" className="w-10 h-10" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="boltGradOnb" x1="16" y1="5" x2="13" y2="29" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#fef08a" />
                  <stop offset="45%" stopColor="#fb923c" />
                  <stop offset="100%" stopColor="#ea580c" />
                </linearGradient>
              </defs>
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M9 28L13.2 8H22.8C26.9 8 29.2 10.3 28.5 14.3C27.8 18.3 24.8 20.6 20.5 20.6H15.8L14.5 28H9ZM16.6 16.4H20.3C22.2 16.4 23.3 15.6 23.6 14.1C23.9 12.6 22.9 12.0 21.0 12.0H17.4L16.6 16.4Z"
                fill="#10b981"
              />
              <path
                d="M17.2 5.2L9.8 17.3H14.5L11.2 29.6L21.1 14.9H16.1L19.4 5.2H17.2Z"
                fill="url(#boltGradOnb)"
                stroke="#0b0e13"
                strokeWidth="0.9"
                strokeLinejoin="round"
                style={{ filter: 'drop-shadow(0 0 2.5px rgba(249,115,22,0.85))' }}
              />
              <path d="M17.6 7.2L12.8 15.8H15.2L17.6 7.2Z" fill="#fffbeb" opacity="0.85" />
              <path d="M18.6 3.5L19.1 5.1L20.7 5.6L19.1 6.1L18.6 7.7L18.1 6.1L16.5 5.6L18.1 5.1Z" fill="#ffffff" />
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

      <AvatarCropModal
        isOpen={Boolean(cropSrc)}
        imageSrc={cropSrc}
        onClose={() => setCropSrc(null)}
        onCrop={(cropped) => {
          setAvatarUrl(cropped);
          setCropSrc(null);
        }}
      />
    </div>
  );
};
