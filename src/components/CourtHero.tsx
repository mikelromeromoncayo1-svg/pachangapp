import React, { useState } from 'react';
import type { Court, SportType } from '../types';
import { MapPin, Navigation, Star, Share2, Check, Flag, X } from 'lucide-react';

interface CourtHeroProps {
  court: Court;
  sportMode: SportType;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onReportCourt?: (court: Court, reason: string) => void;
  embedded?: boolean;
}

const REPORT_COOLDOWN_MS = 60 * 60 * 1000; // 1 hora entre reportes por cancha
const REPORT_STORAGE_KEY = 'pachangapp_reported_courts_v1';
const REPORT_PRESETS_BY_SPORT: Record<SportType, string[]> = {
  futbol: [
    '🔦 Foco apagado / sin luz',
    '🥅 Portería o red rota',
    '📍 Ubicación o foto incorrecta',
  ],
  basket: [
    '🔦 Foco apagado / sin luz',
    '🏀 Aro o tablero roto',
    '📍 Ubicación o foto incorrecta',
  ],
};

function isCourtRecentlyReported(courtId: string): boolean {
  try {
    const raw = localStorage.getItem(REPORT_STORAGE_KEY);
    if (!raw) return false;
    const map: Record<string, number> = JSON.parse(raw);
    const ts = map[courtId];
    return typeof ts === 'number' && Date.now() - ts < REPORT_COOLDOWN_MS;
  } catch {
    return false;
  }
}

function markCourtReported(courtId: string): void {
  try {
    const raw = localStorage.getItem(REPORT_STORAGE_KEY);
    const map: Record<string, number> = raw ? JSON.parse(raw) : {};
    map[courtId] = Date.now();
    localStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(map));
  } catch {}
}

