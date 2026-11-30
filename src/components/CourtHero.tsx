import React, { useState } from 'react';
import type { Court } from '../types';
import { MapPin, Navigation, Star, Share2, Check, Flag } from 'lucide-react';

interface CourtHeroProps {
  court: Court;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onReportCourt?: (court: Court) => void;
}

export const CourtHero: React.FC<CourtHeroProps> = ({
  court,
  isFavorite,
  onToggleFavorite,
  onReportCourt,
}) => {
  const [copied, setCopied] = useState(false);
  const [reported, setReported] = useState(false);

  const handleReport = () => {
    if (!onReportCourt || reported) return;
    onReportCourt(court);
    setReported(true);
    setTimeout(() => setReported(false), 3000);
  };

  const handleShare = async () => {
    try {
      const shareUrl = `${window.location.origin}${window.location.pathname}?court=${court.id}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback para navegadores antiguos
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
    <div className="relative rounded-3xl overflow-hidden border border-zinc-800 bg-[#0c0f14] shadow-2xl">
      {/* Background Court Photo with athletic gradient overlay */}
      <div className="court-hero-photo relative h-48 sm:h-56 w-full overflow-hidden">
        <img
          src={court.photoUrl}
          alt={court.name}
          className="w-full h-full object-cover brightness-[0.85] contrast-[1.1] scale-105 transition-transform duration-700 hover:scale-100"
        />
        {/* Gradients blending into elegant dark green and carbon */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#090b0e] via-[#090b0e]/60 to-black/30" />

        {/* Top Floating Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
          <span className="px-3 py-1 rounded-xl bg-black/80 backdrop-blur-md text-[11px] font-black uppercase tracking-wider text-[#10b981] border border-[#10b981]/40 flex items-center gap-1.5 shadow-lg">
            <span className="w-2 h-2 rounded-full bg-[#10b981] animate-ping" />
            {court.neighborhood}
          </span>

          <div className="flex items-center gap-1.5">
            {/* Botón Compartir Cancha */}
            <button
              type="button"
              onClick={handleShare}
              className={`px-2.5 py-1.5 rounded-xl backdrop-blur-md border transition cursor-pointer flex items-center gap-1.5 text-xs font-bold active:scale-95 ${
                copied
                  ? 'bg-[#10b981] text-black border-emerald-400 shadow-md font-black'
                  : 'bg-black/70 text-zinc-300 border-zinc-700 hover:bg-black/90 hover:text-white'
              }`}
              title="Copiar enlace directo de esta cancha para compartir"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-black stroke-[3]" />
                  <span className="text-[10px] uppercase font-black">¡Copiado!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-[#10b981]" />
                  <span className="text-[10px] uppercase font-black">Compartir</span>
                </>
              )}
            </button>

            {/* Botón Favorito */}
            <button
              type="button"
              onClick={onToggleFavorite}
              className={`px-2.5 py-1.5 rounded-xl backdrop-blur-md border transition cursor-pointer flex items-center gap-1.5 text-xs font-bold active:scale-95 ${
                isFavorite
                  ? 'bg-amber-400 text-black border-amber-300 shadow-md'
                  : 'bg-black/70 text-zinc-300 border-zinc-700 hover:bg-black/90 hover:text-white'
              }`}
              title={isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  isFavorite ? 'fill-black text-black' : 'text-zinc-400'
                }`}
              />
              <span className="text-[10px] uppercase font-black">
                {isFavorite ? 'Favorita' : 'Guardar'}
              </span>
            </button>

            {/* Botón Google Maps */}
            <a
              href={court.mapsDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl bg-[#10b981] hover:bg-emerald-400 text-black text-xs font-black uppercase tracking-wider transition flex items-center gap-1.5 shadow-lg active:scale-95"
              title="Abrir ubicación exacta en Google Maps"
            >
              <Navigation className="w-3.5 h-3.5 fill-black" />
              <span>Cómo llegar</span>
            </a>
          </div>
        </div>

        {/* Bottom Hero Info */}
        <div className="absolute bottom-3 left-3 right-3 space-y-1">
          <h2 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight m-0 drop-shadow-md">
            {court.name}
          </h2>
          <p className="text-xs text-zinc-300 font-medium flex items-center gap-1.5 truncate">
            <MapPin className="w-3.5 h-3.5 text-[#10b981] shrink-0" />
            {court.address}
          </p>
        </div>
      </div>

      {/* Details bar */}
      <div className="p-3 bg-[#0f1318] border-t border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          {court.sports.map((sport) => (
            <span
              key={sport}
              className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200 text-[11px] font-bold"
            >
              {sport === 'futbol' ? '⚽ Fútbol Sala' : '🏀 Basket 3x3'}
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2 text-[11px] text-zinc-400 font-medium">
          <span>{court.surface}</span>
          <span>•</span>
          <span>{court.lighting ? '💡 Iluminación nocturna' : 'Sin focos'}</span>
          {onReportCourt && (
            <button
              type="button"
              onClick={handleReport}
              className={`ml-1 px-2 py-0.5 rounded-lg border text-[10px] font-bold transition cursor-pointer flex items-center gap-1 ${
                reported
                  ? 'bg-emerald-950/60 border-[#10b981]/50 text-[#10b981]'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-amber-400 hover:border-amber-500/40'
              }`}
              title="Avisar de desperfectos o datos erróneos en esta pista"
            >
              <Flag className="w-2.5 h-2.5" />
              <span>{reported ? 'Enviado' : 'Reportar'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
