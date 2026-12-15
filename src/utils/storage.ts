import type { Court, PlayerRecord, UserProfile, ReportItem, ChatMessage } from '../types';
import { INITIAL_COURTS } from '../data/courts';
import { isExpired } from './geo';

const STORAGE_PLAYERS_KEY = 'pachangapp_players_v3';
const STORAGE_PROFILE_KEY = 'pachangapp_profile_v2';
const STORAGE_COURTS_KEY = 'pachangapp_courts_v3';
const STORAGE_REPORTS_KEY = 'pachangapp_reports_v3';
const STORAGE_MESSAGES_KEY = 'pachangapp_messages_v3';

export function getTodayDateString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface DayOption {
  dateString: string;
  dayName: string;
  dayNumber: number;
  monthName: string;
  isToday: boolean;
}

export function getNext7Days(): DayOption[] {
  const days: DayOption[] = [];
  const dayNamesShort = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];
  const monthNamesShort = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);

    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const dateString = `${year}-${month}-${day}`;

    days.push({
      dateString,
      dayName: i === 0 ? 'HOY' : i === 1 ? 'MAÑ' : dayNamesShort[d.getDay()],
      dayNumber: d.getDate(),
      monthName: monthNamesShort[d.getMonth()],
      isToday: i === 0,
    });
  }

  return days;
}

export const DEFAULT_AVATARS = ['⚽', '🏀', '🔥', '⚡', '🏆', '👟', '🐺', '🦁', '🎯', '🚀'];

// Sincronizar canchas oficiales para garantizar fotos y coordenadas actualizadas sin problemas de caché ni datos viejos en nube
export function syncOfficialCourts(list: Court[]): Court[] {
  // Eliminar duplicados custom de canchas que pasaron a ser oficiales (ej. Ermitagaña)
  const deduped = list.filter((c) => {
    if (c.isCustom && c.id !== 'ermitagana') {
      const norm = c.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      if (norm.includes('ermitagana')) return false;
    }
    return true;
  });

  const updatedList = deduped.map((c) => {
    const official = INITIAL_COURTS.find((o) => o.id === c.id);
    if (official) {
      return {
        ...c,
        photoUrl: official.photoUrl,
        mapsDirectUrl: official.mapsDirectUrl,
        coordinates: official.coordinates,
        name: official.name,
        neighborhood: official.neighborhood,
        address: official.address,
        lighting: official.lighting,
        sports: official.sports,
      };
    }
    if (c.isCustom && c.photoUrl && c.photoUrl.includes('cuatrovientos')) {
      return {
        ...c,
        photoUrl:
          c.sports?.length === 1 && c.sports[0] === 'basket'
            ? './courts/default_basket.jpg?v=2'
            : './courts/default_futbol.jpg?v=2',
      };
    }
    return c;
  });

  INITIAL_COURTS.forEach((official) => {
    if (!updatedList.some((c) => c.id === official.id)) {
      updatedList.push(official);
    }
  });

  return updatedList;
}

// Canchas
export function loadStoredCourts(): Court[] {
  try {
    const raw = localStorage.getItem(STORAGE_COURTS_KEY);
    let list: Court[] = raw ? JSON.parse(raw) : [];

    // Si no había nada en v3, intentar rescatar canchas creadas por el usuario de v2 o v1
    if (list.length === 0) {
      try {
        const oldRaw = localStorage.getItem('pachangapp_courts_v2') || localStorage.getItem('pachangapp_courts');
        if (oldRaw) {
          const oldList: Court[] = JSON.parse(oldRaw);
          const customCourts = oldList.filter(c => c.isCustom);
          list = [...INITIAL_COURTS, ...customCourts];
        } else {
          list = INITIAL_COURTS;
        }
      } catch {
        list = INITIAL_COURTS;
      }
    }

    const updatedList = syncOfficialCourts(list);
    saveStoredCourts(updatedList);
    return updatedList;
  } catch {
    return INITIAL_COURTS;
  }
}

export function saveStoredCourts(courts: Court[]): void {
  try {
    localStorage.setItem(STORAGE_COURTS_KEY, JSON.stringify(courts));
  } catch (err) {
    console.error('Error saving courts', err);
  }
}

// Jugadores
export function filterValidPlayers(list: PlayerRecord[]): PlayerRecord[] {
  const today = getTodayDateString();
  return list.filter((p) => {
    if (p.targetDate === today) {
      return !isExpired(p.targetTime, p.targetDate);
    }
    return p.targetDate > today;
  });
}

