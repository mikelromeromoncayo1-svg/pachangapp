import type { Court, SportType } from '../types';

function formatIcsDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    date.getFullYear().toString() +
    pad(date.getMonth() + 1) +
    pad(date.getDate()) +
    'T' +
    pad(date.getHours()) +
    pad(date.getMinutes()) +
    '00'
  );
}

function escapeIcs(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

/**
 * Genera y descarga un archivo .ics estándar (compatible con Samsung Calendar,
 * Google Calendar y Apple Calendar en iPhone) con alarma 45 min antes.
 */
export function downloadMatchIcs(params: {
  court: Court;
  sport: SportType;
  targetDate: string; // YYYY-MM-DD
  targetTime: string; // HH:mm
}): void {
  const { court, sport, targetDate, targetTime } = params;
  const [y, m, d] = targetDate.split('-').map(Number);
  const [hh, mm] = targetTime.split(':').map(Number);

  const start = new Date(y, m - 1, d, hh, mm, 0, 0);
  const end = new Date(start.getTime() + 90 * 60 * 1000); // 1h 30m de pachanga
  const now = new Date();

  const emoji = sport === 'basket' ? '🏀' : '⚽';
  const sportLabel = sport === 'basket' ? 'Basket' : 'Fútbol';
  const shareUrl = `${window.location.origin}${window.location.pathname}?court=${court.id}&sport=${sport}`;

  const title = `${emoji} Pachanga ${sportLabel} · ${court.name}`;
  const location = `${court.name}, ${court.address}, ${court.neighborhood}, Pamplona`;
  const description = `Cita confirmada en PachangAPP (${sportLabel}). Recuerda confirmar tu llegada con GPS al llegar a la pista (+10 PTS). Enlace: ${shareUrl}`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PachangAPP//Pamplona Street Sports//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:pachangapp-${court.id}-${targetDate}-${targetTime.replace(':', '')}@pachangapp.local`,
    `DTSTAMP:${formatIcsDate(now)}`,
    `DTSTART:${formatIcsDate(start)}`,
    `DTEND:${formatIcsDate(end)}`,
    `SUMMARY:${escapeIcs(title)}`,
    `LOCATION:${escapeIcs(location)}`,
    `DESCRIPTION:${escapeIcs(description)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT45M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcs(`Tu pachanga en ${court.name} empieza en 45 minutos`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pachangapp-${court.id}-${targetDate}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
