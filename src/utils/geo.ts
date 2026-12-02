/**
 * Calcula la distancia en metros entre dos coordenadas geográficas usando la fórmula de Haversine
 */
export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Radio de la Tierra en metros
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) *
      Math.cos(phi2) *
      Math.sin(deltaLambda / 2) *
      Math.sin(deltaLambda / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
}

/**
 * Devuelve si una hora objetivo está caducada (más de 2 horas transcurridas)
 */
export function isExpired(targetTime: string, targetDate: string): boolean {
  try {
    const [hours, minutes] = targetTime.split(':').map(Number);
    const [year, month, day] = targetDate.split('-').map(Number);
    const target = new Date(year, month - 1, day, hours, minutes, 0, 0);

    const now = new Date();
    const diffMs = now.getTime() - target.getTime();
    const twoHoursInMs = 2 * 60 * 60 * 1000;

    // Si ya han pasado más de 2 horas desde la hora marcada
    return diffMs > twoHoursInMs;
  } catch {
    return false;
  }
}

/**
 * Calcula los puntos ganados o perdidos según puntualidad
 */
export function calculateReliabilityDelta(
  targetTime: string,
  targetDate: string,
  confirmedDate: Date
): { delta: number; label: string } {
  try {
    const [hours, minutes] = targetTime.split(':').map(Number);
    const [year, month, day] = targetDate.split('-').map(Number);
    const target = new Date(year, month - 1, day, hours, minutes, 0, 0);

    const diffMinutes = Math.round(
      (confirmedDate.getTime() - target.getTime()) / (1000 * 60)
    );

    if (diffMinutes >= -15 && diffMinutes <= 15) {
      return { delta: +10, label: '¡Puntualidad perfecta! (+10 pts)' };
    } else if (diffMinutes < -15) {
      return { delta: +10, label: '¡Llegaste antes de tiempo! (+10 pts)' };
    } else if (diffMinutes > 15 && diffMinutes <= 45) {
      return { delta: +5, label: 'Llegada con leve retraso (+5 pts)' };
    } else if (diffMinutes > 45 && diffMinutes <= 120) {
      return { delta: +2, label: 'Llegada tardía (+2 pts)' };
    } else {
      return { delta: -10, label: 'Fuera de hora prevista (-10 pts)' };
    }
  } catch {
    return { delta: +5, label: 'Confirmado (+5 pts)' };
  }
}
