export type SportType = 'futbol' | 'basket';

export type PlayerStatus = 'committed' | 'confirmed';

export interface Court {
  id: string;
  name: string;
  neighborhood: string;
  address: string;
  description: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  sports: SportType[];
  surface: string;
  lighting: boolean;
  photoUrl: string;
  mapsDirectUrl: string;
  isCustom?: boolean;
  createdBy?: string;
  createdByUserId?: string;
  /** Canchas creadas por usuarios nacen en 'pending' hasta que el DEV las apruebe */
  approvalStatus?: 'pending' | 'approved';
}

export interface PlayerRecord {
  id: string;
  userId?: string;
  nick: string;
  avatarUrl?: string;
  courtId: string;
  sport: SportType;
  targetTime: string; // formato HH:mm ej "18:00"
  targetDate: string; // YYYY-MM-DD
  timestamp: number; // fecha de creación
  status: PlayerStatus;
  confirmedAt?: number;
  reliabilityScore: number; // puntos de fiabilidad
  courtAttendanceCount: number; // asistencias confirmadas en esta cancha
  notes?: string;
  extraFriends?: number; // cuántos amigos lleva (+1, +2, etc.)
  hasBall?: boolean; // si lleva balón de juego
}

export interface UserProfile {
  id: string;
  nick: string;
  avatarUrl: string;
  reliabilityScore: number;
  courtStats: Record<string, number>; // courtId -> asistencias
  favoriteCourtIds: string[]; // canchas favoritas
  isDeveloper: boolean; // acceso al panel desarrollador
  recoveryCode?: string; // código único ej. PACH-7K9M-2B para recuperar perfil y puntos
  googleId?: string; // ID de usuario de Google (Supabase Auth)
  googleEmail?: string; // correo de Google vinculado
  followingNicks?: string[]; // lista de colegas seguidos (en minúsculas)
  weeklyStreak?: number; // racha de semanas seguidas confirmando GPS
  lastPlayedWeek?: string; // clave de semana ISO ej. "2026-W50"
}

export interface ReportItem {
  id: string;
  userId: string;
  userNick: string;
  courtId?: string;
  category: 'cancha_rota' | 'mal_comportamiento' | 'sugerencia' | 'otro';
  message: string;
  createdAt: number;
  status: 'pendiente' | 'revisado';
}

export interface ChatMessage {
  id: string;
  courtId: string;
  sport?: SportType;
  senderId?: string;
  senderNick: string;
  senderAvatar?: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
  expiresAt?: number; // timestamp en ms tras el cual caduca (ej: 2h después del partido)
}

export interface AppNotification {
  id: string;
  type: 'penalty' | 'points' | 'cancel' | 'info' | 'mvp_vote';
  title: string;
  message: string;
  pointsDelta?: number;
  createdAt: number;
  read: boolean;
  mvpCandidates?: string[];
  mvpVotedFor?: string;
}