export function loadStoredPlayers(): PlayerRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_PLAYERS_KEY);
    if (!raw) {
      return [];
    }
    const players: PlayerRecord[] = JSON.parse(raw);
    return filterValidPlayers(players);
  } catch {
    return [];
  }
}

export function saveStoredPlayers(players: PlayerRecord[]): void {
  try {
    localStorage.setItem(STORAGE_PLAYERS_KEY, JSON.stringify(players));
  } catch (err) {
    console.error('Error saving players', err);
  }
}

// Generador de código de recuperación único sin caracteres confusos (sin O/0 ni I/1)
export function generateRecoveryCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pick = (n: number) =>
    Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `PACH-${pick(4)}-${pick(2)}`;
}

// Perfil de Usuario
export function hasRegisteredProfile(): boolean {
  try {
    return Boolean(localStorage.getItem(STORAGE_PROFILE_KEY));
  } catch {
    return false;
  }
}

export function loadUserProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(STORAGE_PROFILE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (!p.favoriteCourtIds) p.favoriteCourtIds = ['biurdana'];
      if (p.isDeveloper === undefined) p.isDeveloper = false;
      if (!p.recoveryCode) {
        p.recoveryCode = generateRecoveryCode();
        saveUserProfile(p);
      }
      return p;
    }
  } catch {}

  const defaultUser: UserProfile = {
    id: 'user_' + Math.random().toString(36).substring(2, 9),
    nick: 'Jugador_Pamplona',
    avatarUrl: '⚡',
    reliabilityScore: 100,
    courtStats: {
      biurdana: 0,
      mendillorri: 0,
      cuatrovientos: 0,
      ermitagana: 0,
    },
    favoriteCourtIds: ['biurdana'],
    isDeveloper: false,
    recoveryCode: generateRecoveryCode(),
  };
  return defaultUser;
}

export function saveUserProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile));
  } catch (err) {
    console.error('Error saving profile', err);
  }
}

// Buzón de Reportes para Desarrollador
export function loadStoredReports(): ReportItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_REPORTS_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveStoredReports(reports: ReportItem[]): void {
  try {
    localStorage.setItem(STORAGE_REPORTS_KEY, JSON.stringify(reports));
  } catch (err) {
    console.error('Error saving reports', err);
  }
}

// Chat de Canchas (los mensajes caducan automáticamente tras 12 horas para no acumular charlas de partidos pasados)
export const MESSAGE_TTL_MS = 12 * 60 * 60 * 1000;

export function isMessageValid(m: ChatMessage, now = Date.now()): boolean {
  if (typeof m.expiresAt === 'number') {
    return now <= m.expiresAt;
  }
  return typeof m.timestamp === 'number' && now - m.timestamp <= MESSAGE_TTL_MS;
}

export function filterValidMessages(messages: ChatMessage[]): ChatMessage[] {
  const now = Date.now();
  return messages.filter((m) => isMessageValid(m, now));
}

export function loadStoredMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_MESSAGES_KEY);
    if (!raw) return [];
    const parsed: ChatMessage[] = JSON.parse(raw);
    return filterValidMessages(parsed);
  } catch {
    return [];
  }
}

export function saveStoredMessages(messages: ChatMessage[]): void {
  try {
    localStorage.setItem(STORAGE_MESSAGES_KEY, JSON.stringify(messages));
  } catch (err) {
    console.error('Error saving messages', err);
  }
}

// Filtro de lenguaje respetuoso
const BANNED_WORDS = [
  'puta', 'puto', 'mierda', 'cabron', 'cabrón', 'gilipollas', 'hdp', 'subnormal', 'maricon', 'maricón', 'zorra'
];

export function cleanChatMessage(text: string): { cleanText: string; hadProfanity: boolean } {
  let cleanText = text;
  let hadProfanity = false;

  for (const word of BANNED_WORDS) {
    const reg = new RegExp(`\\b${word}\\b`, 'gi');
    if (reg.test(cleanText)) {
      hadProfanity = true;
      cleanText = cleanText.replace(reg, '***');
    }
  }

  return { cleanText, hadProfanity };
}

// Comprimir imagen a Base64 para almacenar en LocalStorage sin sobrecargar
export function compressImageFile(file: File, maxWidth = 300, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (e) => {
      const img = new Image();
      img.src = e.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = reject;
    };
    reader.onerror = reject;
  });
}
