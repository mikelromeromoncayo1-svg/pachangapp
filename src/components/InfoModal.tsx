import React from 'react';
import { X, Award, MapPin, Clock, ShieldCheck } from 'lucide-react';
import { TierIcon } from './TierIcon';

interface InfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InfoModal: React.FC<InfoModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-[#0c0f14] border border-zinc-800 rounded-3xl w-full max-w-lg p-5 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-[var(--accent)]/10 text-[var(--accent)] border border-[var(--accent)]/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white m-0">
                Reglas de Pachangas
              </h2>
              <p className="text-xs text-zinc-400 m-0">
                Puntos de fiabilidad, asistencias y juego limpio
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3.5 text-xs">
          {/* 1. Puntos de Fiabilidad */}
          <div className="p-3.5 rounded-2xl bg-fuchsia-500/10 border border-fuchsia-500/25 space-y-2">
            <div className="flex items-center gap-2 text-[#e879f9] font-bold text-sm">
              <TierIcon tierId="fire" className="w-4 h-4" />
              ¿Qué son los Puntos de Fiabilidad?
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Miden si cumples tu palabra cuando te apuntas a jugar. Todos empezamos con <strong>100 puntos</strong> base.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-amber-500/20 text-[11px]">
              <div className="bg-zinc-900/80 p-2.5 rounded-xl border border-zinc-800">
                <span className="text-[#10b981] font-bold block">+10 puntos</span>
                <span className="text-zinc-400">Si llegas a tu hora (o antes, hasta +15 min) y confirmas con GPS.</span>
              </div>
              <div className="bg-zinc-900/80 p-2.5 rounded-xl border border-zinc-800">
                <span className="text-amber-400 font-bold block">+5 / +2 puntos</span>
                <span className="text-zinc-400">Si llegas tarde: +5 pts (16–45 min) o +2 pts (46–120 min).</span>
              </div>
              <div className="bg-zinc-900/80 p-2.5 rounded-xl border border-zinc-800">
                <span className="text-zinc-200 font-bold block">0 puntos (Gratis)</span>
                <span className="text-zinc-400">Cancelar avisando con más de 1 hora de antelación.</span>
              </div>
              <div className="bg-zinc-900/80 p-2.5 rounded-xl border border-zinc-800">
                <span className="text-rose-400 font-bold block">-3 puntos</span>
                <span className="text-zinc-400">Cancelar a última hora (menos de 1 hora antes del partido).</span>
              </div>
              <div className="bg-zinc-900/80 p-2.5 rounded-xl border border-rose-500/30 sm:col-span-2">
                <span className="text-rose-400 font-bold block">-5 puntos (No confirmar)</span>
                <span className="text-zinc-400">Si pasan 2 horas desde tu hora marcada sin confirmar con GPS ni cancelar. ¡Siempre compensa más avisar!</span>
              </div>
            </div>

            {/* Escala visual de rangos */}
            <div className="pt-2 border-t border-fuchsia-500/20 space-y-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-zinc-300 block">
                Rangos visuales según tus puntos:
              </span>
              <div className="flex flex-wrap gap-1.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-amber-400/45 tier-badge-spark text-amber-200 text-[10px] font-black">
                  <TierIcon tierId="spark" className="w-3.5 h-3.5" />
                  &lt;80 Chispa
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-orange-400/50 tier-badge-ember text-orange-200 text-[10px] font-black">
                  <TierIcon tierId="ember" className="w-3.5 h-3.5" />
                  80+ Brasa
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-fuchsia-500/45 tier-badge-fire text-[#f0abfc] text-[10px] font-black">
                  <TierIcon tierId="fire" className="w-3.5 h-3.5" />
                  100+ Fuego
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-purple-400/60 tier-badge-purple-fire text-purple-200 text-[10px] font-black">
                  <TierIcon tierId="purple_fire" className="w-3.5 h-3.5" />
                  120+ Fuego Morado
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-sky-400/60 tier-badge-blue-fire text-sky-200 text-[10px] font-black">
                  <TierIcon tierId="blue_fire" className="w-3.5 h-3.5" />
                  150+ Fuego Azul
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-fuchsia-400/60 tier-badge-cosmic text-fuchsia-100 text-[10px] font-black">
                  <TierIcon tierId="cosmic" className="w-3.5 h-3.5" />
                  200+ Espacial
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-amber-300/70 tier-badge-lightning text-amber-100 text-[10px] font-black">
                  <TierIcon tierId="lightning" className="w-3.5 h-3.5" />
                  280+ Modo Rayo
                </span>
              </div>
            </div>
          </div>

          {/* 2. Asistencias en la Cancha */}
          <div className="p-3.5 rounded-2xl bg-[var(--accent)]/10 border border-[var(--accent)]/20 space-y-1.5">
            <div className="flex items-center gap-2 text-[var(--accent)] font-bold text-sm">
              <Award className="w-4 h-4 text-[var(--accent)]" />
              ¿Qué indica "X jugados aquí"?
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Es tu <strong>contador de veteranía local</strong>. Cada vez que confirmas presencialmente con GPS en una pista, sumas +1 asistencia en esa cancha.
            </p>
          </div>

          {/* 3. Confirmación por Ubicación GPS */}
          <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-1.5">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <MapPin className="w-4 h-4 text-[var(--accent)]" />
              ¿Por qué requiere ubicación GPS?
            </div>
            <p className="text-zinc-300 leading-relaxed">
              Para evitar que alguien marque que va desde casa sin ir. El botón <em>"Confirmar en pista"</em> solo se activa si tu móvil está a menos de <strong>150 metros</strong> de la cancha.
            </p>
          </div>

          {/* 4. Caducidad automática */}
          <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-1.5">
            <div className="flex items-center gap-2 text-zinc-200 font-bold text-sm">
              <Clock className="w-4 h-4 text-zinc-400" />
              Limpieza automática (2 horas)
            </div>
            <p className="text-zinc-400 leading-relaxed">
              Pasadas 2 horas desde la hora marcada, tu aviso se limpia automáticamente del tablón para mostrar siempre partidos activos.
            </p>
          </div>
        </div>

        <div className="pt-2">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-[var(--accent)] hover:brightness-110 text-black font-black text-xs uppercase tracking-wider transition cursor-pointer"
          >
            Entendido, volver a las canchas
          </button>
        </div>
      </div>
    </div>
  );
};
