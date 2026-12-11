import React from 'react';
import type { ReliabilityTierId } from '../utils/tiers';

interface TierIconProps {
  tierId: ReliabilityTierId;
  className?: string;
}

const SHIELD_FILES: Record<ReliabilityTierId, { file: string; alt: string; glow: string }> = {
  spark: {
    file: 'shields/iron.png',
    alt: 'Hierro',
    glow: 'drop-shadow(0 0 4px rgba(148,163,184,0.45))',
  },
  ember: {
    file: 'shields/bronze.png',
    alt: 'Bronce',
    glow: 'drop-shadow(0 0 5px rgba(251,146,60,0.5))',
  },
  fire: {
    file: 'shields/silver.png',
    alt: 'Plata',
    glow: 'drop-shadow(0 0 6px rgba(226,232,240,0.55))',
  },
  purple_fire: {
    file: 'shields/gold.png',
    alt: 'Oro',
    glow: 'drop-shadow(0 0 7px rgba(250,204,21,0.6))',
  },
  blue_fire: {
    file: 'shields/platinum.png',
    alt: 'Platino',
    glow: 'drop-shadow(0 0 7px rgba(56,189,248,0.65))',
  },
  cosmic: {
    file: 'shields/obsidian.png',
    alt: 'Obsidiana',
    glow: 'drop-shadow(0 0 8px rgba(192,132,252,0.7))',
  },
  lightning: {
    file: 'shields/diamond.png',
    alt: 'Diamante',
    glow: 'drop-shadow(0 0 9px rgba(103,232,249,0.78))',
  },
};

/**
 * Escudos medievales/futbolísticos metálicos por rango de PachangAPP:
 * Hierro -> Bronce -> Plata -> Oro -> Platino -> Obsidiana -> Diamante
 */
export const TierIcon: React.FC<TierIconProps> = ({ tierId, className = 'w-4 h-4' }) => {
  const info = SHIELD_FILES[tierId] || SHIELD_FILES.fire;
  const base = import.meta.env.BASE_URL || './';
  const src = `${base}${info.file}`;

  return (
    <img
      src={src}
      alt={info.alt}
      loading="lazy"
      decoding="async"
      className={`${className} shrink-0 object-contain select-none pointer-events-none`}
      style={{ filter: info.glow }}
    />
  );
};
