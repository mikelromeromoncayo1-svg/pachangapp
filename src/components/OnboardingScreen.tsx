import React, { useState, useRef, useEffect } from 'react';
import type { Court, SportType, UserProfile } from '../types';
import { DEFAULT_AVATARS, generateRecoveryCode } from '../utils/storage';
import { fetchCloudProfileByCode, upsertCloudProfile, signInWithGoogle } from '../utils/supabase';
import { triggerHaptic } from '../utils/haptics';
import { AvatarCropModal } from './AvatarCropModal';
import { PachangLogo } from './PachangLogo';
import { TierIcon } from './TierIcon';
import {
  Camera,
  ArrowRight,
  ArrowLeft,
  Star,
  KeyRound,
  Copy,
  Check,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

interface OnboardingScreenProps {
  courts: Court[];
  onComplete: (profile: UserProfile, preferredSport: SportType) => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ courts, onComplete }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [nick, setNick] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('⚡');
  const [preferredSport, setPreferredSport] = useState<SportType>('futbol');
  const [favoriteCourtIds, setFavoriteCourtIds] = useState<string[]>(() =>
    courts[0]?.id ? [courts[0].id] : ['biurdana']
  );
  const [recoveryCode] = useState<string>(() => generateRecoveryCode());
  const [copiedCode, setCopiedCode] = useState(false);

  // Modo recuperar cuenta con código existente
  const [isRecoverMode, setIsRecoverMode] = useState(false);
  const [recoverInput, setRecoverInput] = useState('');
  const [recoverLoading, setRecoverLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Resetear estado "Conectando..." si el usuario pulsa Atrás desde Google (bfcache en móvil)
  useEffect(() => {
    const resetGoogle = () => setGoogleLoading(false);
    const onVis = () => {
      if (document.visibilityState === 'visible') setGoogleLoading(false);
    };
    window.addEventListener('pageshow', resetGoogle);
    window.addEventListener('focus', resetGoogle);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pageshow', resetGoogle);
      window.removeEventListener('focus', resetGoogle);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const [error, setError] = useState<string | null>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isBasket = preferredSport === 'basket';
  const accentBg = isBasket ? 'from-[#f97316] to-[#ea580c]' : 'from-[#10b981] to-[#059669]';
  const accentHex = isBasket ? '#f97316' : '#10b981';

  const toggleFavoriteCourt = (courtId: string) => {
    triggerHaptic('tick');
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

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(recoveryCode);
    } catch {
      const dummy = document.createElement('input');
      dummy.value = recoveryCode;
      document.body.appendChild(dummy);
      dummy.select();
      document.execCommand('copy');
      document.body.removeChild(dummy);
    }
    triggerHaptic('tick');
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleRecoverProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = recoverInput.trim().toUpperCase();
    if (cleaned.length < 6) {
      setError('Introduce un código válido (ej. PACH-7K9M-2B).');
      return;
    }
    setRecoverLoading(true);
    setError(null);
    const cloudProfile = await fetchCloudProfileByCode(cleaned);
    setRecoverLoading(false);

    if (!cloudProfile) {
      setError('No encontramos ningún perfil con ese código. Comprueba las letras o crea uno nuevo.');
      return;
    }
    triggerHaptic('success');
    onComplete(cloudProfile, 'futbol');
  };

  const handleNextStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nick.trim();
    if (trimmed.length < 2) {
      setError('Elige un nick de al menos 2 letras para que te reconozcan en la pista.');
      return;
    }
    setError(null);
    triggerHaptic('tap');
    setStep(2);
  };

  const handleFinish = () => {
    const trimmed = nick.trim() || 'Jugador_Pamplona';
    const newProfile: UserProfile = {
      id: 'user_' + Math.random().toString(36).substring(2, 10),
      nick: trimmed,
      avatarUrl,
      reliabilityScore: 100,
      courtStats: {
        biurdana: 0,
        mendillorri: 0,
        cuatrovientos: 0,
        ermitagana: 0,
      },
      favoriteCourtIds,
      isDeveloper: false,
      recoveryCode,
    };
    upsertCloudProfile(newProfile);
    triggerHaptic('success');
    onComplete(newProfile, preferredSport);
  };

  return (
    <div className="min-h-screen bg-[#080a0d] text-zinc-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#0c0f14] neon-headlight rounded-3xl p-5 sm:p-6 shadow-2xl space-y-5">
        {/* Cabecera fija con Logo Pro + Barra de progreso de 3 pasos estilo Chess.com */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-11 h-11 rounded-2xl bg-[#07090d] border border-white/30 flex items-center justify-center shadow-lg overflow-hidden">
                <PachangLogo className="w-full h-full" />
              </div>
              <div>
                <h1 className="font-display text-lg font-extrabold text-white tracking-tight uppercase m-0 leading-none">
                  Pachang<span style={{ color: accentHex }}>APP</span>
                </h1>
                <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider m-0 mt-0.5">
                  Pamplona Street Sports
                </p>
              </div>
            </div>

            {!isRecoverMode && (
              <span className="text-[11px] font-black text-zinc-400 bg-zinc-900 border border-zinc-800 px-2.5 py-1 rounded-xl">
                Paso {step} / 3
              </span>
            )}
          </div>

          {/* Barra de progreso en 3 bloques */}
          {!isRecoverMode && (
            <div className="grid grid-cols-3 gap-1.5">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className="h-1.5 rounded-full transition-all duration-300"
                  style={{
                    backgroundColor: s <= step ? accentHex : 'rgba(255,255,255,0.08)',
                    boxShadow: s <= step ? `0 0 10px ${accentHex}66` : 'none',
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* ==================== MODO RECUPERAR PERFIL ==================== */}
        {isRecoverMode ? (
          <form onSubmit={handleRecoverProfile} className="space-y-4 animate-tab-enter">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-black text-white m-0">
                Recupera tu perfil
              </h2>
              <p className="text-xs text-zinc-400 m-0">
                Introduce el código que guardaste al crear tu cuenta para recuperar tus puntos y partidos jugados.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-black uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-[#10b981]" />
                Tu código de recuperación
              </label>
              <input
                type="text"
                required
                value={recoverInput}
                onChange={(e) => {
                  setRecoverInput(e.target.value.toUpperCase());
                  setError(null);
                }}
                placeholder="Ej: PACH-7K9M-2B"
                className="w-full px-4 py-3 rounded-2xl bg-zinc-900 border border-zinc-700 text-white font-mono font-black tracking-widest text-center text-sm uppercase focus:outline-none focus:border-[#10b981]"
              />
            </div>

            {error && (
              <p className="text-xs text-rose-400 font-bold bg-rose-500/10 border border-rose-500/30 rounded-xl p-2.5 m-0">
                {error}
              </p>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setIsRecoverMode(false);
                  setError(null);
                }}
                className="w-1/3 py-3 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold cursor-pointer"
              >
                Volver
              </button>
              <button
                type="submit"
                disabled={recoverLoading}
                className="w-2/3 py-3 rounded-2xl bg-gradient-to-r from-[#10b981] to-[#059669] text-black text-xs font-black uppercase tracking-wider shadow-lg cursor-pointer disabled:opacity-60"
              >
                {recoverLoading ? 'Buscando...' : 'Recuperar mis puntos'}
              </button>
            </div>
          </form>
        ) : step === 1 ? (
          /* ==================== PASO 1: IDENTIDAD ==================== */
          <form onSubmit={handleNextStep1} className="space-y-4 animate-tab-enter">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-black text-white m-0">
                ¿Cómo te conocen en la pista?
              </h2>
              <p className="text-xs text-zinc-400 m-0">
                Crea tu ficha de jugador en 15 segundos. Sin contraseñas.
              </p>
            </div>

            {/* Avatar + galería */}
            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-zinc-900/70 border border-zinc-800">
              <div className="relative shrink-0">
                <div
                  className="w-16 h-16 rounded-2xl overflow-hidden bg-zinc-950 border-2 flex items-center justify-center text-3xl"
                  style={{ borderColor: accentHex }}
                >
                  {avatarUrl.length > 4 ? (
                    <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span>{avatarUrl}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute -bottom-1 -right-1 p-1.5 rounded-lg text-black shadow-md cursor-pointer"
                  style={{ backgroundColor: accentHex }}
                  title="Subir foto"
                >
                  <Camera className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoUpload}
                />
              </div>

              <div className="flex-1 min-w-0 space-y-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400 block">
                  Elige emoji o sube foto
                </span>
                <div className="flex flex-wrap gap-1">
                  {DEFAULT_AVATARS.slice(0, 8).map((emo) => (
                    <button
                      key={emo}
                      type="button"
                      onClick={() => {
                        triggerHaptic('tick');
                        setAvatarUrl(emo);
                      }}
                      className={`w-7 h-7 rounded-lg text-sm flex items-center justify-center border cursor-pointer transition ${
                        avatarUrl === emo
                          ? 'bg-zinc-800 border-white scale-110'
                          : 'bg-zinc-950/60 border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      {emo}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Nick */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-black uppercase tracking-wider text-zinc-300 block">
                Tu Nick de jugador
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
                placeholder="Ej: Mikel_10, Dani, Iñigo..."
                className="w-full px-4 py-3 rounded-2xl bg-zinc-900 border border-zinc-700 text-white placeholder-zinc-500 text-sm font-bold focus:outline-none focus:border-[#10b981]"
              />
            </div>

            {error && (
              <p className="text-xs text-rose-400 font-bold bg-rose-500/10 border border-rose-500/30 rounded-xl p-2.5 m-0">
                {error}
              </p>
            )}

            <button
              type="submit"
              className={`w-full py-3.5 rounded-2xl bg-gradient-to-r ${accentBg} text-black font-display font-black text-sm uppercase tracking-wider shadow-xl flex items-center justify-center gap-2 cursor-pointer active:scale-95`}
            >
              <span>Continuar</span>
              <ArrowRight className="w-4 h-4 stroke-[3]" />
            </button>

            {/* Separador */}
            <div className="flex items-center gap-2 text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
              <div className="flex-1 h-px bg-zinc-800" />
              <span>o entra rápido</span>
              <div className="flex-1 h-px bg-zinc-800" />
            </div>

            {/* Botón Continuar con Google */}
            <button
              type="button"
              disabled={googleLoading}
              onClick={async () => {
                triggerHaptic('tap');
                setGoogleLoading(true);
                setError(null);
                const res = await signInWithGoogle();
                if (!res.ok) {
                  setGoogleLoading(false);
                  setError(
                    res.error ||
                      'Google todavía no está activado en Supabase Auth. Usa nick + código de recuperación.'
                  );
                }
              }}
              className="w-full py-2.5 px-4 rounded-2xl bg-white hover:bg-zinc-100 text-zinc-900 font-bold text-xs flex items-center justify-center gap-2.5 shadow-md transition cursor-pointer active:scale-95 disabled:opacity-60"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" xmlns="http://www.w3.org/2000/svg">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              <span>{googleLoading ? 'Conectando con Google...' : 'Continuar con Google'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsRecoverMode(true);
                setError(null);
              }}
              className="w-full py-1.5 text-[11px] font-bold text-zinc-400 hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#10b981]" />
              <span>¿Ya tenías cuenta? Recuperar con mi código</span>
            </button>
          </form>
        ) : step === 2 ? (
          /* ==================== PASO 2: DEPORTE + CANCHA FAVORITA ==================== */
          <div className="space-y-4 animate-tab-enter">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-black text-white m-0">
                Elige tu juego y tu pista
              </h2>
              <p className="text-xs text-zinc-400 m-0">
                Podrás cambiar entre Fútbol y Basket en cualquier momento con un toque.
              </p>
            </div>

            {/* Selector Deporte */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap');
                  setPreferredSport('futbol');
                }}
                className={`p-3.5 rounded-2xl border-2 text-left transition cursor-pointer space-y-1 ${
                  preferredSport === 'futbol'
                    ? 'bg-[#10b981]/15 border-[#10b981] shadow-[0_0_18px_rgba(16,185,129,0.25)]'
                    : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <span className="text-2xl block">⚽</span>
                <span className="text-xs font-black uppercase text-white block">Fútbol Sala</span>
                <span className="text-[10px] text-zinc-400 block">Modo verde</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap');
                  setPreferredSport('basket');
                }}
                className={`p-3.5 rounded-2xl border-2 text-left transition cursor-pointer space-y-1 ${
                  preferredSport === 'basket'
                    ? 'bg-[#f97316]/15 border-[#f97316] shadow-[0_0_18px_rgba(249,115,22,0.25)]'
                    : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <span className="text-2xl block">🏀</span>
                <span className="text-xs font-black uppercase text-white block">Basket 3x3</span>
                <span className="text-[10px] text-zinc-400 block">Modo naranja</span>
              </button>
            </div>

            {/* Canchas favoritas con foto real */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-black uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                Tus canchas favoritas en Pamplona
              </span>
              <div className="grid grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-0.5">
                {courts.map((c) => {
                  const isFav = favoriteCourtIds.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleFavoriteCourt(c.id)}
                      className={`relative rounded-2xl overflow-hidden border-2 text-left transition cursor-pointer ${
                        isFav
                          ? 'border-amber-400 shadow-md'
                          : 'border-zinc-800 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <div className="h-16 w-full relative bg-zinc-900">
                        <img src={c.photoUrl} alt={c.name} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                        {isFav && (
                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-amber-400 text-black flex items-center justify-center">
                            <Star className="w-3 h-3 fill-black" />
                          </span>
                        )}
                        <span className="absolute bottom-1.5 left-2 right-2 text-[11px] font-black text-white truncate">
                          {c.name.replace('Pistas de ', '').replace('Canchas de ', '').replace('Pistas Deportivas ', '')}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-3 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Atrás
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap');
                  setStep(3);
                }}
                className={`flex-1 py-3 rounded-2xl bg-gradient-to-r ${accentBg} text-black font-display font-black text-xs uppercase tracking-wider shadow-xl flex items-center justify-center gap-1.5 cursor-pointer active:scale-95`}
              >
                <span>Último paso</span>
                <ArrowRight className="w-4 h-4 stroke-[3]" />
              </button>
            </div>
          </div>
        ) : (
          /* ==================== PASO 3: CÓDIGO DE RECUPERACIÓN + RESUMEN ==================== */
          <div className="space-y-4 animate-tab-enter">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-black text-white m-0">
                ¡Todo listo, {nick.trim()}!
              </h2>
              <p className="text-xs text-zinc-400 m-0">
                Guarda tu código personal por si cambias de móvil y quieres recuperar tus puntos.
              </p>
            </div>

            {/* Tarjeta de Código de Recuperación */}
            <div className="p-3.5 rounded-2xl bg-zinc-950/90 border border-white/25 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5" style={{ color: accentHex }} />
                  Tu código de recuperación
                </span>
                <span className="text-[9px] font-bold text-zinc-500">Siempre visible en Perfil</span>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex-1 py-2.5 px-3 rounded-xl bg-zinc-900 border border-zinc-800 font-mono text-base font-black tracking-widest text-white text-center select-all">
                  {recoveryCode}
                </div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="px-3 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-black text-white flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#10b981]" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Cómo funciona en 3 mini-tarjetas */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-1">
                <Sparkles className="w-4 h-4 mx-auto" style={{ color: accentHex }} />
                <span className="text-[10px] font-black text-white block leading-tight">
                  Apúntate en 5s
                </span>
                <span className="text-[9px] text-zinc-400 block">Sin registros largos</span>
              </div>

              <div className="p-2.5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-1">
                <MapPin className="w-4 h-4 mx-auto text-sky-400" />
                <span className="text-[10px] font-black text-white block leading-tight">
                  Confirma GPS
                </span>
                <span className="text-[9px] text-zinc-400 block">+10 PTS al llegar</span>
              </div>

              <div className="p-2.5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-1">
                <div className="flex justify-center">
                  <TierIcon tierId="lightning" className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-black text-white block leading-tight">
                  Sube de rango
                </span>
                <span className="text-[9px] text-zinc-400 block">Fuego → Rayo</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 justify-center">
              <ShieldCheck className="w-3.5 h-3.5 text-[#10b981]" />
              <span>Empiezas con 100 PTS base · Cancelar &gt;1h antes es gratis</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-3 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Atrás
              </button>
              <button
                type="button"
                onClick={handleFinish}
                className={`flex-1 py-3.5 rounded-2xl bg-gradient-to-r ${accentBg} hover:brightness-110 text-black font-display font-black text-sm uppercase tracking-wider shadow-xl flex items-center justify-center gap-2 cursor-pointer active:scale-95`}
              >
                <span>¡Entrar a las canchas!</span>
                <ArrowRight className="w-4 h-4 stroke-[3]" />
              </button>
            </div>
          </div>
        )}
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
