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
  labelEn: string;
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
 * Escala visual progresiva de Rangos de Fiabilidad (Metales / Minerales con Escudos):
 * <80 Hierro -> 80+ Bronce -> 100+ Plata -> 120+ Oro -> 150+ Platino -> 200+ Obsidiana -> 280+ Diamante
 */
export function getReliabilityTier(score: number): ReliabilityTier {
  if (score >= 280) {
    return {
      id: 'lightning',
      label: 'Diamante',
      labelEn: 'Diamond',
      minPoints: 280,
      badgeClass: 'tier-badge-lightning text-cyan-100 border-cyan-300/70',
      cardEffectClass: 'profile-tier-lightning',
      textColor: '#67e8f9',
      glowRgba: 'rgba(103, 232, 249, 0.58)',
      iconFill: '#67e8f9',
      iconStroke: '#ffffff',
      orbitColor1: '#67e8f9',
      orbitColor2: '#fde047',
      isLightning: true,
    };
  }
  if (score >= 200) {
    return {
      id: 'cosmic',
      label: 'Obsidiana',
      labelEn: 'Obsidian',
      minPoints: 200,
      badgeClass: 'tier-badge-cosmic text-purple-100 border-purple-400/65',
      cardEffectClass: 'profile-tier-cosmic',
      textColor: '#c084fc',
      glowRgba: 'rgba(192, 132, 252, 0.55)',
      iconFill: '#c084fc',
      iconStroke: '#e879f9',
      orbitColor1: '#c084fc',
      orbitColor2: '#818cf8',
      isCosmic: true,
    };
  }
  if (score >= 150) {
    return {
      id: 'blue_fire',
      label: 'Platino',
      labelEn: 'Platinum',
      minPoints: 150,
      badgeClass: 'tier-badge-blue-fire text-sky-100 border-sky-400/60',
      cardEffectClass: 'profile-tier-blue-fire',
      textColor: '#38bdf8',
      glowRgba: 'rgba(56, 189, 248, 0.52)',
      iconFill: '#38bdf8',
      iconStroke: '#bae6fd',
      orbitColor1: '#38bdf8',
      orbitColor2: '#e0f2fe',
    };
  }
  if (score >= 120) {
    return {
      id: 'purple_fire',
      label: 'Oro',
      labelEn: 'Gold',
      minPoints: 120,
      badgeClass: 'tier-badge-purple-fire text-amber-200 border-amber-400/65',
      cardEffectClass: 'profile-tier-purple-fire',
      textColor: '#facc15',
      glowRgba: 'rgba(250, 204, 21, 0.52)',
      iconFill: '#facc15',
      iconStroke: '#fef08a',
      orbitColor1: '#facc15',
      orbitColor2: '#f59e0b',
    };
  }
  if (score >= 100) {
    return {
      id: 'fire',
      label: 'Plata',
      labelEn: 'Silver',
      minPoints: 100,
      badgeClass: 'tier-badge-fire text-slate-100 border-slate-300/55',
      cardEffectClass: 'profile-tier-fire',
      textColor: '#e2e8f0',
      glowRgba: 'rgba(226, 232, 240, 0.45)',
      iconFill: '#e2e8f0',
      iconStroke: '#ffffff',
      orbitColor1: '#e2e8f0',
      orbitColor2: '#94a3b8',
    };
  }
  if (score >= 80) {
    return {
      id: 'ember',
      label: 'Bronce',
      labelEn: 'Bronze',
      minPoints: 80,
      badgeClass: 'tier-badge-ember text-orange-200 border-orange-400/55',
      cardEffectClass: 'profile-tier-ember',
      textColor: '#fb923c',
      glowRgba: 'rgba(251, 146, 60, 0.45)',
      iconFill: '#f97316',
      iconStroke: '#fed7aa',
      orbitColor1: '#fb923c',
      orbitColor2: '#d97706',
    };
  }
  return {
    id: 'spark',
    label: 'Hierro',
    labelEn: 'Iron',
    minPoints: 0,
    badgeClass: 'tier-badge-spark text-zinc-300 border-zinc-500/55',
    cardEffectClass: 'profile-tier-spark',
    textColor: '#94a3b8',
    glowRgba: 'rgba(148, 163, 184, 0.36)',
    iconFill: '#94a3b8',
    iconStroke: '#cbd5e1',
    orbitColor1: '#94a3b8',
    orbitColor2: '#64748b',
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
      label: 'GPS',
    };
  }
  if (count >= 12) {
    return {
      className: 'tier-badge-cosmic text-cyan-100 border-cyan-400/60',
      iconColor: '#38bdf8',
      label: 'GPS',
    };
  }
  if (count >= 6) {
    return {
      className: 'tier-badge-purple-fire text-purple-200 border-purple-400/55',
      iconColor: '#c084fc',
      label: 'GPS',
    };
  }
  if (count >= 3) {
    return {
      className: 'tier-badge-blue-fire text-sky-200 border-sky-400/55',
      iconColor: '#38bdf8',
      label: 'GPS',
    };
  }
  return {
    className: 'bg-zinc-800/85 text-sky-300 border-sky-500/35',
    iconColor: '#38bdf8',
    label: 'GPS',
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