export const CourtHero: React.FC<CourtHeroProps> = ({
  court,
  sportMode,
  isFavorite,
  onToggleFavorite,
  onReportCourt,
  embedded = false,
}) => {
  const reportPresets = REPORT_PRESETS_BY_SPORT[sportMode];
  const [copied, setCopied] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState(reportPresets[0]);
  const [reportExtra, setReportExtra] = useState('');
  const [reportedMap, setReportedMap] = useState<Record<string, boolean>>({});

  const alreadyReported = Boolean(reportedMap[court.id]) || isCourtRecentlyReported(court.id);

  const handleOpenReport = () => {
    if (!onReportCourt || alreadyReported) return;
    setReportReason(reportPresets[0]);
    setReportExtra('');
    setIsReportModalOpen(true);
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onReportCourt || alreadyReported) return;
    const detail = reportExtra.trim() ? `${reportReason} — ${reportExtra.trim()}` : reportReason;
    onReportCourt(court, detail);
    markCourtReported(court.id);
    setReportedMap((prev) => ({ ...prev, [court.id]: true }));
    setIsReportModalOpen(false);
  };

  const handleShare = async () => {
    try {
      const shareUrl = `${window.location.origin}${window.location.pathname}?court=${court.id}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const dummy = document.createElement('input');
      dummy.value = `${window.location.origin}${window.location.pathname}?court=${court.id}`;
      document.body.appendChild(dummy);
      dummy.select();
      document.execCommand('copy');
      document.body.removeChild(dummy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div
      className={
        embedded
          ? 'overflow-hidden bg-[#0c0f14]'
          : 'rounded-3xl overflow-hidden bg-[#0c0f14] border border-zinc-800/70 shadow-xl'
      }
    >
      {/* Foto limpia y despejada (sin botones tapando la parte superior) */}
      <div className="court-hero-photo relative h-48 sm:h-56 w-full overflow-hidden">
        <img
          src={court.photoUrl}
          alt={court.name}
          className="w-full h-full object-cover brightness-[0.9] contrast-[1.05] transition-transform duration-700 hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

        {/* Badge minimalista de barrio */}
        <div className="absolute top-3.5 left-3.5">
          <span className="px-3 py-1 rounded-full bg-black/75 backdrop-blur-md text-[10px] font-black uppercase tracking-wider text-[var(--accent)] flex items-center gap-1.5 shadow-md">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] animate-pulse" />
            {court.neighborhood}
          </span>
        </div>

        {/* Título y dirección limpios sobre el gradiente inferior */}
        <div className="absolute bottom-3.5 left-4 right-4 space-y-1">
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-tight m-0 drop-shadow-md">
            {court.name}
          </h2>
          <p className="text-xs text-zinc-300 font-medium flex items-center gap-1.5 truncate m-0">
            <MapPin className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
            {court.address}
          </p>
        </div>
      </div>

      {/* Barra de acciones limpia y espaciada */}
      <div className="p-3 bg-[#0f1318] space-y-2.5">
        <div className="flex items-center gap-2">
          {/* Primario: Cómo llegar */}
          <a
            href={court.mapsDirectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-2 px-3 rounded-2xl bg-[var(--accent)] hover:brightness-110 text-black text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm"
            title="Abrir ubicación exacta en Google Maps"
          >
            <Navigation className="w-3.5 h-3.5 fill-black" />
            <span>Cómo llegar</span>
          </a>

          {/* Compartir */}
          <button
            type="button"
            onClick={handleShare}
            className={`py-2 px-3 rounded-2xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              copied
                ? 'bg-[var(--accent)]/20 border-[var(--accent)] text-[var(--accent)]'
                : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white'
            }`}
            title="Copiar enlace directo de esta cancha"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5 text-[var(--accent)]" />}
            <span className="hidden sm:inline">{copied ? '¡Copiado!' : 'Compartir'}</span>
          </button>

          {/* Favorita */}
          <button
            type="button"
            onClick={onToggleFavorite}
            className={`py-2 px-3 rounded-2xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              isFavorite
                ? 'bg-amber-400 text-black border-amber-300 font-black'
                : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white'
            }`}
            title={isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
          >
            <Star className={`w-3.5 h-3.5 ${isFavorite ? 'fill-black text-black' : ''}`} />
            <span className="hidden sm:inline">{isFavorite ? 'Favorita' : 'Guardar'}</span>
          </button>

          {/* Reportar incidencia en la pista */}
          {onReportCourt && (
            <button
              type="button"
              disabled={alreadyReported}
              onClick={handleOpenReport}
              className={`py-2 px-3 rounded-2xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:cursor-default ${
                alreadyReported
                  ? 'bg-[var(--accent)]/15 border-[var(--accent)]/50 text-[var(--accent)]'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-rose-400 hover:border-rose-500/40'
              }`}
              title={
                alreadyReported
                  ? 'Ya has enviado un aviso para esta pista recientemente'
                  : 'Avisar de un desperfecto o dato erróneo en esta pista'
              }
            >
              {alreadyReported ? (
                <Check className="w-3.5 h-3.5 text-[var(--accent)]" />
              ) : (
                <Flag className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">{alreadyReported ? 'Enviado' : 'Reportar'}</span>
            </button>
          )}
        </div>

        {/* Detalles minimalistas en una línea */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-zinc-400">
          <div className="flex items-center gap-2 font-semibold">
            <span className="text-[var(--accent)] font-extrabold">
              {sportMode === 'basket' ? '🏀 Basket 3x3' : '⚽ Fútbol Sala'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span>{court.surface}</span>
            <span>·</span>
            <span>{court.lighting ? '💡 Con focos' : 'Sin focos'}</span>
          </div>
        </div>
      </div>

      {/* Modal de confirmación para reportar incidencia en la pista */}
      {isReportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#0c0f14] border border-zinc-800 rounded-3xl w-full max-w-sm p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2.5 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <Flag className="w-4 h-4 text-rose-400" />
                <h3 className="text-sm font-black uppercase tracking-wider text-white m-0">
                  Reportar problema
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsReportModalOpen(false)}
                className="p-1 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-400 m-0 leading-relaxed">
              Este aviso llega al administrador para revisar <strong className="text-zinc-200">{court.name}</strong>.
            </p>

            <form onSubmit={handleSubmitReport} className="space-y-3">
              <div className="space-y-1.5">
                {reportPresets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setReportReason(preset)}
                    className={`w-full text-left px-3 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      reportReason === preset
                        ? 'bg-rose-500/15 border-rose-500/50 text-rose-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <input
                type="text"
                maxLength={120}
                value={reportExtra}
                onChange={(e) => setReportExtra(e.target.value)}
                placeholder={
                  sportMode === 'basket'
                    ? 'Detalle opcional (ej: falta red en la canasta)...'
                    : 'Detalle opcional (ej: falta red en portería)...'
                }
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[var(--accent)]"
              />

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsReportModalOpen(false)}
                  className="w-1/2 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
                >
                  Enviar aviso
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
