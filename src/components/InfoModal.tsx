import React from 'react';
import { X, Flame, Award, MapPin, Clock, ShieldCheck } from 'lucide-react';

interface InfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InfoModal: React.FC<InfoModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg p-5 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white m-0">
                Reglas de Pachangas
              </h2>
              <p className="text-xs text-slate-400 m-0">
                Puntos de fiabilidad, asistencias y juego limpio
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-xs">
          {/* 1. Puntos de Fiabilidad */}
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-1.5">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
              <Flame className="w-4 h-4 fill-amber-400 text-amber-400" />
              ¿Qué son los Puntos de Fiabilidad?
            </div>
            <p className="text-slate-300 leading-relaxed">
              Miden si cumples tu palabra cuando dices que vas a jugar. Todos empezamos con <strong>100 puntos</strong> base.
            </p>
            <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-amber-500/20 text-[11px]">
              <div className="bg-slate-900/60 p-2 rounded-xl">
                <span className="text-emerald-400 font-bold block">+10 puntos</span>
                <span className="text-slate-400">Si llegas puntual a tu hora y confirmas con GPS.</span>
              </div>
              <div className="bg-slate-900/60 p-2 rounded-xl">
                <span className="text-rose-400 font-bold block">-15 puntos</span>
                <span className="text-slate-400">Si dices que vas y pasan 2 horas sin que confirmes en la pista.</span>
              </div>
            </div>
          </div>

          {/* 2. Asistencias en la Cancha */}
          <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 space-y-1.5">
            <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm">
              <Award className="w-4 h-4 text-cyan-400" />
              ¿Qué indica "X jugados aquí"?
            </div>
            <p className="text-slate-300 leading-relaxed">
              Es el <strong>contador de veteranía local</strong>. Cada vez que confirmas presencialmente con GPS en Biurdana, Mendillorri o Cuatrovientos, ganas +1 asistencia en esa cancha concreta.
            </p>
            <p className="text-cyan-400/90 font-medium text-[11px]">
              ¡Sirve para que los demás sepan al instante si eres un habitual de la pista o si estás de estreno!
            </p>
          </div>

          {/* 3. Confirmación por Ubicación GPS */}
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-1.5">
            <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
              <MapPin className="w-4 h-4 text-emerald-400" />
              ¿Por qué requiere ubicación GPS?
            </div>
            <p className="text-slate-300 leading-relaxed">
              Para evitar el troleo de gente que marca que va a jugar desde su casa sin intención de ir. El botón de <em>"Confirmar en el lugar"</em> solo se desbloquea si tu móvil detecta que estás a menos de 200 metros de la cancha.
            </p>
          </div>

          {/* 4. Caducidad a las 2 horas */}
          <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-1.5">
            <div className="flex items-center gap-2 text-slate-200 font-bold text-sm">
              <Clock className="w-4 h-4 text-slate-400" />
              Limpieza automática (2 horas)
            </div>
            <p className="text-slate-400 leading-relaxed">
              Pasadas 2 horas de la hora que indicaste, tu aviso se borra automáticamente del tablón para que nunca haya datos viejos y la gente solo vea quién está jugando hoy.
            </p>
          </div>
        </div>

        <div className="pt-2">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition cursor-pointer"
          >
            Entendido, volver a las canchas
          </button>
        </div>
      </div>
    </div>
  );
};
