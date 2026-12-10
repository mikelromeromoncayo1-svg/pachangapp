export type ReliabilityTierId =
  | 'spark'
  | 'ember'
  | 'fire'
  | 'purple_fire'
  | 'blue_fire'
  | 'cosmic'
  | 'lightning';

export interface ReliabilityTier {
  id: ReliabilityTierId;
  label: string;
  motivation: string;
  minPoints: number;
  badgeClass: string;
  cardEffectClass: string;
  textColor: string;
  glowRgba: string;
  iconFill: string;
  iconStroke: string;
  orbitColor1: string;
  orbitColor2: string;
  isLightning?: boolean;
  isCosmic?: boolean;
}

/**
 * Escala visual progresiva completa de Puntos de Fiabilidad:
 * <80 Chispa -> 80+ Brasa -> 100+ Fuego -> 120+ Fuego Morado -> 150+ Fuego Azul -> 200+ Modo Espacial -> 280+ Modo Rayo
 */
export function getReliabilityTier(score: number): ReliabilityTier {
  if (score >= 280) {
    return {
      id: 'lightning',
      label: 'Modo Rayo',
      motivation: 'Élite eléctrica de Pamplona',
      minPoints: 280,
      badgeClass: 'tier-badge-lightning text-amber-100 border-amber-300/70',
      cardEffectClass: 'profile-tier-lightning',
      textColor: '#fde047',
      glowRgba: 'rgba(253, 224, 71, 0.55)',
      iconFill: '#fde047',
      iconStroke: '#ffffff',
      orbitColor1: '#fde047',
      orbitColor2: '#38bdf8',
      isLightning: true,
    };
  }
  if (score >= 200) {
    return {
      id: 'cosmic',
      label: 'Modo Espacial',
      motivation: 'Nivel legendario en pista',
      minPoints: 200,
      badgeClass: 'tier-badge-cosmic text-fuchsia-100 border-fuchsia-400/60',
      cardEffectClass: 'profile-tier-cosmic',
      textColor: '#e879f9',
      glowRgba: 'rgba(192, 132, 252, 0.55)',
      iconFill: '#e879f9',
      iconStroke: '#38bdf8',
      orbitColor1: '#c084fc',
      orbitColor2: '#22d3ee',
      isCosmic: true,
    };
  }
  if (score >= 150) {
    return {
      id: 'blue_fire',
      label: 'Fuego Azul',
      motivation: 'Cumplidor de élite',
      minPoints: 150,
      badgeClass: 'tier-badge-blue-fire text-sky-200 border-sky-400/60',
      cardEffectClass: 'profile-tier-blue-fire',
      textColor: '#38bdf8',
      glowRgba: 'rgba(56, 189, 248, 0.52)',
      iconFill: '#38bdf8',
      iconStroke: '#bae6fd',
      orbitColor1: '#38bdf8',
      orbitColor2: '#60a5fa',
    };
  }
  if (score >= 120) {
    return {
      id: 'purple_fire',
      label: 'Fuego Morado',
      motivation: 'Racha imparable',
      minPoints: 120,
      badgeClass: 'tier-badge-purple-fire text-purple-200 border-purple-400/60',
      cardEffectClass: 'profile-tier-purple-fire',
      textColor: '#c084fc',
      glowRgba: 'rgba(168, 85, 247, 0.52)',
      iconFill: '#a855f7',
      iconStroke: '#e879f9',
      orbitColor1: '#c084fc',
      orbitColor2: '#e879f9',
    };
  }
  if (score >= 100) {
    return {
      id: 'fire',
      label: 'Fuego',
      motivation: 'En forma y puntual',
      minPoints: 100,
      badgeClass: 'tier-badge-fire text-[#f0abfc] border-fuchsia-500/45',
      cardEffectClass: 'profile-tier-fire',
      textColor: '#f0abfc',
      glowRgba: 'rgba(217, 70, 239, 0.48)',
      iconFill: '#d946ef',
      iconStroke: '#f0abfc',
      orbitColor1: 'var(--accent)',
      orbitColor2: '#e879f9',
    };
  }
  if (score >= 80) {
    return {
      id: 'ember',
      label: 'Brasa',
      motivation: '¡A un paso de encender Fuego!',
      minPoints: 80,
      badgeClass: 'tier-badge-ember text-orange-200 border-orange-400/50',
      cardEffectClass: 'profile-tier-ember',
      textColor: '#fb923c',
      glowRgba: 'rgba(251, 146, 60, 0.42)',
      iconFill: '#f97316',
      iconStroke: '#fed7aa',
      orbitColor1: '#fb923c',
      orbitColor2: '#f59e0b',
    };
  }
  return {
    id: 'spark',
    label: 'Chispa',
    motivation: '¡Confirma tu próxima cita y remonta!',
    minPoints: 0,
    badgeClass: 'tier-badge-spark text-amber-200 border-amber-400/45',
    cardEffectClass: 'profile-tier-spark',
    textColor: '#fbbf24',
    glowRgba: 'rgba(251, 191, 36, 0.36)',
    iconFill: '#fbbf24',
    iconStroke: '#fef3c7',
    orbitColor1: '#fbbf24',
    orbitColor2: '#fb923c',
  };
}

/**
 * Escala visual para Partidos Jugados (asistencias confirmadas con GPS)
 */
export function getPlayedBadgeClass(count: number): {
  className: string;
  iconColor: string;
  label: string;
} {
  if (count >= 20) {
    return {
      className: 'tier-badge-lightning text-amber-100 border-amber-300/70',
      iconColor: '#fde047',
      label: 'Leyenda de Pista',
    };
  }
  if (count >= 12) {
    return {
      className: 'tier-badge-cosmic text-cyan-100 border-cyan-400/60',
      iconColor: '#38bdf8',
      label: 'Cracks del Barrio',
    };
  }
  if (count >= 6) {
    return {
      className: 'tier-badge-purple-fire text-purple-200 border-purple-400/55',
      iconColor: '#c084fc',
      label: 'Fijo de Cancha',
    };
  }
  if (count >= 3) {
    return {
      className: 'tier-badge-blue-fire text-sky-200 border-sky-400/55',
      iconColor: '#38bdf8',
      label: 'Habitual',
    };
  }
  return {
    className: 'bg-zinc-800/85 text-sky-300 border-sky-500/35',
    iconColor: '#38bdf8',
    label: 'Confirmados GPS',
  };
}

const TIER_MILESTONES = [0, 80, 100, 120, 150, 200, 280] as const;

/**
 * Calcula el progreso hacia la siguiente categoría visual de Fiabilidad.
 */
export function getNextReliabilityProgress(score: number): {
  currentTier: ReliabilityTier;
  nextTier: ReliabilityTier | null;
  pointsNeeded: number;
  progressPct: number;
} {
  const currentTier = getReliabilityTier(score);
  const nextMilestone = TIER_MILESTONES.find((m) => m > score);

  if (nextMilestone === undefined) {
    return {
      currentTier,
      nextTier: null,
      pointsNeeded: 0,
      progressPct: 100,
    };
  }

  const nextTier = getReliabilityTier(nextMilestone);
  const prevMilestone = currentTier.minPoints;
  const span = Math.max(1, nextMilestone - prevMilestone);
  const progressPct = Math.min(
    100,
    Math.max(4, Math.round(((score - prevMilestone) / span) * 100))
  );

  return {
    currentTier,
    nextTier,
    pointsNeeded: nextMilestone - score,
    progressPct,
  };
}
