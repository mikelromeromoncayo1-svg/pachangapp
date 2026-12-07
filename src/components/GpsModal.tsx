import { useState, useEffect } from 'react';
import type { Court, PlayerRecord } from '../types';
import { calculateDistanceMeters, calculateReliabilityDelta } from '../utils/geo';
import confetti from 'canvas-confetti';
import {
  MapPin,
  CheckCircle2,
  AlertCircle,
  X,
  Navigation,
  Sparkles,
  Flame,
  Award,
  ShieldAlert,
} from 'lucide-react';

interface GpsModalProps {
  isOpen: boolean;
  onClose: () => void;
  player: PlayerRecord;
  court: Court;
  onConfirmSuccess: (playerId: string, pointsDelta: number, courtId: string) => void;
}

export const GpsModal: React.FC<GpsModalProps> = ({
  isOpen,
  onClose,
  player,
  court,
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

    confetti({
      particleCount: 90,
      spread: 75,
      origin: { y: 0.6 },
      colors:
        player.sport === 'basket'
          ? ['#f97316', '#fb923c', '#ffffff']
          : ['#10b981', '#34d399', '#ffffff'],
    });

    onConfirmSuccess(player.id, result.delta, court.id);
  };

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
          <div className="py-6 text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-[var(--accent)]/20 border-2 border-[var(--accent)] text-[var(--accent)] flex items-center justify-center mx-auto text-3xl">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <h3 className="text-lg font-black text-white uppercase tracking-tight m-0">
              ¡Asistencia confirmada en el lugar!
            </h3>

            <p className="text-xs text-zinc-300">
              {pointsSummary.label}
            </p>

            <div
              key={animatedDelta}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-fuchsia-500/20 border-2 border-fuchsia-400/60 text-[#f0abfc] text-sm font-black uppercase shadow-[0_0_20px_rgba(217,70,239,0.35)] animate-score-pop"
            >
              <Flame className="w-4 h-4 fill-[#d946ef] text-[#f0abfc]" />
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
                        ¡Estás dentro de la cancha! (Radio: 250m)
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

            {/* Modo Prueba para probar desde casa */}
            <div className="p-3.5 rounded-2xl bg-zinc-950/60 border border-zinc-800 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-amber-400 uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  Modo de Prueba / Demo
                </span>
                <span className="text-[10px] text-zinc-500">Prueba desde casa</span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-normal m-0">
                Pulsa este botón para validar tu asistencia al momento y comprobar cómo se suman los puntos de fiabilidad y el confetti.
              </p>
              <button
                type="button"
                onClick={() => handleConfirm()}
                className="w-full mt-1.5 py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-black uppercase tracking-wider transition cursor-pointer"
              >
                🚀 Simular que he llegado a {court.name}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
