import React, { useState, useRef, useEffect } from 'react';
import type { UserProfile, Court, ReportItem, PlayerRecord } from '../types';
import { AvatarCropModal } from './AvatarCropModal';
import { TierIcon } from './TierIcon';
import { getReliabilityTier, getPlayedBadgeClass, getNextReliabilityProgress } from '../utils/tiers';
import { signInWithGoogle, signOutGoogle } from '../utils/supabase';
import {
  Camera,
  Award,
  Send,
  CheckCircle2,
  Check,
  Trash2,
  KeyRound,
  Copy,
} from 'lucide-react';

interface ProfileViewProps {
  user: UserProfile;
  courts: Court[];
  players?: PlayerRecord[];
  reports: ReportItem[];
  onUpdateUser: (updated: UserProfile) => void;
  onSendReport: (report: Omit<ReportItem, 'id' | 'createdAt' | 'status'>) => void;
  onResolveReport: (reportId: string) => void;
  onDeleteCourt: (courtId: string) => void;
  onRemovePlayerAvatar?: (nick: string, userId?: string) => void;
  onRecoverByCode?: (code: string) => Promise<boolean>;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  courts,
  players = [],
  reports,
  onUpdateUser,
  onSendReport,
  onResolveReport,
  onDeleteCourt,
  onRemovePlayerAvatar,
  onRecoverByCode,
}) => {
  const [nick, setNick] = useState(user.nick);
  const [isSavedNotice, setIsSavedNotice] = useState(false);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [showRecoverBox, setShowRecoverBox] = useState(false);
  const [recoverCodeInput, setRecoverCodeInput] = useState('');
  const [recoverStatus, setRecoverStatus] = useState<'idle' | 'loading' | 'error' | 'ok'>('idle');
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Resetear botón de Google si el usuario pulsa Atrás en el selector de cuenta (bfcache en móvil)
  useEffect(() => {
    const resetGoogle = () => setGoogleBusy(false);
    const onVis = () => {
      if (document.visibilityState === 'visible') setGoogleBusy(false);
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

  // Formulario de reporte
  const [reportCategory, setReportCategory] = useState<ReportItem['category']>('sugerencia');
  const [reportMessage, setReportMessage] = useState('');
  const [reportSentNotice, setReportSentNotice] = useState(false);

  // Tab del desarrollador
  const [devTab, setDevTab] = useState<'reports' | 'courts' | 'avatars'>('reports');
  const [showDevUnlock, setShowDevUnlock] = useState(false);
  const [devTapCount, setDevTapCount] = useState(0);
  const [devPinInput, setDevPinInput] = useState('');
  const [devPinError, setDevPinError] = useState(false);

  const handleUnlockDev = (e: React.FormEvent) => {
    e.preventDefault();
    if (devPinInput.trim() === '2026') {
      onUpdateUser({ ...user, isDeveloper: true });
      setShowDevUnlock(false);
      setDevPinInput('');
      setDevPinError(false);
    } else {
      setDevPinError(true);
    }
  };

  const customCourts = courts.filter((c) => c.isCustom);

  // Jugadores activos con foto personalizada (para moderación DEV)
  const playersWithPhotos = Array.from(
    new Map(
      players
        .filter((p) => p.avatarUrl && p.avatarUrl.length > 4)
        .map((p) => [p.nick.trim().toLowerCase(), p])
    ).values()
  );

  // Manejar subida de foto de galería / cámara del móvil (abre recortador)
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

  const handleSaveNick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nick.trim()) return;
    const updated = { ...user, nick: nick.trim() };
    onUpdateUser(updated);
    showNotice();
  };

  const showNotice = () => {
    setIsSavedNotice(true);
    setTimeout(() => setIsSavedNotice(false), 2500);
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportMessage.trim()) return;

    onSendReport({
      userId: user.id,
      userNick: user.nick,
      category: reportCategory,
      message: reportMessage.trim(),
    });

    setReportMessage('');
    setReportSentNotice(true);
    setTimeout(() => setReportSentNotice(false), 3000);
  };

  const handleDeleteCourtConfirm = (court: Court) => {
    if (window.confirm(`¿Seguro que deseas rechazar y eliminar la cancha "${court.name}"? Esta acción la borrará del mapa y de la app.`)) {
      onDeleteCourt(court.id);
    }
  };

  const totalPlayed = Object.values(user.courtStats).reduce((a, b) => a + b, 0);
  const tier = getReliabilityTier(user.reliabilityScore);
  const nextProgress = getNextReliabilityProgress(user.reliabilityScore);
  const playedStyle = getPlayedBadgeClass(totalPlayed);

  return (
    <div className="space-y-4 pb-8">
      {/* Tarjeta Principal de Perfil */}
      <div className="p-5 rounded-3xl bg-zinc-900 border border-zinc-800 shadow-xl space-y-4">
        <div className="flex items-center gap-4">
          {/* Avatar con botón de galería */}
          <div className="relative group shrink-0">
            <div className="w-18 h-18 rounded-3xl overflow-hidden bg-zinc-800 border-2 border-[var(--accent)] shadow-xl flex items-center justify-center text-3xl">
              {user.avatarUrl.length > 4 ? (
                <img
                  src={user.avatarUrl}
                  alt={user.nick}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{user.avatarUrl || '⚡'}</span>
              )}
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-1 -right-1 p-2 rounded-xl bg-[var(--accent)] hover:brightness-110 text-black shadow-lg transition active:scale-95 cursor-pointer"
              title="Subir foto de mi galería o cámara"
            >
              <Camera className="w-4 h-4 stroke-[2.5]" />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoUpload}
            />
          </div>

          <div className="flex-1 min-w-0">
            <form onSubmit={handleSaveNick} className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-wider text-zinc-400 block">
                Tu Nick de Jugador
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  value={nick}
                  onChange={(e) => setNick(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white font-black text-sm tracking-wide focus:outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-[var(--accent)] border border-zinc-700 transition cursor-pointer"
                >
                  Guardar
                </button>
              </div>
            </form>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-2 text-[11px] font-black uppercase text-[var(--accent)] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              Cambiar foto desde mi galería
            </button>
          </div>
        </div>

        {isSavedNotice && (
          <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            ¡Perfil actualizado correctamente!
          </div>
        )}

        {/* Puntos y Nivel de Fiabilidad — Tarjetas vivas estilo Balatro */}
        <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-zinc-800/80">
          {/* Tarjeta Fiabilidad viva según categoría (Chispa -> Brasa -> Fuego -> Morado -> Azul -> Espacial -> Rayo) */}
          <div
            className={`profile-balatro-card p-3.5 rounded-2xl border-2 text-center space-y-1 ${tier.cardEffectClass}`}
          >
            {/* Chispas / brasas / estrellas vivas ascendiendo dentro de la tarjeta */}
            <span
              className="pointer-events-none absolute left-3 bottom-2 w-1.5 h-1.5 rounded-full animate-ember-rise opacity-70"
              style={{ backgroundColor: tier.textColor, boxShadow: `0 0 6px ${tier.textColor}`, animationDelay: '0s' }}
            />
            <span
              className="pointer-events-none absolute right-4 bottom-2 w-1.5 h-1.5 rounded-full animate-ember-rise opacity-70"
              style={{ backgroundColor: tier.orbitColor2, boxShadow: `0 0 6px ${tier.orbitColor2}`, animationDelay: '0.7s' }}
            />
            <span
              className="pointer-events-none absolute left-1/2 bottom-1 w-1 h-1 rounded-full bg-white animate-ember-rise opacity-60"
              style={{ animationDelay: '1.2s' }}
            />

            <div className="relative z-10 flex items-center justify-center gap-1 text-[11px] font-black uppercase tracking-wider text-zinc-200">
              <TierIcon tierId={tier.id} className="w-4 h-4" />
              Fiabilidad
            </div>
            <div
              className="relative z-10 text-2xl font-black drop-shadow-sm leading-tight"
              style={{ color: tier.textColor }}
            >
              {user.reliabilityScore} <span className="text-xs">PTS</span>
            </div>
            <span
              className="relative z-10 text-[10px] font-black uppercase tracking-wider block"
              style={{ color: tier.textColor }}
            >
              {tier.label}
            </span>
          </div>

          {/* Tarjeta Partidos Jugados con efecto holográfico Prism / Foil */}
          <div className="profile-balatro-card profile-played-card p-3.5 rounded-2xl border-2 text-center space-y-1">
            <div className="relative z-10 flex items-center justify-center gap-1 text-[11px] font-black uppercase tracking-wider text-zinc-200">
              <Award className="w-4 h-4 animate-pulse" style={{ color: playedStyle.iconColor }} />
              Partidos
            </div>
            <div
              className="relative z-10 text-2xl font-black drop-shadow-sm leading-tight"
              style={{ color: playedStyle.iconColor }}
            >
              {totalPlayed}
            </div>
            <span className="relative z-10 text-[10px] font-black uppercase tracking-wider text-sky-200/90 block">
              {playedStyle.label}
            </span>
          </div>
        </div>

        {/* Barra de progreso hacia el siguiente rango visual */}
        <div className="p-3 rounded-2xl bg-zinc-950/75 border border-zinc-800/90 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-zinc-300 flex items-center gap-1.5 min-w-0 truncate">
              <TierIcon tierId={tier.id} className="w-3.5 h-3.5" />
              {nextProgress.nextTier ? (
                <span className="truncate">
                  Te faltan{' '}
                  <strong style={{ color: nextProgress.nextTier.textColor }}>
                    {nextProgress.pointsNeeded} PTS
                  </strong>{' '}
                  para{' '}
                  <strong style={{ color: nextProgress.nextTier.textColor }}>
                    {nextProgress.nextTier.label}
                  </strong>
                </span>
              ) : (
                <span style={{ color: tier.textColor }} className="font-black">
                  ¡Rango máximo desbloqueado! ({tier.label})
                </span>
              )}
            </span>

            {nextProgress.nextTier && (
              <span className="inline-flex items-center gap-1 shrink-0 text-[10px] font-black text-zinc-400">
                <TierIcon tierId={nextProgress.nextTier.id} className="w-3.5 h-3.5" />
                <span>{nextProgress.nextTier.minPoints}</span>
              </span>
            )}
          </div>

          <div className="h-2 w-full rounded-full bg-zinc-800/90 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700 ease-out"
              style={{
                width: `${nextProgress.progressPct}%`,
                background: nextProgress.nextTier
                  ? `linear-gradient(90deg, ${tier.textColor}, ${nextProgress.nextTier.textColor})`
                  : `linear-gradient(90deg, ${tier.textColor}, #38bdf8)`,
                boxShadow: `0 0 10px ${nextProgress.nextTier ? nextProgress.nextTier.glowRgba : tier.glowRgba}`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Sincronización Google + Código de Recuperación de Perfil y Puntos */}
      <div className="p-4 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-black uppercase tracking-wider text-white m-0 flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5 text-[var(--accent)]" />
            Sincronización y Recuperación
          </h3>
          {onRecoverByCode && (
            <button
              type="button"
              onClick={() => {
                setShowRecoverBox((prev) => !prev);
                setRecoverStatus('idle');
              }}
              className="text-[10px] font-black uppercase text-[var(--accent)] hover:underline cursor-pointer"
            >
              {showRecoverBox ? 'Cerrar' : 'Usar otro código'}
            </button>
          )}
        </div>

        {/* Estado de Google Sign-In */}
        {user.googleEmail ? (
          <div className="p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[10px] font-black uppercase text-emerald-300 block">
                Conectado con Google
              </span>
              <span className="text-[11px] text-zinc-300 truncate block">{user.googleEmail}</span>
            </div>
            <button
              type="button"
              onClick={async () => {
                await signOutGoogle();
                onUpdateUser({ ...user, googleId: undefined, googleEmail: undefined });
              }}
              className="px-2.5 py-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold text-zinc-300 cursor-pointer shrink-0"
            >
              Desvincular
            </button>
          </div>
        ) : (
          <div className="space-y-1.5">
            <button
              type="button"
              disabled={googleBusy}
              onClick={async () => {
                setGoogleBusy(true);
                setGoogleError(null);
                const res = await signInWithGoogle();
                if (!res.ok) {
                  setGoogleBusy(false);
                  setGoogleError(
                    res.error || 'Google Auth todavía no está activado en tu panel de Supabase.'
                  );
                }
              }}
              className="w-full py-2.5 px-3.5 rounded-xl bg-white hover:bg-zinc-100 text-zinc-900 font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition cursor-pointer active:scale-95 disabled:opacity-60"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" xmlns="http://www.w3.org/2000/svg">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              <span>{googleBusy ? 'Conectando...' : 'Vincular con Google (guardar puntos)'}</span>
            </button>
            {googleError && (
              <p className="text-[10px] text-rose-400 font-semibold m-0">{googleError}</p>
            )}
          </div>
        )}

        <p className="text-[11px] text-zinc-400 m-0">
          O guarda tu código personal para recuperar tu perfil sin usar Google:
        </p>

        <div className="flex items-center gap-2">
          <div className="flex-1 py-2 px-3 rounded-xl bg-zinc-950 border border-zinc-800 font-mono text-sm font-black tracking-widest text-white text-center select-all">
            {user.recoveryCode || '—'}
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!user.recoveryCode) return;
              try {
                await navigator.clipboard.writeText(user.recoveryCode);
              } catch {
                const dummy = document.createElement('input');
                dummy.value = user.recoveryCode;
                document.body.appendChild(dummy);
                dummy.select();
                document.execCommand('copy');
                document.body.removeChild(dummy);
              }
              setCopiedCode(true);
              setTimeout(() => setCopiedCode(false), 2500);
            }}
            className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-black text-white flex items-center gap-1 cursor-pointer shrink-0"
          >
            {copiedCode ? (
              <>
                <Check className="w-3.5 h-3.5 text-[var(--accent)]" />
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

        {showRecoverBox && onRecoverByCode && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!recoverCodeInput.trim()) return;
              setRecoverStatus('loading');
              const ok = await onRecoverByCode(recoverCodeInput.trim());
              if (ok) {
                setRecoverStatus('ok');
                setRecoverCodeInput('');
                setTimeout(() => setShowRecoverBox(false), 1800);
              } else {
                setRecoverStatus('error');
              }
            }}
            className="pt-2 border-t border-zinc-800 space-y-2"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={recoverCodeInput}
                onChange={(e) => {
                  setRecoverCodeInput(e.target.value.toUpperCase());
                  setRecoverStatus('idle');
                }}
                placeholder="PACH-XXXX-XX"
                className="flex-1 px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-xs font-mono font-bold text-white uppercase focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="submit"
                disabled={recoverStatus === 'loading'}
                className="px-3 py-2 rounded-xl bg-[var(--accent)] text-black text-xs font-black uppercase cursor-pointer disabled:opacity-50"
              >
                {recoverStatus === 'loading' ? '...' : 'Cargar'}
              </button>
            </div>
            {recoverStatus === 'error' && (
              <p className="text-[11px] text-rose-400 font-bold m-0">
                No se encontró ningún perfil en la nube con ese código.
              </p>
            )}
            {recoverStatus === 'ok' && (
              <p className="text-[11px] text-[#10b981] font-bold m-0">
                ¡Perfil y puntos recuperados correctamente!
              </p>
            )}
          </form>
        )}
      </div>

      {/* Historial de Canchas Jugadas Confirmadas */}
      <div className="p-4 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-2.5">
        <h3 className="text-xs font-black uppercase tracking-wider text-zinc-300 m-0">
          Historial por Cancha en Pamplona
        </h3>

        <div className="space-y-1.5">
          {courts.map((court) => {
            const count = user.courtStats[court.id] || 0;
            return (
              <div
                key={court.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-950/60 border border-zinc-800/80 text-xs"
              >
                <div>
                  <span className="font-bold text-white block">{court.name}</span>
                  <span className="text-[10px] text-zinc-400">{court.neighborhood}</span>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-zinc-800 text-[var(--accent)] font-black text-xs border border-zinc-700">
                  {count} {count === 1 ? 'partido' : 'partidos'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Buzón de Reportes / Sugerencias de Usuarios */}
      <div className="p-4 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-3">
        <div>
          <h3 className="text-xs font-black uppercase tracking-wider text-white m-0 flex items-center gap-1.5">
            <Send className="w-3.5 h-3.5 text-[var(--accent)]" />
            Buzón de Sugerencias y Reportes
          </h3>
          <p className="text-[11px] text-zinc-400 mt-0.5 m-0">
            ¿Falta una cancha? ¿Aro o red rota? Cuéntaselo al desarrollador
          </p>
        </div>

        <form onSubmit={handleSubmitReport} className="space-y-2.5 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setReportCategory('sugerencia')}
              className={`py-1.5 px-2 rounded-xl border font-bold text-[11px] transition cursor-pointer ${
                reportCategory === 'sugerencia'
                  ? 'bg-[var(--accent)] text-black border-[var(--accent)]'
                  : 'bg-zinc-800 text-zinc-400 border-zinc-700'
              }`}
            >
              💡 Sugerir Cancha / Mejora
            </button>
            <button
              type="button"
              onClick={() => setReportCategory('cancha_rota')}
              className={`py-1.5 px-2 rounded-xl border font-bold text-[11px] transition cursor-pointer ${
                reportCategory === 'cancha_rota'
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                  : 'bg-zinc-800 text-zinc-400 border-zinc-700'
              }`}
            >
              ⚠️ Estado de Cancha / Daño
            </button>
          </div>

          <textarea
            required
            rows={3}
            value={reportMessage}
            onChange={(e) => setReportMessage(e.target.value)}
            placeholder="Escribe aquí tu sugerencia o describe el problema..."
            className="w-full px-3 py-2 rounded-xl bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500 text-xs focus:outline-none focus:border-[#10b981] resize-none"
          />

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-[var(--accent)] font-black text-xs uppercase tracking-wider border border-zinc-700 transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            Enviar mensaje al desarrollador
          </button>
        </form>

        {reportSentNotice && (
          <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            ¡Mensaje enviado al buzón del desarrollador!
          </div>
        )}
      </div>

      {/* PANEL EXCLUSIVO DEL DESARROLLADOR */}
      {user.isDeveloper && (
        <div className="p-4 rounded-3xl bg-zinc-950 border-2 border-[var(--accent)]/50 shadow-2xl space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-[var(--accent)] text-black font-black text-xs">
                DEV
              </span>
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-white m-0">
                  Panel de Administrador / Desarrollador
                </h3>
                <p className="text-[10px] text-[var(--accent)] m-0">
                  Solo visible para ti (Mikel)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setDevTab('reports')}
                className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase transition cursor-pointer ${
                  devTab === 'reports'
                    ? 'bg-[var(--accent)] text-black'
                    : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                Reportes ({reports.length})
              </button>
              <button
                type="button"
                onClick={() => setDevTab('courts')}
                className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase transition cursor-pointer ${
                  devTab === 'courts'
                    ? 'bg-[var(--accent)] text-black'
                    : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                Canchas ({customCourts.length})
              </button>
              <button
                type="button"
                onClick={() => setDevTab('avatars')}
                className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase transition cursor-pointer ${
                  devTab === 'avatars'
                    ? 'bg-[var(--accent)] text-black'
                    : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                Fotos ({playersWithPhotos.length})
              </button>
            </div>
          </div>

          {devTab === 'reports' ? (
            <div className="space-y-2">
              {reports.length === 0 ? (
                <p className="text-xs text-zinc-500 text-center py-4 m-0">
                  No hay reportes pendientes en el buzón.
                </p>
              ) : (
                reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-black text-[#10b981] uppercase text-[10px]">
                        {rep.category.replace('_', ' ')} // Por {rep.userNick}
                      </span>
                      <button
                        type="button"
                        onClick={() => onResolveReport(rep.id)}
                        className="p-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-emerald-400 transition"
                        title="Marcar como atendido"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-zinc-200 leading-normal m-0">{rep.message}</p>
                    <span className="text-[9px] text-zinc-500 block">
                      {new Date(rep.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          ) : devTab === 'courts' ? (
            <div className="space-y-2">
              {customCourts.length === 0 ? (
                <p className="text-xs text-zinc-500 text-center py-4 m-0">
                  Ningún usuario ha propuesto canchas nuevas aún.
                </p>
              ) : (
                customCourts.map((c) => (
                  <div
                    key={c.id}
                    className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-xs space-y-2"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="font-bold text-white text-sm block">{c.name}</span>
                        <span className="text-[10px] text-[#10b981] font-black uppercase">
                          {c.neighborhood}
                        </span>
                      </div>

                      {/* Botón de Borrar / Rechazar Cancha */}
                      <button
                        type="button"
                        onClick={() => handleDeleteCourtConfirm(c)}
                        className="px-2.5 py-1 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 transition cursor-pointer"
                        title="Rechazar y eliminar esta cancha"
                      >
                        <Trash2 className="w-3 h-3 text-rose-400" />
                        <span>Rechazar</span>
                      </button>
                    </div>

                    <p className="text-[11px] text-zinc-400 m-0">
                      Coordenadas: {c.coordinates.lat.toFixed(4)}, {c.coordinates.lng.toFixed(4)}
                    </p>
                    <p className="text-[10px] text-zinc-500 m-0">
                      Añadida por: <strong className="text-zinc-400">{c.createdBy || 'Usuario'}</strong>
                    </p>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {playersWithPhotos.length === 0 ? (
                <p className="text-xs text-zinc-500 text-center py-4 m-0">
                  No hay fotos personalizadas activas en este momento.
                </p>
              ) : (
                playersWithPhotos.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800 text-xs flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={p.avatarUrl}
                        alt={p.nick}
                        className="w-10 h-10 rounded-xl object-cover border border-zinc-700 shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="font-bold text-white block truncate">{p.nick}</span>
                        <span className="text-[10px] text-zinc-400">
                          {p.sport === 'basket' ? '🏀 Basket' : '⚽ Fútbol'}
                        </span>
                      </div>
                    </div>
                    {onRemovePlayerAvatar && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`¿Retirar la foto de perfil de "${p.nick}" y sustituirla por un emoji?`)) {
                            onRemovePlayerAvatar(p.nick, p.userId);
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 transition cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3 h-3 text-rose-400" />
                        <span>Retirar</span>
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          <div className="pt-2 border-t border-zinc-800 flex justify-end">
            <button
              type="button"
              onClick={() => onUpdateUser({ ...user, isDeveloper: false })}
              className="text-[10px] font-bold text-zinc-500 hover:text-zinc-300 cursor-pointer"
            >
              Salir del modo DEV
            </button>
          </div>
        </div>
      )}

      {/* Acceso oculto al Modo Desarrollador (5 toques en el pie de página) */}
      {!user.isDeveloper && (
        <div className="pt-2 text-center">
          {!showDevUnlock ? (
            <button
              type="button"
              onClick={() => {
                const next = devTapCount + 1;
                if (next >= 5) {
                  setShowDevUnlock(true);
                  setDevTapCount(0);
                } else {
                  setDevTapCount(next);
                }
              }}
              className="text-[10px] font-medium text-zinc-700 select-none cursor-default bg-transparent border-0"
            >
              PachangAPP · Pamplona
            </button>
          ) : (
            <form onSubmit={handleUnlockDev} className="inline-flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 p-1.5 rounded-xl">
              <input
                type="password"
                value={devPinInput}
                onChange={(e) => {
                  setDevPinInput(e.target.value);
                  setDevPinError(false);
                }}
                placeholder="PIN DEV"
                className="w-24 px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-700 text-xs text-white focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded-lg bg-[var(--accent)] text-black font-black text-[10px] uppercase cursor-pointer"
              >
                Entrar
              </button>
              {devPinError && <span className="text-[10px] text-rose-400 font-bold">Incorrecto</span>}
            </form>
          )}
        </div>
      )}
      <AvatarCropModal
        isOpen={Boolean(cropSrc)}
        imageSrc={cropSrc}
        onClose={() => setCropSrc(null)}
        onCrop={(cropped) => {
          const updated = { ...user, avatarUrl: cropped };
          onUpdateUser(updated);
          showNotice();
          setCropSrc(null);
        }}
      />
    </div>
  );
};
