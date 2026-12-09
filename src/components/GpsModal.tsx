import { useState, useEffect } from 'react';
import type { Court, PlayerRecord } from '../types';
import { calculateDistanceMeters, calculateReliabilityDelta } from '../utils/geo';
import { getReliabilityTier } from '../utils/tiers';
import { triggerHaptic } from '../utils/haptics';
import { TierIcon } from './TierIcon';
import {
  MapPin,
  CheckCircle2,
  AlertCircle,
  X,
  Navigation,
  Sparkles,
  Award,
  ShieldAlert,
} from 'lucide-react';

interface GpsModalProps {
  isOpen: boolean;
  onClose: () => void;
  player: PlayerRecord;
  court: Court;
  isDeveloper?: boolean;
  onConfirmSuccess: (playerId: string, pointsDelta: number, courtId: string) => void;
}

export const GpsModal: React.FC<GpsModalProps> = ({
  isOpen,
  onClose,
  player,
  court,
  isDeveloper = false,
  onConfirmSuccess,
}) => {
  const [loading, setLoading] = useState(true);
  const [distance, setDistance] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isInsideRange, setIsInsideRange] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [pointsSummary, setPointsSummary] = useState<{ delta: number; label: string } | null>(null);
  const [animatedDelta, setAnimatedDelta] = useState(0);

  useEffect(() => {
    if (!confirmed || !pointsSummary) return;
    const target = pointsSummary.delta;
    if (target <= 0) {
      setAnimatedDelta(target);
      return;
    }
    setAnimatedDelta(0);
    let current = 0;
    const timer = window.setInterval(() => {
      current += 1;
      setAnimatedDelta(current);
      if (current >= target) {
        window.clearInterval(timer);
      }
    }, 48);
    return () => window.clearInterval(timer);
  }, [confirmed, pointsSummary]);

  const CHECK_RADIUS_METERS = 150; // radio de 150m calibrado para cubrir la pista y sus bancos/alrededores

  const checkLocation = () => {
    setLoading(true);
    setError(null);

    if (!navigator.geolocation) {
      setError('Tu navegador o dispositivo no soporta geolocalización GPS.');
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLat = position.coords.latitude;
        const userLng = position.coords.longitude;

        const dist = calculateDistanceMeters(
          userLat,
          userLng,
          court.coordinates.lat,
          court.coordinates.lng
        );

        setDistance(dist);
        setIsInsideRange(dist <= CHECK_RADIUS_METERS);
        setLoading(false);
      },
      (err) => {
        console.warn('Geolocation error:', err);
        setError(
          'El navegador bloqueó la solicitud GPS o no se concedieron permisos.'
        );
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  useEffect(() => {
    if (!isOpen) return;
    checkLocation();
  }, [isOpen, court.id]);

  if (!isOpen) return null;

  const handleConfirm = () => {
    const result = calculateReliabilityDelta(
      player.targetTime,
      player.targetDate,
      new Date()
    );

    setPointsSummary(result);
    setConfirmed(true);
    triggerHaptic('success');
    onConfirmSuccess(player.id, result.delta, court.id);
  };

  const prevTier = getReliabilityTier(player.reliabilityScore);
  const nextTier = getReliabilityTier(
    Math.max(0, player.reliabilityScore + (pointsSummary?.delta || 0))
  );
  const rankedUp = Boolean(confirmed && pointsSummary && prevTier.id !== nextTier.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-md p-5 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-[var(--accent)]/10 text-[var(--accent)] border border-[var(--accent)]/30">
              <Navigation className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="text-base font-black text-white uppercase tracking-tight m-0">
                Confirmar Presencia en Cancha
              </h2>
              <p className="text-xs text-zinc-400 m-0">{court.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmed && pointsSummary ? (
          <div className="relative py-6 text-center space-y-3 overflow-hidden">
            {/* Escena fluida adaptada a la categoría actual (Fuego / Morado / Azul / Espacial / Rayo) */}
            <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
              {/* Ondas expansivas con los colores exactos del rango */}
              <span
                className="absolute inset-3 rounded-full border-2 animate-surge-ring"
                style={{ borderColor: nextTier.textColor, animationDelay: '0s' }}
              />
              <span
                className="absolute inset-3 rounded-full border-2 animate-surge-ring"
                style={{ borderColor: nextTier.orbitColor2, animationDelay: '0.45s' }}
              />

              {/* Chispas / estrellas ascendiendo con el color del rango */}
              <span
                className="absolute left-4 bottom-8 w-2 h-2 rounded-full animate-ember-rise"
                style={{ backgroundColor: nextTier.textColor, boxShadow: `0 0 8px ${nextTier.textColor}`, animationDelay: '0.1s' }}
              />
              <span
                className="absolute right-5 bottom-10 w-1.5 h-1.5 rounded-full animate-ember-rise"
                style={{ backgroundColor: nextTier.orbitColor2, boxShadow: `0 0 8px ${nextTier.orbitColor2}`, animationDelay: '0.45s' }}
              />
              <span
                className="absolute left-9 bottom-6 w-1.5 h-1.5 rounded-full animate-ember-rise"
                style={{ backgroundColor: '#ffffff', boxShadow: '0 0 8px #ffffff', animationDelay: '0.75s' }}
              />
              <span
                className="absolute right-8 bottom-6 w-2 h-2 rounded-full animate-ember-rise"
                style={{ backgroundColor: nextTier.textColor, boxShadow: `0 0 8px ${nextTier.textColor}`, animationDelay: '1.05s' }}
              />

              {/* Emblema animado según la categoría */}
              <div
                className="relative z-10 w-24 h-24 rounded-full border-2 border-white/80 flex items-center justify-center animate-flame-surge"
                style={{
                  background: `radial-gradient(circle, ${nextTier.glowRgba} 0%, rgba(9,11,14,0.6) 72%)`,
                  boxShadow: `0 0 30px ${nextTier.glowRgba}`,
                }}
              >
                {nextTier.id === 'lightning' ? (
                  /* MODO RAYO: relámpago eléctrico dorado + arcos de electricidad */
                  <svg viewBox="0 0 64 64" className="w-16 h-16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M10 24L18 28L12 34" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="animate-pulse" />
                    <path d="M54 28L46 32L52 38" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="animate-pulse" />
                    <path
                      d="M36 6L16 36H30L25 58L49 27H34L36 6Z"
                      fill="#fde047"
                      stroke="#ffffff"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    <path d="M34 14L22 33H31L34 14Z" fill="#ffffff" opacity="0.88" />
                  </svg>
                ) : nextTier.id === 'cosmic' ? (
                  /* MODO ESPACIAL: planeta cósmico con anillo orbital y estrellas */
                  <svg viewBox="0 0 64 64" className="w-16 h-16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <ellipse
                      cx="32"
                      cy="33"
                      rx="26"
                      ry="9.5"
                      transform="rotate(-24 32 33)"
                      stroke="#38bdf8"
                      strokeWidth="3"
                    />
                    <circle cx="32" cy="32" r="14" fill="url(#cosmicPlanetGrad)" stroke="#f5d0fe" strokeWidth="1.8" />
                    <circle cx="27" cy="27" r="4" fill="#ffffff" opacity="0.55" />
                    <path d="M49 10L50.5 14L54.5 15.5L50.5 17L49 21L47.5 17L43.5 15.5L47.5 14Z" fill="#ffffff" className="animate-pulse" />
                    <path d="M14 44L15 47L18 48L15 49L14 52L13 49L10 48L13 47Z" fill="#38bdf8" className="animate-pulse" />
                    <defs>
                      <linearGradient id="cosmicPlanetGrad" x1="18" y1="18" x2="46" y2="46" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#e879f9" />
                        <stop offset="55%" stopColor="#7e22ce" />
                        <stop offset="100%" stopColor="#0e7490" />
                      </linearGradient>
                    </defs>
                  </svg>
                ) : (
                  /* FUEGO / FUEGO MORADO / FUEGO AZUL: llamarada fluida con paleta de la categoría */
                  <svg viewBox="0 0 64 64" className="w-16 h-16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <g className="animate-flame-flicker">
                      <path
                        d="M32 7C32 7 48 19 48 35C48 46.5 41 56 32 56C22.5 56 16 48 16 37.5C16 29.5 20.5 22.8 24 19.5C23.8 24 26.2 26.5 28 27.5C27.2 20 29.5 12.5 32 7Z"
                        fill="url(#gpsTierFlameGrad)"
                        stroke="#ffffff"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M32 25C32 25 40 32 40 40.5C40 47 36.5 52 32 52C27.5 52 24.5 47.5 24.5 41.8C24.5 36.2 28.2 30.8 32 25Z"
                        fill={
                          nextTier.id === 'blue_fire'
                            ? '#e0f2fe'
                            : nextTier.id === 'purple_fire'
                            ? '#f5d0fe'
                            : '#fef08a'
                        }
                        opacity="0.94"
                      />
                    </g>
                    <defs>
                      <linearGradient id="gpsTierFlameGrad" x1="32" y1="7" x2="32" y2="56" gradientUnits="userSpaceOnUse">
                        {nextTier.id === 'blue_fire' ? (
                          <>
                            <stop offset="0%" stopColor="#e0f2fe" />
                            <stop offset="45%" stopColor="#38bdf8" />
                            <stop offset="100%" stopColor="#0369a1" />
                          </>
                        ) : nextTier.id === 'purple_fire' ? (
                          <>
                            <stop offset="0%" stopColor="#f5d0fe" />
                            <stop offset="45%" stopColor="#c084fc" />
                            <stop offset="100%" stopColor="#7e22ce" />
                          </>
                        ) : (
                          <>
                            <stop offset="0%" stopColor="#fde047" />
                            <stop offset="45%" stopColor="#f97316" />
                            <stop offset="100%" stopColor="#d946ef" />
                          </>
                        )}
                      </linearGradient>
                    </defs>
                  </svg>
                )}
              </div>
            </div>

            {rankedUp && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/30 text-[10px] font-black uppercase tracking-widest text-white animate-score-pop">
                <TierIcon tierId={nextTier.id} className="w-3.5 h-3.5" />
                <span>¡Subida de rango! · {nextTier.label}</span>
              </div>
            )}

            <h3 className="text-lg font-black text-white uppercase tracking-tight m-0">
              ¡Asistencia confirmada en el lugar!
            </h3>

            <p className="text-xs text-zinc-300">
              {pointsSummary.label}
            </p>

            <div
              key={animatedDelta}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl border-2 text-sm font-black uppercase animate-score-pop ${nextTier.badgeClass}`}
              style={{ color: nextTier.textColor, boxShadow: `0 0 22px ${nextTier.glowRgba}` }}
            >
              <TierIcon tierId={nextTier.id} className="w-4 h-4" />
              <span>
                {animatedDelta > 0 ? `+${animatedDelta}` : animatedDelta} Puntos de Fiabilidad
              </span>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs font-bold block mt-2">
              <Award className="w-4 h-4" />
              <span>+1 Partido jugado en {court.name}</span>
            </div>

            <div className="pt-4">
              <button
                onClick={onClose}
                className="w-full py-2.5 rounded-xl bg-[var(--accent)] hover:brightness-110 text-black font-black text-sm uppercase tracking-wider transition cursor-pointer"
              >
                Genial, a jugar
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Status Card */}
            <div className="p-4 rounded-2xl bg-zinc-950/70 border border-zinc-800 text-center space-y-2">
              <div className="flex items-center justify-center gap-1.5 text-xs text-zinc-400">
                <MapPin className="w-4 h-4 text-[var(--accent)]" />
                <span>Pistas de {court.name} ({court.neighborhood})</span>
              </div>

              {loading ? (
                <div className="py-4 space-y-2">
                  <div className="w-8 h-8 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs text-zinc-400">
                    Calculando tu distancia GPS a la pista...
                  </p>
                </div>
              ) : error ? (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs space-y-2 text-left">
                  <div className="flex items-center gap-1.5 font-bold">
                    <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>¿Por qué no accede al GPS en el móvil?</span>
                  </div>
                  <p className="text-[11px] text-zinc-300 leading-relaxed m-0">
                    Por seguridad, los navegadores de los teléfonos (Chrome / Safari) <strong>bloquean el GPS cuando la web no tiene HTTPS</strong> (y ahora estás en la red local de prueba <code className="text-amber-400">http://192.168...</code>).
                  </p>
                  <p className="text-[11px] text-zinc-400 leading-relaxed m-0">
                    Al subir la web a internet con certificado HTTPS seguro (gratis), el móvil te pedirá permiso y funcionará perfecto. Mientras pruebas en casa, usa el botón de <strong>Simular llegada</strong> de abajo.
                  </p>
                </div>
              ) : distance !== null ? (
                <div className="space-y-1 py-1">
                  <div className="text-2xl font-black text-white">
                    {distance < 1000
                      ? `${distance} metros`
                      : `${(distance / 1000).toFixed(1)} km`}
                  </div>
                  <p className="text-xs text-zinc-400">
                    Distancia actual entre tu dispositivo y la pista
                  </p>

                  <div className="pt-2">
                    {isInsideRange ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold border border-emerald-500/30">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        ¡Estás dentro de la cancha! (Radio: 150m)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 text-xs font-bold border border-amber-500/30">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Estás fuera del radio de la cancha
                      </span>
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Acciones */}
            <div className="space-y-2">
              <button
                disabled={!isInsideRange || loading}
                onClick={() => handleConfirm()}
                className={`w-full py-3 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer ${
                  isInsideRange && !loading
                    ? 'bg-[var(--accent)] text-black shadow-lg active:scale-95'
                    : 'bg-zinc-800 text-zinc-500 cursor-not-allowed border border-zinc-700/50'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                Confirmar Asistencia Presencial (GPS)
              </button>

              <button
                type="button"
                onClick={checkLocation}
                className="w-full py-2 rounded-xl bg-zinc-800/80 hover:bg-zinc-750 text-zinc-300 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5" />
                Reintentar lectura GPS
              </button>
            </div>

            {/* Modo Prueba oculto: solo visible cuando el modo DEV está activado */}
            {isDeveloper && (
              <div className="p-3.5 rounded-2xl bg-zinc-950/60 border border-zinc-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black text-amber-400 uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    Modo DEV · Simulador GPS
                  </span>
                  <span className="text-[10px] text-zinc-500">Solo desarrollador</span>
                </div>
                <p className="text-[11px] text-zinc-400 leading-normal m-0">
                  Pulsa este botón para validar asistencia desde casa y probar la animación y puntos.
                </p>
                <button
                  type="button"
                  onClick={() => handleConfirm()}
                  className="w-full mt-1.5 py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-black uppercase tracking-wider transition cursor-pointer"
                >
                  Simular llegada a {court.name}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
