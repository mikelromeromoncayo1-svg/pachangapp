import React from 'react';
import type { PlayerRecord, Court } from '../types';
import { X, ArrowRight, Sparkles } from 'lucide-react';

interface ReplaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingCommitment: PlayerRecord;
  existingCourt: Court;
  newCourt: Court;
  newTime: string;
  onConfirmReplace: () => void;
}

export const ReplaceModal: React.FC<ReplaceModalProps> = ({
  isOpen,
  onClose,
  existingCommitment,
  existingCourt,
  newCourt,
  newTime,
  onConfirmReplace,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-md p-5 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div>
            <h2 className="text-base font-black text-white uppercase tracking-tight m-0">
              Cambiar de cancha
            </h2>
            <p className="text-xs text-[var(--accent)] font-bold uppercase tracking-wider m-0">
              1 solo compromiso activo por día
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <p className="text-xs text-zinc-300 leading-relaxed">
            Ya tienes un compromiso activo para hoy. Si te cambias a esta nueva pista, sustituiremos el anterior automáticamente.
          </p>

          {/* Comparativa */}
          <div className="p-3 rounded-2xl bg-zinc-950/70 border border-zinc-800 space-y-2 text-xs">
            <div className="flex items-center justify-between text-zinc-400">
              <span>Compromiso actual:</span>
              <span className="font-bold text-white line-through opacity-70">
                {existingCourt.name} ({existingCommitment.targetTime})
              </span>
            </div>

            <div className="flex items-center justify-center text-zinc-500 py-0.5">
              <ArrowRight className="w-4 h-4 text-[var(--accent)]" />
            </div>

            <div className="flex items-center justify-between text-white font-black">
              <span className="text-[var(--accent)]">Nuevo destino:</span>
              <span className="text-sm text-[var(--accent)]">
                {newCourt.name} ({newTime})
              </span>
            </div>
          </div>

          {/* Aviso 0 puntos */}
          <div className="p-3 rounded-xl bg-[var(--accent)]/10 border border-[var(--accent)]/20 text-[11px] text-zinc-300 flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
            <span>
              <strong>¡Tranquilo! No pierdes puntos de fiabilidad (0 pts).</strong> Al sustituir un compromiso por otro se entiende que sigues con ganas de jugar en otra cancha.
            </span>
          </div>
        </div>

        {/* Botones */}
        <div className="flex items-center gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="w-1/3 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold transition cursor-pointer"
          >
            Mantener anterior
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirmReplace();
              onClose();
            }}
            className="w-2/3 py-2.5 rounded-xl bg-[var(--accent)] hover:brightness-110 text-black text-xs font-black uppercase tracking-wider transition cursor-pointer shadow-lg active:scale-95"
          >
            Sí, moverme a esta cancha
          </button>
        </div>
      </div>
    </div>
  );
};
