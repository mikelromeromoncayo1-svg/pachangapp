import React, { useState, useRef } from 'react';
import type { UserProfile, Court, ReportItem, PlayerRecord } from '../types';
import { AvatarCropModal } from './AvatarCropModal';
import { TierIcon } from './TierIcon';
import { ProfileProCard } from './ProfileProCard';
import { getReliabilityTier, getPlayedBadgeClass, getNextReliabilityProgress } from '../utils/tiers';
import { useI18n } from '../contexts/I18nContext';
import { triggerHaptic } from '../utils/haptics';
import { sharePlayerCard } from '../utils/shareCard';
import {
  Camera,
  Award,
  CheckCircle2,
  Check,
  Trash2,
  Settings,
  Flame,
  Share2,
  Trophy,
} from 'lucide-react';

interface ProfileViewProps {
  user: UserProfile;
  courts: Court[];
  players?: PlayerRecord[];
  reports: ReportItem[];
  onUpdateUser: (updated: UserProfile) => void;
  onResolveReport: (reportId: string) => void;
  onDeleteCourt: (courtId: string) => void;
  onApproveCourt?: (courtId: string) => void;
  onRemovePlayerAvatar?: (nick: string, userId?: string) => void;
  onOpenSettings: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  courts,
  players = [],
  reports,
  onUpdateUser,
  onResolveReport,
  onDeleteCourt,
  onApproveCourt,
  onRemovePlayerAvatar,
  onOpenSettings,
}) => {
  const { t, lang } = useI18n();
  const [nick, setNick] = useState(user.nick);
  const [isSavedNotice, setIsSavedNotice] = useState(false);
  const [sharingCard, setSharingCard] = useState(false);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleDeleteCourtConfirm = (court: Court) => {
    if (
      window.confirm(
        `¿Seguro que deseas rechazar y eliminar la cancha "${court.name}"? Esta acción la borrará del mapa y de la app.`
      )
    ) {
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
        {/* Cabecera Perfil + Botón Ajustes */}
        <div className="flex items-center justify-between gap-2 -mt-1">
          <span className="text-[11px] font-black uppercase tracking-wider text-zinc-400">
            {t('nav_profile')}
          </span>
          <button
            type="button"
            data-tour="profile-settings"
            onClick={() => {
              triggerHaptic('tap');
              onOpenSettings();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-black text-white transition cursor-pointer active:scale-95"
            title={t('profile_open_settings')}
          >
            <Settings className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>{t('profile_open_settings')}</span>
          </button>
        </div>

        <div className="flex items-center gap-4">
          {/* Avatar interactivo con botón de galería */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="relative group shrink-0 cursor-pointer"
            title={t('profile_change_photo')}
          >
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
              title={t('profile_change_photo')}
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
                {t('profile_nick_label')}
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
                  className="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-[var(--accent)] border border-zinc-700 transition cursor-pointer shrink-0"
                >
                  {t('profile_save')}
                </button>
              </div>
            </form>
          </div>
        </div>

        {isSavedNotice && (
          <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {t('profile_updated')}
          </div>
        )}

        {/* Puntos y Nivel de Fiabilidad — Tarjetas físicas 3D estilo EA FC / Pokémon TCG */}
        <div data-tour="profile-cards" className="grid grid-cols-2 gap-3 pt-2 border-t border-zinc-800/80">
          <ProfileProCard variant="tier" tierId={tier.id}>
            <div className="text-[10px] font-black uppercase tracking-widest text-white/85 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
              {t('profile_reliability')}
            </div>
            <TierIcon tierId={tier.id} className="w-14 h-14 my-0.5" />
            <div
              className="text-2xl font-black drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] leading-none"
              style={{ color: tier.textColor }}
            >
              {user.reliabilityScore} <span className="text-xs">PTS</span>
            </div>
          </ProfileProCard>

          <ProfileProCard variant="matches" matchesCount={totalPlayed}>
            <div className="text-[10px] font-black uppercase tracking-widest text-white/85 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
              {t('profile_matches')}
            </div>
            <div className="w-14 h-14 my-0.5 flex items-center justify-center">
              <Award
                className="w-10 h-10 drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
                style={{ color: playedStyle.iconColor }}
              />
            </div>
            <div
              className="text-2xl font-black drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] leading-none"
              style={{ color: playedStyle.iconColor }}
            >
              {totalPlayed}
            </div>
          </ProfileProCard>
        </div>

        {/* Barra de progreso hacia el siguiente escudo */}
        <div className="p-3 rounded-2xl bg-zinc-950/75 border border-zinc-800/90 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-zinc-300 flex items-center gap-1.5 min-w-0 truncate">
              <TierIcon tierId={tier.id} className="w-5 h-5" />
              {nextProgress.nextTier ? (
                <span className="truncate">
                  {t('profile_pts_needed_prefix')}{' '}
                  <strong style={{ color: nextProgress.nextTier.textColor }}>
                    {nextProgress.pointsNeeded} PTS
                  </strong>
                </span>
              ) : (
                <span style={{ color: tier.textColor }} className="font-black">
                  {t('profile_max_rank')}
                </span>
              )}
            </span>

            {nextProgress.nextTier && (
              <span className="inline-flex items-center gap-1 shrink-0 text-[10px] font-black text-zinc-300">
                <TierIcon tierId={nextProgress.nextTier.id} className="w-5 h-5" />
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

        {/* Racha semanal (#35) + Botón Compartir Carta Coleccionable (#19) */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="px-3 py-2.5 rounded-2xl bg-zinc-950/75 border border-zinc-800/90 flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-orange-500/15 border border-orange-500/35 flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4 text-orange-400" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-black text-white leading-tight">
                {user.weeklyStreak || 0}{' '}
                {lang === 'en'
                  ? (user.weeklyStreak || 0) === 1
                    ? 'week'
                    : 'weeks'
                  : (user.weeklyStreak || 0) === 1
                  ? 'semana'
                  : 'semanas'}
              </div>
              <div className="text-[10px] text-zinc-400 truncate">
                {lang === 'en' ? 'Weekly streak' : 'Racha activa'}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={sharingCard}
            onClick={async () => {
              setSharingCard(true);
              triggerHaptic('tap');
              await sharePlayerCard(user);
              setSharingCard(false);
            }}
            className="px-3 py-2.5 rounded-2xl bg-[var(--accent)]/15 hover:bg-[var(--accent)]/25 border border-[var(--accent)]/40 flex items-center justify-center gap-1.5 text-xs font-black text-[var(--accent)] uppercase tracking-wider transition active:scale-95 cursor-pointer disabled:opacity-50"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {sharingCard
                ? '...'
                : lang === 'en'
                ? 'Share Card'
                : 'Mi Carta'}
            </span>
          </button>
        </div>
      </div>

      {/* Vitrina de Logros / Medallas (#37) */}
      {(() => {
        const hasApprovedCourt = courts.some(
          (c) =>
            c.isCustom &&
            c.approvalStatus !== 'pending' &&
            ((c.createdByUserId && c.createdByUserId === user.id) ||
              (c.createdBy && c.createdBy.trim().toLowerCase() === user.nick.trim().toLowerCase()))
        );
        const achievements = [
          {
            id: 'debut',
            icon: '👟',
            title: lang === 'en' ? 'First Game' : 'Debutante',
            desc: '1+ GPS',
            unlocked: totalPlayed >= 1,
          },
          {
            id: 'streak',
            icon: '🔥',
            title: lang === 'en' ? 'Streak' : 'Constancia',
            desc: lang === 'en' ? '2+ wks' : '2+ sems',
            unlocked: (user.weeklyStreak || 0) >= 2,
          },
          {
            id: 'veteran',
            icon: '🏅',
            title: lang === 'en' ? 'Regular' : 'Habitual',
            desc: '5+ GPS',
            unlocked: totalPlayed >= 5,
          },
          {
            id: 'gold',
            icon: '👑',
            title: lang === 'en' ? 'Gold+' : 'Oro+',
            desc: '120+ PTS',
            unlocked: user.reliabilityScore >= 120,
          },
          {
            id: 'creator',
            icon: '📍',
            title: lang === 'en' ? 'Builder' : 'Creador',
            desc: lang === 'en' ? '1 court' : '1 pista',
            unlocked: hasApprovedCourt,
          },
          {
            id: 'squad',
            icon: '🤝',
            title: lang === 'en' ? 'Squad' : 'Embajador',
            desc: lang === 'en' ? '2+ friends' : '2+ colegas',
            unlocked: (user.followingNicks?.length || 0) >= 2,
          },
        ];
        const unlockedCount = achievements.filter((a) => a.unlocked).length;

        return (
          <div className="p-4 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-zinc-300 m-0 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                {lang === 'en' ? 'Achievements' : 'Logros'}
              </h3>
              <span className="text-[10px] font-black text-[var(--accent)]">
                {unlockedCount}/{achievements.length}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {achievements.map((ach) => (
                <div
                  key={ach.id}
                  className={`p-2.5 rounded-2xl border text-center transition ${
                    ach.unlocked
                      ? 'bg-zinc-950/90 border-[var(--accent)]/45 shadow-sm'
                      : 'bg-zinc-950/40 border-zinc-800/70 opacity-45 grayscale'
                  }`}
                >
                  <div className="text-xl leading-none">{ach.icon}</div>
                  <div className="text-[10px] font-black text-white mt-1.5 truncate">
                    {ach.title}
                  </div>
                  <div className="text-[9px] font-bold text-zinc-400 truncate">
                    {ach.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Historial de Canchas Jugadas Confirmadas */}
      <div className="p-4 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-2.5">
        <h3 className="text-xs font-black uppercase tracking-wider text-zinc-300 m-0">
          {t('profile_history_title')}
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
                  {count} {count === 1 ? t('profile_match_singular') : t('profile_match_plural')}
                </span>
              </div>
            );
          })}
        </div>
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
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-white text-sm">{c.name}</span>
                          {c.approvalStatus === 'pending' && (
                            <span className="px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] font-black uppercase">
                              Pendiente
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-[#10b981] font-black uppercase">
                          {c.neighborhood}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {c.approvalStatus === 'pending' && onApproveCourt && (
                          <button
                            type="button"
                            onClick={() => onApproveCourt(c.id)}
                            className="px-2.5 py-1 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 transition cursor-pointer"
                            title="Aprobar y hacer pública esta cancha"
                          >
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span>Aprobar</span>
                          </button>
                        )}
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
                          if (
                            window.confirm(
                              `¿Retirar la foto de perfil de "${p.nick}" y sustituirla por un emoji?`
                            )
                          ) {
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
            <form
              onSubmit={handleUnlockDev}
              className="inline-flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 p-1.5 rounded-xl"
            >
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
