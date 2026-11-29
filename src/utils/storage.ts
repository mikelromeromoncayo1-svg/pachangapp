import type { Court, PlayerRecord, UserProfile, ReportItem, ChatMessage } from '../types';
import { INITIAL_COURTS } from '../data/courts';
import { isExpired } from './geo';

const STORAGE_PLAYERS_KEY = 'pachangapp_players_v2';
const STORAGE_PROFILE_KEY = 'pachangapp_profile_v2';
const STORAGE_COURTS_KEY = 'pachangapp_courts_v3';
const STORAGE_REPORTS_KEY = 'pachangapp_reports_v2';
const STORAGE_MESSAGES_KEY = 'pachangapp_messages_v2';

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

    // Sincronizar canchas oficiales para garantizar fotos y coordenadas actualizadas sin problemas de caché
    const updatedList = list.map(c => {
      const official = INITIAL_COURTS.find(o => o.id === c.id);
      if (official) {
        return {
          ...c,
          photoUrl: official.photoUrl,
          mapsDirectUrl: official.mapsDirectUrl,
          coordinates: official.coordinates,
          name: official.name,
          neighborhood: official.neighborhood,
          address: official.address,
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

    // Asegurarse de que todas las canchas oficiales están presentes
    INITIAL_COURTS.forEach(official => {
      if (!updatedList.some(c => c.id === official.id)) {
        updatedList.push(official);
      }
    });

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
const DEFAULT_PLAYERS: PlayerRecord[] = [
  {
    id: 'demo-1',
    nick: 'Mikel_Basket',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    courtId: 'biurdana',
    sport: 'basket',
    targetTime: '17:30',
    targetDate: getTodayDateString(),
    timestamp: Date.now() - 30 * 60 * 1000,
    status: 'confirmed',
    confirmedAt: Date.now() - 15 * 60 * 1000,
    reliabilityScore: 125,
    courtAttendanceCount: 14,
    notes: 'Llevo balón Spalding y somos 2 para 3x3',
  },
  {
    id: 'demo-2',
    nick: 'Iñaki_Gol',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    courtId: 'biurdana',
    sport: 'futbol',
    targetTime: '18:00',
    targetDate: getTodayDateString(),
    timestamp: Date.now() - 15 * 60 * 1000,
    status: 'committed',
    reliabilityScore: 98,
    courtAttendanceCount: 8,
    notes: 'Buscamos portero y 2 jugadores',
  },
  {
    id: 'demo-3',
    nick: 'Sara_Triple',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    courtId: 'mendillorri',
    sport: 'basket',
    targetTime: '18:15',
    targetDate: getTodayDateString(),
    timestamp: Date.now() - 20 * 60 * 1000,
    status: 'committed',
    reliabilityScore: 110,
    courtAttendanceCount: 19,
    notes: 'Para partidillo mixto',
  },
  {
    id: 'demo-4',
    nick: 'Aitor_9',
    avatarUrl: '',
    courtId: 'mendillorri',
    sport: 'futbol',
    targetTime: '17:00',
    targetDate: getTodayDateString(),
    timestamp: Date.now() - 45 * 60 * 1000,
    status: 'confirmed',
    confirmedAt: Date.now() - 20 * 60 * 1000,
    reliabilityScore: 85,
    courtAttendanceCount: 5,
    notes: 'Pachanga rápida de futbito',
  },
  {
    id: 'demo-5',
    nick: 'Rubén_SanJorge',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    courtId: 'cuatrovientos',
    sport: 'futbol',
    targetTime: '18:30',
    targetDate: getTodayDateString(),
    timestamp: Date.now() - 10 * 60 * 1000,
    status: 'committed',
    reliabilityScore: 140,
    courtAttendanceCount: 22,
    notes: 'Siempre jugamos aquí los viernes',
  },
];

export function loadStoredPlayers(): PlayerRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_PLAYERS_KEY);
    if (!raw) {
      saveStoredPlayers(DEFAULT_PLAYERS);
      return DEFAULT_PLAYERS;
    }
    const players: PlayerRecord[] = JSON.parse(raw);
    const valid = players.filter((p) => {
      // Si es hoy, chequeamos expiración
      if (p.targetDate === getTodayDateString()) {
        return !isExpired(p.targetTime, p.targetDate);
      }
      // Si es fecha futura, es válido
      return p.targetDate >= getTodayDateString();
    });
    return valid;
  } catch {
    return DEFAULT_PLAYERS;
  }
}

export function saveStoredPlayers(players: PlayerRecord[]): void {
  try {
    localStorage.setItem(STORAGE_PLAYERS_KEY, JSON.stringify(players));
  } catch (err) {
    console.error('Error saving players', err);
  }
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
    },
    favoriteCourtIds: ['biurdana'],
    isDeveloper: false,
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
const INITIAL_REPORTS: ReportItem[] = [
  {
    id: 'rep-1',
    userId: 'usr-demo-1',
    userNick: 'Aitor_9',
    courtId: 'mendillorri',
    category: 'cancha_rota',
    message: 'Una de las redes de la canasta de Mendillorri está suelta, pero el aro y el tablero están bien.',
    createdAt: Date.now() - 3600 * 1000 * 4,
    status: 'pendiente',
  },
  {
    id: 'rep-2',
    userId: 'usr-demo-2',
    userNick: 'Sara_Triple',
    category: 'sugerencia',
    message: '¿Podríais añadir las canchas de Iturrama cerca del polideportivo? Suele haber mucha gente.',
    createdAt: Date.now() - 3600 * 1000 * 12,
    status: 'pendiente',
  },
];

export function loadStoredReports(): ReportItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_REPORTS_KEY);
    if (!raw) {
      saveStoredReports(INITIAL_REPORTS);
      return INITIAL_REPORTS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_REPORTS;
  }
}

export function saveStoredReports(reports: ReportItem[]): void {
  try {
    localStorage.setItem(STORAGE_REPORTS_KEY, JSON.stringify(reports));
  } catch (err) {
    console.error('Error saving reports', err);
  }
}

// Chat de Canchas (con mensajes de prueba realistas de Pamplona)
const DEFAULT_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-1',
    courtId: 'biurdana',
    senderNick: 'Mikel_Basket',
    senderAvatar: '⚡',
    text: '¡Buenas! Vamos a estar en Biurdana desde las 17:30 con balón para echar un 3x3.',
    timestamp: Date.now() - 40 * 60 * 1000,
  },
  {
    id: 'msg-2',
    courtId: 'biurdana',
    senderNick: 'Iñaki_Gol',
    senderAvatar: '⚽',
    text: 'A las 18:00 nos ponemos en la pista de fútbol sala. Traed botas de suela plana.',
    timestamp: Date.now() - 25 * 60 * 1000,
  },
  {
    id: 'msg-3',
    courtId: 'mendillorri',
    senderNick: 'Sara_Triple',
    senderAvatar: '🏀',
    text: '¿Alguien para echar unas canastas en Mendillorri sobre las 18:15?',
    timestamp: Date.now() - 15 * 60 * 1000,
  },
];

export function loadStoredMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_MESSAGES_KEY);
    if (!raw) {
      saveStoredMessages(DEFAULT_MESSAGES);
      return DEFAULT_MESSAGES;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_MESSAGES;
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
