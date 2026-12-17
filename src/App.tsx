import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import type {
  Court,
  PlayerRecord,
  SportType,
  UserProfile,
  ReportItem,
  ChatMessage,
  AppNotification,
} from './types';
import {
  loadStoredPlayers,
  saveStoredPlayers,
  filterValidPlayers,
  hasRegisteredProfile,
  loadUserProfile,
  saveUserProfile,
  loadStoredCourts,
  saveStoredCourts,
  syncOfficialCourts,
  loadStoredReports,
  saveStoredReports,
  loadStoredMessages,
  saveStoredMessages,
  filterValidMessages,
  isMessageValid,
  getTodayDateString,
  getNext7Days,
  generateRecoveryCode,
} from './utils/storage';
import { Header } from './components/Header';
import { ExploreHeader } from './components/ExploreHeader';
import { CourtSelector } from './components/CourtSelector';
import { CourtHero } from './components/CourtHero';
import { PlayerCard } from './components/PlayerCard';
import { CourtChat } from './components/CourtChat';
import { CourtChatBackdrop } from './components/CourtChatBackdrop';
import { BottomNav, type ActiveTab } from './components/BottomNav';
import { SportHorizonSwitch } from './components/SportHorizonSwitch';
import { MatchCapacityBar } from './components/MatchCapacityBar';
import { useI18n } from './contexts/I18nContext';
import { loadPreferences } from './utils/preferences';
import { downloadMatchIcs } from './utils/calendar';
import { getReliabilityTier, type ReliabilityTier } from './utils/tiers';

const ProfileView = lazy(() =>
  import('./components/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const JoinModal = lazy(() =>
  import('./components/JoinModal').then((m) => ({ default: m.JoinModal }))
);
const InfoModal = lazy(() =>
  import('./components/InfoModal').then((m) => ({ default: m.InfoModal }))
);
const NotificationsModal = lazy(() =>
  import('./components/NotificationsModal').then((m) => ({ default: m.NotificationsModal }))
);
const GpsModal = lazy(() =>
  import('./components/GpsModal').then((m) => ({ default: m.GpsModal }))
);
const CancelModal = lazy(() =>
  import('./components/CancelModal').then((m) => ({ default: m.CancelModal }))
);
const ReplaceModal = lazy(() =>
  import('./components/ReplaceModal').then((m) => ({ default: m.ReplaceModal }))
);
const OnboardingScreen = lazy(() =>
  import('./components/OnboardingScreen').then((m) => ({ default: m.OnboardingScreen }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const TutorialCarouselModal = lazy(() =>
  import('./components/TutorialCarouselModal').then((m) => ({ default: m.TutorialCarouselModal }))
);
const RankUpModal = lazy(() =>
  import('./components/RankUpModal').then((m) => ({ default: m.RankUpModal }))
);
const PlayerMiniProfileModal = lazy(() =>
  import('./components/PlayerMiniProfileModal').then((m) => ({ default: m.PlayerMiniProfileModal }))
);

const CourtMap = lazy(() =>
  import('./components/CourtMap').then((m) => ({ default: m.CourtMap }))
);
const AddCourtModal = lazy(() =>
  import('./components/AddCourtModal').then((m) => ({ default: m.AddCourtModal }))
);
import {
  Plus,
  Users,
  Calendar,
  Sparkles,
  Clock,
  Share2,
  Download,
  X,
  MessageCircle,
  ChevronRight,
} from 'lucide-react';
import { fetchPamplonaWeather, type WeatherDay } from './utils/weather';
import { isExpired, calculateDistanceMeters } from './utils/geo';
import { triggerHaptic } from './utils/haptics';
import { registerAppServiceWorker, checkForAppUpdate, applyAppUpdate } from './utils/updater';
import {
  isCloudEnabled,
  supabase,
  fetchCloudCourts,
  upsertCloudCourt,
  deleteCloudCourt,
  fetchCloudPlayers,
  upsertCloudPlayer,
  deleteCloudPlayer,
  fetchCloudMessages,
  insertCloudMessage,
  upsertCloudMessage,
  deleteCloudMessages,
  fetchCloudReports,
  upsertCloudReport,
  deleteCloudReport,
  upsertCloudProfile,
  fetchCloudProfileByCode,
  fetchCloudProfileByGoogleId,
} from './utils/supabase';

const STORAGE_ACTIVE_TAB_KEY = 'pachangapp_active_tab_v1';
const STORAGE_THEME_KEY = 'pachangapp_theme_v1';
const STORAGE_SPORT_MODE_KEY = 'pachangapp_sport_mode_v1';
const STORAGE_PENDING_COMMITMENTS_KEY = 'pachangapp_pending_commitments_v1';
const STORAGE_NOTIFICATIONS_KEY = 'pachangapp_notifications_v1';
const STORAGE_CHAT_SEEN_KEY = 'pachangapp_chat_seen_v1';
const STORAGE_TUTORIAL_SEEN_KEY = 'pachangapp_tutorial_seen_v2';

function loadChatSeenMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(STORAGE_CHAT_SEEN_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveChatSeenMap(map: Record<string, number>): void {
  try {
    localStorage.setItem(STORAGE_CHAT_SEEN_KEY, JSON.stringify(map));
  } catch {}
}

interface PendingCommitmentTrack {
  id: string;
  courtName: string;
  targetDate: string;
  targetTime: string;
}

function loadNotifications(): AppNotification[] {
  try {
    const raw = localStorage.getItem(STORAGE_NOTIFICATIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveNotifications(list: AppNotification[]): void {
  try {
    localStorage.setItem(STORAGE_NOTIFICATIONS_KEY, JSON.stringify(list.slice(0, 30)));
  } catch {}
}

function loadPendingCommitments(): PendingCommitmentTrack[] {
  try {
    const raw = localStorage.getItem(STORAGE_PENDING_COMMITMENTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function savePendingCommitments(list: PendingCommitmentTrack[]): void {
  try {
    localStorage.setItem(STORAGE_PENDING_COMMITMENTS_KEY, JSON.stringify(list));
  } catch {}
}

export function App() {
  const { t, lang } = useI18n();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [updatingApp, setUpdatingApp] = useState(false);

  // Registro de Service Worker y detección automática de actualizaciones para la app instalada
  useEffect(() => {
    // Limpiar parámetro temporal ?u= tras actualizar
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('u')) {
        url.searchParams.delete('u');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {}

    registerAppServiceWorker(() => setUpdateAvailable(true));

    const runCheck = () => {
      checkForAppUpdate().then((hasNew) => {
        if (hasNew) setUpdateAvailable(true);
      });
    };

    runCheck();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') runCheck();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', runCheck);
    const timer = window.setInterval(runCheck, 5 * 60 * 1000);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', runCheck);
      window.clearInterval(timer);
    };
  }, []);
  const [gpsNearbyDistance, setGpsNearbyDistance] = useState<number | null>(null);
  const [gpsBannerDismissed, setGpsBannerDismissed] = useState(false);
  const [rankUpState, setRankUpState] = useState<{ tier: ReliabilityTier; score: number } | null>(null);
  const [miniProfilePlayer, setMiniProfilePlayer] = useState<PlayerRecord | null>(null);
  const [filterLightingOnly, setFilterLightingOnly] = useState<boolean>(false);

  // Modo Día / Noche / AMOLED / Sistema persistido en localStorage
  const [themeMode, setThemeMode] = useState<'dark' | 'light' | 'system' | 'amoled'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system' || saved === 'amoled') return saved;
      return 'dark';
    } catch {
      return 'dark';
    }
  });

  const [systemPrefersLight, setSystemPrefersLight] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: light)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersLight(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const theme: 'dark' | 'light' =
    themeMode === 'system'
      ? systemPrefersLight
        ? 'light'
        : 'dark'
      : themeMode === 'light'
      ? 'light'
      : 'dark';

  // Modo Deporte (Fútbol = verde / Basket = naranja) persistido en localStorage
  const [sportMode, setSportModeState] = useState<SportType>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SPORT_MODE_KEY);
      if (saved === 'basket' || saved === 'futbol') return saved;
      return loadPreferences().defaultSport;
    } catch {
      return loadPreferences().defaultSport;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
    document.documentElement.classList.toggle('amoled', themeMode === 'amoled');
    try {
      localStorage.setItem(STORAGE_THEME_KEY, themeMode);
    } catch {}
  }, [theme, themeMode]);

  useEffect(() => {
    document.documentElement.classList.toggle('sport-basket', sportMode === 'basket');
    try {
      localStorage.setItem(STORAGE_SPORT_MODE_KEY, sportMode);
    } catch {}
  }, [sportMode]);

  const setSportMode = (mode: SportType) => {
    if (mode !== sportMode) {
      triggerHaptic('tap');
    }
    setSportModeState(mode);
    setOpenOtherChatCourtId(null);
    try {
      const savedCourt = localStorage.getItem(`pachangapp_selected_court_${mode}_v1`);
      if (savedCourt) {
        setSelectedCourtIdState(savedCourt);
      }
    } catch {}
  };

  const toggleTheme = () => setThemeMode(theme === 'dark' ? 'light' : 'dark');
  // Estado de navegación con persistencia en localStorage para no perder la pestaña al apagar pantalla
  const [activeTab, setActiveTabState] = useState<ActiveTab>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ACTIVE_TAB_KEY);
      return (saved as ActiveTab) || 'explore';
    } catch {
      return 'explore';
    }
  });

  const setActiveTab = (tab: ActiveTab) => {
    setActiveTabState(tab);
    try {
      localStorage.setItem(STORAGE_ACTIVE_TAB_KEY, tab);
    } catch {}
  };

  // Datos base
  const [isRegistered, setIsRegistered] = useState<boolean>(hasRegisteredProfile);

  // Abrir automáticamente el recorrido interactivo al iniciar la app la primera vez tras registrarse
  useEffect(() => {
    if (!isRegistered) return;
    try {
      if (localStorage.getItem(STORAGE_TUTORIAL_SEEN_KEY) !== '1') {
        setIsTutorialOpen(true);
      }
    } catch {}
  }, [isRegistered]);
  const [courts, setCourts] = useState<Court[]>(loadStoredCourts);
  const [players, setPlayers] = useState<PlayerRecord[]>(loadStoredPlayers);
  const [user, setUser] = useState<UserProfile>(loadUserProfile);
  const [reports, setReports] = useState<ReportItem[]>(loadStoredReports);
  const [messages, setMessages] = useState<ChatMessage[]>(loadStoredMessages);

  const days7 = getNext7Days();

  // Filtros de Exploración (recordar la última cancha elegida por deporte; a partir de las 22:00 abre el día siguiente)
  const [selectedCourtId, setSelectedCourtIdState] = useState<string>(() => {
    try {
      const savedMode = localStorage.getItem(STORAGE_SPORT_MODE_KEY) === 'basket' ? 'basket' : 'futbol';
      const saved =
        localStorage.getItem(`pachangapp_selected_court_${savedMode}_v1`) ||
        localStorage.getItem('pachangapp_selected_court_v1');
      if (saved) return saved;
    } catch {}
    return user.favoriteCourtIds[0] || 'biurdana';
  });

  const setSelectedCourtId = (id: string) => {
    setSelectedCourtIdState(id);
    try {
      localStorage.setItem('pachangapp_selected_court_v1', id);
      localStorage.setItem(`pachangapp_selected_court_${sportMode}_v1`, id);
    } catch {}
  };
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const hour = new Date().getHours();
    if (hour >= 22 && days7.length > 1) {
      return days7[1].dateString;
    }
    return getTodayDateString();
  });

  const selectedDayObj = days7.find((d) => d.dateString === selectedDate);
  const selectedDateLabel = selectedDayObj
    ? `${selectedDayObj.dayName === 'MAÑ' ? 'MAÑANA' : selectedDayObj.dayName} ${selectedDayObj.dayNumber} ${selectedDayObj.monthName}`
    : selectedDate;
  const [viewMode, setViewMode] = useState<'cards' | 'map'>('cards');
  const [filterFavoritesOnly, setFilterFavoritesOnly] = useState<boolean>(false);

  // Visor del mapa en Explorar para transferir la misma toma satélite a Añadir Cancha
  const [mapViewport, setMapViewport] = useState<{ center: { lat: number; lng: number }; zoom: number }>({
    center: { lat: 42.818, lng: -1.644 },
    zoom: 14,
  });

  // Leer parámetros ?court=id&sport=futbol|basket si alguien comparte enlace directo
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const sportParam = params.get('sport');
      if (sportParam === 'futbol' || sportParam === 'basket') {
        setSportModeState(sportParam);
      }
      const courtParam = params.get('court');
      if (courtParam && courts.some((c) => c.id === courtParam)) {
        setSelectedCourtId(courtParam);
      }
    } catch {}
  }, [courts]);

  // Sincronizar perfil con Supabase (si existe código de recuperación o Google) para poder recuperarlo en otro móvil
  useEffect(() => {
    if (isRegistered && (user.recoveryCode || user.googleId)) {
      upsertCloudProfile(user);
    }
  }, [isRegistered, user]);

  // Escuchar sesión de Google (Supabase Auth) para recuperar o vincular perfil automáticamente
  useEffect(() => {
    if (!supabase) return;

    const handleAuthUser = async (authUser: {
      id: string;
      email?: string;
      user_metadata?: { full_name?: string; name?: string; avatar_url?: string };
    }) => {
      const cloudProfile = await fetchCloudProfileByGoogleId(authUser.id);
      if (cloudProfile) {
        setUser(cloudProfile);
        saveUserProfile(cloudProfile);
        setIsRegistered(true);
        return;
      }

      // Si no existía perfil en la nube para este Google, vincular el actual o crear uno nuevo
      if (hasRegisteredProfile()) {
        setUser((prev) => {
          const linked: UserProfile = {
            ...prev,
            googleId: authUser.id,
            googleEmail: authUser.email,
            recoveryCode: prev.recoveryCode || generateRecoveryCode(),
          };
          saveUserProfile(linked);
          upsertCloudProfile(linked);
          return linked;
        });
      } else {
        const googleName =
          authUser.user_metadata?.full_name ||
          authUser.user_metadata?.name ||
          (authUser.email ? authUser.email.split('@')[0] : 'Jugador');
        const newProfile: UserProfile = {
          id: 'user_' + authUser.id.slice(0, 10),
          nick: googleName.slice(0, 22),
          avatarUrl: authUser.user_metadata?.avatar_url || '⚡',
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
          googleId: authUser.id,
          googleEmail: authUser.email,
        };
        setUser(newProfile);
        saveUserProfile(newProfile);
        upsertCloudProfile(newProfile);
        setIsRegistered(true);
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        handleAuthUser(data.session.user);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        handleAuthUser(session.user);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  // Modales
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const [joinDefaultTime, setJoinDefaultTime] = useState<string | undefined>(undefined);
  const [openOtherChatCourtId, setOpenOtherChatCourtId] = useState<string | null>(null);
  const [chatSeenMap, setChatSeenMap] = useState<Record<string, number>>(loadChatSeenMap);

  const markChatSeen = (courtId: string, sport: SportType = sportMode) => {
    const key = `${courtId}_${sport}`;
    setChatSeenMap((prev) => {
      const next = { ...prev, [key]: Date.now() };
      saveChatSeenMap(next);
      return next;
    });
  };
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>(loadNotifications);
  const [isAddCourtOpen, setIsAddCourtOpen] = useState(false);

  const pushNotification = (notif: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => {
    const item: AppNotification = {
      ...notif,
      id: 'notif_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      createdAt: Date.now(),
      read: false,
    };
    setNotifications((prev) => {
      const next = [item, ...prev].slice(0, 30);
      saveNotifications(next);
      return next;
    });
  };

  const handleMarkNotifRead = (id: string) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      saveNotifications(next);
      return next;
    });
  };

  const handleMarkAllNotifsRead = () => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      saveNotifications(next);
      return next;
    });
  };

  const handleClearAllNotifs = () => {
    setNotifications([]);
    saveNotifications([]);
  };

  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;
  const [gpsModalTarget, setGpsModalTarget] = useState<PlayerRecord | null>(null);
  const [cancelModalTarget, setCancelModalTarget] = useState<PlayerRecord | null>(null);
  const [pendingNewCommitment, setPendingNewCommitment] = useState<{
    sport: SportType;
    targetTime: string;
    nick: string;
    avatarUrl?: string;
    notes?: string;
    extraFriends?: number;
    hasBall?: boolean;
    courtId: string;
  } | null>(null);
  const [weatherByDate, setWeatherByDate] = useState<Record<string, WeatherDay>>({});
  const [noShowNotice, setNoShowNotice] = useState<string | null>(null);

  // Comprobar si alguna cita propia caducó (>2h) sin confirmar con GPS ni cancelar (-5 pts)
  useEffect(() => {
    const checkExpiredNoShows = () => {
      const pending = loadPendingCommitments();
      if (pending.length === 0) return;

      const expired = pending.filter((item) => isExpired(item.targetTime, item.targetDate));
      if (expired.length === 0) return;

      const remaining = pending.filter((item) => !isExpired(item.targetTime, item.targetDate));
      savePendingCommitments(remaining);

      const penalty = expired.length * 5;
      setUser((prev) => {
        const updated = {
          ...prev,
          reliabilityScore: Math.max(0, prev.reliabilityScore - penalty),
        };
        saveUserProfile(updated);
        return updated;
      });

      const lastCourt = expired[expired.length - 1].courtName;
      const msg =
        expired.length === 1
          ? `No confirmaste con GPS tu cita en ${lastCourt} (-5 pts). Recuerda confirmar al llegar o cancelar con tiempo.`
          : `No confirmaste con GPS ${expired.length} citas pasadas (-${penalty} pts). Recuerda confirmar al llegar o cancelar con tiempo.`;
      setNoShowNotice(msg);

      // Guardar en la campanita de notificaciones (no leída) para poder consultarla después
      expired.forEach((item) => {
        pushNotification({
          type: 'penalty',
          title: 'Cita no confirmada',
          message: `No confirmaste con GPS tu cita en ${item.courtName} (${item.targetTime}).`,
          pointsDelta: -5,
        });
      });
    };

    checkExpiredNoShows();
    const timer = window.setInterval(checkExpiredNoShows, 120_000);
    return () => window.clearInterval(timer);
  }, []);

  // Instalación PWA (Android beforeinstallprompt + detección iOS)
  const [installPrompt, setInstallPrompt] = useState<(Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }) | null>(null);
  const [installBannerDismissed, setInstallBannerDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('pachangapp_install_dismissed_v1') === '1';
    } catch {
      return false;
    }
  });
  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as { standalone?: boolean }).standalone === true);
  const isIos =
    typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> });
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const res = await installPrompt.userChoice;
    if (res.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  const dismissInstallBanner = () => {
    setInstallBannerDismissed(true);
    try {
      localStorage.setItem('pachangapp_install_dismissed_v1', '1');
    } catch {}
  };

  // Cargar previsión del tiempo de Pamplona (7 días gratis con Open-Meteo)
  useEffect(() => {
    fetchPamplonaWeather().then((data) => {
      if (Object.keys(data).length > 0) setWeatherByDate(data);
    });
  }, []);

  // Recordar posición vertical del scroll al recargar la página/app
  useEffect(() => {
    try {
      const savedY = localStorage.getItem('pachangapp_page_scroll_y_v1');
      if (savedY) {
        const y = Number(savedY) || 0;
        if (y > 0) {
          requestAnimationFrame(() => window.scrollTo(0, y));
        }
      }
    } catch {}

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        try {
          localStorage.setItem('pachangapp_page_scroll_y_v1', String(Math.round(window.scrollY)));
        } catch {}
        ticking = false;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Sincronización en tiempo real con Supabase (si está configurado)
  useEffect(() => {
    if (!isCloudEnabled || !supabase) return;

    const loadAllCloud = async () => {
      const [cCourts, cPlayers, cMessages, cReports] = await Promise.all([
        fetchCloudCourts(),
        fetchCloudPlayers(),
        fetchCloudMessages(),
        fetchCloudReports(),
      ]);
      if (cCourts && cCourts.length > 0) {
        const syncedCourts = syncOfficialCourts(cCourts);
        setCourts(syncedCourts);
        saveStoredCourts(syncedCourts);
        // Eliminar de Supabase cualquier duplicado custom antiguo de Ermitagaña
        cCourts.forEach((rc) => {
          if (rc.isCustom && rc.id !== 'ermitagana') {
            const norm = rc.name
              .toLowerCase()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '');
            if (norm.includes('ermitagana')) {
              deleteCloudCourt(rc.id);
            }
          }
        });
        // Si Supabase no tenía una cancha oficial nueva o tenía una foto antigua, sincronizarla en la nube
        syncedCourts.forEach((sc) => {
          const raw = cCourts.find((rc) => rc.id === sc.id);
          if (!raw || raw.photoUrl !== sc.photoUrl) {
            upsertCloudCourt(sc);
          }
        });
      } else if (cCourts && cCourts.length === 0) {
        courts.forEach((c) => upsertCloudCourt(c));
      }
      if (cPlayers) {
        const validCloud = filterValidPlayers(cPlayers);
        setPlayers(validCloud);
        saveStoredPlayers(validCloud);
      }
      if (cMessages) {
        const validMessages = filterValidMessages(cMessages);
        const expiredIds = cMessages.filter((m) => !isMessageValid(m)).map((m) => m.id);
        if (expiredIds.length > 0) {
          deleteCloudMessages(expiredIds);
        }
        setMessages(validMessages);
        saveStoredMessages(validMessages);
      }
      if (cReports) {
        setReports(cReports);
        saveStoredReports(cReports);
      }
    };

    loadAllCloud();

    const channel = supabase
      .channel('pachangapp-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'players' }, () => {
        fetchCloudPlayers().then((d) => {
          if (d) {
            const validCloud = filterValidPlayers(d);
            setPlayers(validCloud);
            saveStoredPlayers(validCloud);
          }
        });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'courts' }, () => {
        fetchCloudCourts().then((d) => {
          if (d && d.length > 0) {
            const synced = syncOfficialCourts(d);
            setCourts(synced);
            saveStoredCourts(synced);
          }
        });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => {
        fetchCloudMessages().then((d) => {
          if (d) {
            const validMessages = filterValidMessages(d);
            const expiredIds = d.filter((m) => !isMessageValid(m)).map((m) => m.id);
            if (expiredIds.length > 0) {
              deleteCloudMessages(expiredIds);
            }
            setMessages(validMessages);
            saveStoredMessages(validMessages);
          }
        });
      })
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, []);

  const normalizedUserNick = user.nick.trim().toLowerCase();

  // Compromiso activo del usuario para el deporte actual (ordenado por fecha más cercana)
  const userActiveCommitment = [...players]
    .sort((a, b) => `${a.targetDate} ${a.targetTime}`.localeCompare(`${b.targetDate} ${b.targetTime}`))
    .find(
      (p) =>
        ((p.userId && p.userId === user.id) || p.nick.trim().toLowerCase() === normalizedUserNick) &&
        p.status === 'committed' &&
        p.sport === sportMode &&
        (p.targetDate === selectedDate || p.targetDate >= getTodayDateString())
    );

  // Última confirmación en pista del usuario hoy
  const userLastConfirmed = players.find(
    (p) =>
      ((p.userId && p.userId === user.id) || p.nick.trim().toLowerCase() === normalizedUserNick) &&
      p.status === 'confirmed' &&
      p.confirmedAt &&
      p.targetDate === getTodayDateString()
  );

  // Regla de 4 horas tras confirmar con GPS
  const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;
  const isCooldownActive =
    userLastConfirmed &&
    userLastConfirmed.confirmedAt &&
    Date.now() - userLastConfirmed.confirmedAt < FOUR_HOURS_MS;

  const cooldownRemainingHours = userLastConfirmed?.confirmedAt
    ? Math.ceil((userLastConfirmed.confirmedAt + FOUR_HOURS_MS - Date.now()) / (1000 * 60 * 60))
    : 0;

  // Canchas del deporte activo (las creadas por usuarios en estado 'pending' solo las ve su creador y el DEV)
  const sportCourts = courts.filter((c) => {
    if (!c.sports.includes(sportMode)) return false;
    if (c.approvalStatus === 'pending') {
      return (
        user.isDeveloper ||
        (c.createdByUserId && c.createdByUserId === user.id) ||
        (c.createdBy && c.createdBy.trim().toLowerCase() === normalizedUserNick)
      );
    }
    return true;
  });
  const visibleCourts = sportCourts.filter((c) => {
    if (filterFavoritesOnly && !user.favoriteCourtIds.includes(c.id)) return false;
    if (filterLightingOnly && !c.lighting) return false;
    return true;
  });

  const selectedCourt =
    sportCourts.find((c) => c.id === selectedCourtId) ||
    visibleCourts[0] ||
    sportCourts[0] ||
    courts[0];

  // Jugadores filtrados para la cancha actual, fecha y deporte activo
  const filteredPlayers = players.filter((p) => {
    const matchesCourt = p.courtId === selectedCourt.id;
    const matchesDate = p.targetDate === selectedDate;
    const matchesSport = p.sport === sportMode;
    return matchesCourt && matchesDate && matchesSport;
  });

  // Helper para filtrar mensajes por cancha y deporte activo
  const getCourtMessagesForSport = (courtId: string) =>
    messages.filter((m) => {
      if (m.courtId !== courtId) return false;
      if (m.sport) return m.sport === sportMode;
      if (m.text.startsWith('🏀')) return sportMode === 'basket';
      if (m.text.startsWith('⚽')) return sportMode === 'futbol';
      return true;
    });

  // Contar mensajes sin leer en un chat concreto (solo de otros usuarios)
  const getUnreadCountForCourt = (courtId: string) => {
    const key = `${courtId}_${sportMode}`;
    const lastSeen = chatSeenMap[key] || 0;
    return getCourtMessagesForSport(courtId).filter((m) => {
      const isMine =
        (m.senderId && m.senderId === user.id) ||
        m.senderNick.trim().toLowerCase() === normalizedUserNick;
      return !isMine && m.timestamp > lastSeen;
    }).length;
  };

  const totalUnreadChatsForSport = sportCourts.reduce(
    (sum, c) => sum + getUnreadCountForCourt(c.id),
    0
  );

  // Marcar como leído el chat abierto automáticamente al entrar en Mis Citas
  useEffect(() => {
    if (activeTab === 'commitments') {
      if (userActiveCommitment) {
        markChatSeen(userActiveCommitment.courtId, sportMode);
      }
      if (openOtherChatCourtId) {
        markChatSeen(openOtherChatCourtId, sportMode);
      }
    }
  }, [activeTab, openOtherChatCourtId, userActiveCommitment?.courtId, sportMode, messages.length]);

  const sortedPlayers = [...filteredPlayers].sort((a, b) => {
    if (a.status === 'confirmed' && b.status !== 'confirmed') return -1;
    if (a.status !== 'confirmed' && b.status === 'confirmed') return 1;
    return a.targetTime.localeCompare(b.targetTime);
  });

  // Resumen agrupado por hora para ver de un vistazo cuándo hay partido
  const timeSummary = Object.entries(
    filteredPlayers.reduce<Record<string, number>>((acc, p) => {
      acc[p.targetTime] = (acc[p.targetTime] || 0) + 1 + (p.extraFriends || 0);
      return acc;
    }, {})
  ).sort(([a], [b]) => a.localeCompare(b));

  // Toggle de favorito
  const handleToggleFavorite = (courtId: string) => {
    const isFav = user.favoriteCourtIds.includes(courtId);
    const updatedFavs = isFav
      ? user.favoriteCourtIds.filter((id) => id !== courtId)
      : [...user.favoriteCourtIds, courtId];

    const updatedUser = { ...user, favoriteCourtIds: updatedFavs };
    setUser(updatedUser);
    saveUserProfile(updatedUser);
  };

  // Añadir cancha (nace pendiente de revisión DEV salvo que la cree el propio DEV)
  const handleAddCourt = (newCourt: Court) => {
    const courtWithModeration: Court = {
      ...newCourt,
      createdByUserId: user.id,
      approvalStatus: user.isDeveloper ? 'approved' : 'pending',
    };
    const updated = [courtWithModeration, ...courts];
    setCourts(updated);
    saveStoredCourts(updated);
    setSelectedCourtId(courtWithModeration.id);
    upsertCloudCourt(courtWithModeration);

    // Notificación automática al buzón del desarrollador
    const autoReport: ReportItem = {
      id: 'rep_' + Date.now(),
      userId: user.id,
      userNick: user.nick,
      courtId: courtWithModeration.id,
      category: 'sugerencia',
      message: `¡Nueva cancha pendiente de aprobación! "${courtWithModeration.name}" en ${courtWithModeration.neighborhood}. Creada por ${user.nick}.`,
      createdAt: Date.now(),
      status: 'pendiente',
    };
    const updatedReports = [autoReport, ...reports];
    setReports(updatedReports);
    saveStoredReports(updatedReports);
    upsertCloudReport(autoReport);
  };

  // Eliminar / Rechazar cancha (para DEV)
  const handleDeleteCourt = (courtId: string) => {
    const updated = courts.filter((c) => c.id !== courtId);
    setCourts(updated);
    saveStoredCourts(updated);
    deleteCloudCourt(courtId);
    if (selectedCourtId === courtId) {
      setSelectedCourtId(updated[0]?.id || 'biurdana');
    }
  };

  // Ejecución de compromiso
  const executeJoin = (data: {
    sport: SportType;
    targetTime: string;
    nick: string;
    avatarUrl?: string;
    notes?: string;
    extraFriends?: number;
    hasBall?: boolean;
    courtId: string;
  }) => {
    const newRecord: PlayerRecord = {
      id: 'player_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      userId: user.id,
      nick: data.nick,
      avatarUrl: data.avatarUrl || user.avatarUrl,
      courtId: data.courtId,
      sport: data.sport,
      targetTime: data.targetTime,
      targetDate: selectedDate,
      timestamp: Date.now(),
      status: 'committed',
      reliabilityScore: user.reliabilityScore,
      courtAttendanceCount: user.courtStats[data.courtId] || 0,
      notes: data.notes,
      extraFriends: data.extraFriends || 0,
      hasBall: data.hasBall || false,
    };

    const previousToRemove = players.filter(
      (p) =>
        p.nick === user.nick &&
        p.status === 'committed' &&
        p.sport === data.sport &&
        p.targetDate === selectedDate
    );
    previousToRemove.forEach((p) => deleteCloudPlayer(p.id));

    const cleaned = players.filter(
      (p) =>
        !(
          p.nick === user.nick &&
          p.status === 'committed' &&
          p.sport === data.sport &&
          p.targetDate === selectedDate
        )
    );

    const updatedPlayers = [newRecord, ...cleaned];
    setPlayers(updatedPlayers);
    saveStoredPlayers(updatedPlayers);
    upsertCloudPlayer(newRecord);
    triggerHaptic('success');

    // Registrar compromiso pendiente para control de no-confirmación (-5 pts si caduca sin confirmar GPS)
    const replacedIds = new Set(previousToRemove.map((p) => p.id));
    const courtObj = courts.find((c) => c.id === data.courtId);
    const nextPending = [
      ...loadPendingCommitments().filter((item) => !replacedIds.has(item.id)),
      {
        id: newRecord.id,
        courtName: courtObj?.name || data.courtId,
        targetDate: selectedDate,
        targetTime: data.targetTime,
      },
    ];
    savePendingCommitments(nextPending);

    const friendsText = data.extraFriends && data.extraFriends > 0 ? ` (+${data.extraFriends} amigos)` : '';
    // Mensaje automático en el chat de la cancha
    const [tYear, tMonth, tDay] = selectedDate.split('-').map(Number);
    const [tHour, tMin] = data.targetTime.split(':').map(Number);
    const matchExpiresAt = new Date(tYear, tMonth - 1, tDay, tHour, tMin, 0, 0).getTime() + 2 * 60 * 60 * 1000;
    const sportEmoji = data.sport === 'basket' ? '🏀' : '⚽';
    const dayText = selectedDate === getTodayDateString() ? 'hoy' : `el ${String(tDay).padStart(2, '0')}/${String(tMonth).padStart(2, '0')}`;

    const sysMsg: ChatMessage = {
      id: 'msg_sys_' + Date.now(),
      courtId: data.courtId,
      sport: data.sport,
      senderId: user.id,
      senderNick: data.nick,
      senderAvatar: data.avatarUrl || user.avatarUrl,
      text: `${sportEmoji} Apuntado ${dayText} a las ${data.targetTime}${friendsText}${data.notes ? ` ("${data.notes}")` : ''}`,
      timestamp: Date.now(),
      isSystem: true,
      expiresAt: matchExpiresAt,
    };
    const updatedMessages = filterValidMessages([...messages, sysMsg]);
    setMessages(updatedMessages);
    saveStoredMessages(updatedMessages);
    insertCloudMessage(sysMsg);

    if (data.nick !== user.nick) {
      const updatedUser = { ...user, nick: data.nick };
      setUser(updatedUser);
      saveUserProfile(updatedUser);
    }
  };

  const handleJoinRequested = (data: {
    sport: SportType;
    targetTime: string;
    nick: string;
    avatarUrl?: string;
    notes?: string;
    extraFriends?: number;
    hasBall?: boolean;
  }) => {
    if (userActiveCommitment && selectedDate === getTodayDateString()) {
      setPendingNewCommitment({
        ...data,
        courtId: selectedCourt.id,
      });
      return;
    }

    executeJoin({
      ...data,
      courtId: selectedCourt.id,
    });
  };

  const handleConfirmCancel = (playerId: string) => {
    const targetPlayer = players.find((p) => p.id === playerId);
    const updatedPlayers = players.filter((p) => p.id !== playerId);
    setPlayers(updatedPlayers);
    saveStoredPlayers(updatedPlayers);
    deleteCloudPlayer(playerId);
    savePendingCommitments(loadPendingCommitments().filter((item) => item.id !== playerId));

    // Cancelar con más de 1 hora de antelación es gratis (0 pts); a última hora resta -3 pts
    let penalty = 0;
    if (targetPlayer) {
      const [y, m, d] = targetPlayer.targetDate.split('-').map(Number);
      const [hh, mm] = targetPlayer.targetTime.split(':').map(Number);
      const targetMs = new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
      const minutesLeft = (targetMs - Date.now()) / (1000 * 60);
      if (minutesLeft <= 60) {
        penalty = 3;
      }
    }

    if (penalty > 0) {
      const newScore = Math.max(0, user.reliabilityScore - penalty);
      const updatedUser = { ...user, reliabilityScore: newScore };
      setUser(updatedUser);
      saveUserProfile(updatedUser);

      const courtName = courts.find((c) => c.id === targetPlayer?.courtId)?.name || 'la pista';
      pushNotification({
        type: 'cancel',
        title: 'Cancelación a última hora',
        message: `Cancelaste tu cita en ${courtName} con menos de 1 hora de antelación.`,
        pointsDelta: -penalty,
      });
    }
  };

  const handleChangeTime = (playerId: string, newTime: string) => {
    const updatedPlayers = players.map((p) => {
      if (p.id === playerId) {
        const updated = { ...p, targetTime: newTime };
        upsertCloudPlayer(updated);
        return updated;
      }
      return p;
    });
    setPlayers(updatedPlayers);
    saveStoredPlayers(updatedPlayers);
    savePendingCommitments(
      loadPendingCommitments().map((item) =>
        item.id === playerId ? { ...item, targetTime: newTime } : item
      )
    );
  };

  const handleConfirmGpsSuccess = (
    playerId: string,
    pointsDelta: number,
    courtId: string
  ) => {
    const updatedPlayers = players.map((p) => {
      if (p.id === playerId) {
        const updated = {
          ...p,
          status: 'confirmed' as const,
          confirmedAt: Date.now(),
          reliabilityScore: Math.max(0, p.reliabilityScore + pointsDelta),
          courtAttendanceCount: (p.courtAttendanceCount || 0) + 1,
        };
        upsertCloudPlayer(updated);
        return updated;
      }
      return p;
    });

    setPlayers(updatedPlayers);
    saveStoredPlayers(updatedPlayers);
    savePendingCommitments(loadPendingCommitments().filter((item) => item.id !== playerId));

    const prevTier = getReliabilityTier(user.reliabilityScore);
    const nextScore = Math.max(0, user.reliabilityScore + pointsDelta);
    const nextTier = getReliabilityTier(nextScore);

    // Calcular racha semanal (#35)
    const getWeekKey = (d: Date) => {
      const utc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
      const dayNum = utc.getUTCDay() || 7;
      utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
      const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
      const weekNo = Math.ceil((((utc.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
      return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
    };
    const nowDate = new Date();
    const thisWeek = getWeekKey(nowDate);
    const prevWeek = getWeekKey(new Date(nowDate.getTime() - 7 * 86400000));
    let nextStreak = user.weeklyStreak || 0;
    if (user.lastPlayedWeek === thisWeek) {
      nextStreak = Math.max(1, nextStreak);
    } else if (user.lastPlayedWeek === prevWeek) {
      nextStreak = nextStreak + 1;
    } else {
      nextStreak = 1;
    }

    const currentCount = user.courtStats[courtId] || 0;
    const updatedUser: UserProfile = {
      ...user,
      reliabilityScore: nextScore,
      weeklyStreak: nextStreak,
      lastPlayedWeek: thisWeek,
      courtStats: {
        ...user.courtStats,
        [courtId]: currentCount + 1,
      },
    };
    setUser(updatedUser);
    saveUserProfile(updatedUser);

    // Celebración cinemática (#13) si sube a un escudo metálico superior
    if (nextTier.minPoints > prevTier.minPoints) {
      setRankUpState({ tier: nextTier, score: nextScore });
      triggerHaptic('success');
    }

    const courtName = courts.find((c) => c.id === courtId)?.name || 'la pista';
    pushNotification({
      type: 'points',
      title: 'Asistencia confirmada (GPS)',
      message: `Confirmaste tu llegada en ${courtName}. ¡Buen partido!`,
      pointsDelta,
    });

    // Notificación de voto MVP (#38) si hubo otros jugadores apuntados en esa pista hoy
    const todayStr = getTodayDateString();
    const teammates = Array.from(
      new Set(
        updatedPlayers
          .filter(
            (p) =>
              p.courtId === courtId &&
              p.targetDate === todayStr &&
              p.nick.trim().toLowerCase() !== normalizedUserNick
          )
          .map((p) => p.nick.trim())
      )
    ).slice(0, 6);

    if (teammates.length > 0) {
      pushNotification({
        type: 'mvp_vote',
        title: `¿Quién fue el MVP en ${courtName.replace('Pistas de ', '').replace('Canchas de ', '')}?`,
        message: 'Elige a un compañero de hoy por su buen rollo o partidazo:',
        mvpCandidates: teammates,
      });
    }
  };

  // Seguir / dejar de seguir colegas (#39)
  const handleToggleFollow = (targetNick: string) => {
    const norm = targetNick.trim().toLowerCase();
    const current = user.followingNicks || [];
    const exists = current.includes(norm);
    const nextFollowing = exists ? current.filter((n) => n !== norm) : [...current, norm];
    const updatedUser: UserProfile = { ...user, followingNicks: nextFollowing };
    setUser(updatedUser);
    saveUserProfile(updatedUser);
    triggerHaptic('tick');
  };

  // Registrar voto MVP en la campanita (#38)
  const handleVoteMvp = (notifId: string, candidateNick: string) => {
    setNotifications((prev) => {
      const next = prev.map((n) =>
        n.id === notifId ? { ...n, mvpVotedFor: candidateNick, read: true } : n
      );
      saveNotifications(next);
      return next;
    });
    triggerHaptic('success');
  };

  const handleSendMessage = (msg: ChatMessage) => {
    const updated = filterValidMessages([...messages, msg]);
    setMessages(updated);
    saveStoredMessages(updated);
    insertCloudMessage(msg);
  };

  const handleSendReport = (rep: Omit<ReportItem, 'id' | 'createdAt' | 'status'>) => {
    const newReport: ReportItem = {
      ...rep,
      id: 'rep_' + Date.now(),
      createdAt: Date.now(),
      status: 'pendiente',
    };
    const updated = [newReport, ...reports];
    setReports(updated);
    saveStoredReports(updated);
    upsertCloudReport(newReport);
  };

  const handleResolveReport = (reportId: string) => {
    const updated = reports.filter((r) => r.id !== reportId);
    setReports(updated);
    saveStoredReports(updated);
    deleteCloudReport(reportId);
  };

  // Moderación DEV: retirar foto de perfil inapropiada de un jugador (local + Supabase)
  const handleRemovePlayerAvatar = (targetNick: string, targetUserId?: string) => {
    const norm = targetNick.trim().toLowerCase();
    const updatedPlayers = players.map((p) => {
      const matches =
        (targetUserId && p.userId === targetUserId) ||
        p.nick.trim().toLowerCase() === norm;
      if (matches) {
        const nextP = { ...p, avatarUrl: p.sport === 'basket' ? '🏀' : '⚽' };
        upsertCloudPlayer(nextP);
        return nextP;
      }
      return p;
    });
    setPlayers(updatedPlayers);
    saveStoredPlayers(updatedPlayers);

    const updatedMsgs = messages.map((m) => {
      const matches =
        (targetUserId && m.senderId === targetUserId) ||
        m.senderNick.trim().toLowerCase() === norm;
      if (matches) {
        const nextM = { ...m, senderAvatar: m.sport === 'basket' ? '🏀' : '⚽' };
        upsertCloudMessage(nextM);
        return nextM;
      }
      return m;
    });
    setMessages(updatedMsgs);
    saveStoredMessages(updatedMsgs);
  };

  const activeCommitmentCourt = userActiveCommitment
    ? courts.find((c) => c.id === userActiveCommitment.courtId) || selectedCourt
    : selectedCourt;

  // Moderación DEV: aprobar una cancha pendiente para que sea pública para todos
  const handleApproveCourt = (courtId: string) => {
    const updated = courts.map((c) => {
      if (c.id === courtId) {
        const next: Court = { ...c, approvalStatus: 'approved' };
        upsertCloudCourt(next);
        return next;
      }
      return c;
    });
    setCourts(updated);
    saveStoredCourts(updated);
    triggerHaptic('success');
  };

  // Detección silenciosa en radio GPS (<= 150m) si tienes cita hoy y permiso concedido
  useEffect(() => {
    if (!userActiveCommitment || userActiveCommitment.targetDate !== getTodayDateString()) {
      setGpsNearbyDistance(null);
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;

    const checkProximity = () => {
      const checkPos = () => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const dist = calculateDistanceMeters(
              pos.coords.latitude,
              pos.coords.longitude,
              activeCommitmentCourt.coordinates.lat,
              activeCommitmentCourt.coordinates.lng
            );
            setGpsNearbyDistance(dist <= 150 ? dist : null);
          },
          () => {},
          { enableHighAccuracy: true, timeout: 6000, maximumAge: 30000 }
        );
      };

      // Solo consultar automáticamente si el usuario ya concedió permiso (no molestar con popups)
      if (navigator.permissions && typeof navigator.permissions.query === 'function') {
        navigator.permissions
          .query({ name: 'geolocation' as PermissionName })
          .then((status) => {
            if (status.state === 'granted') checkPos();
          })
          .catch(() => {});
      }
    };

    checkProximity();
    const onVisible = () => {
      if (document.visibilityState === 'visible') checkProximity();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [userActiveCommitment?.id, userActiveCommitment?.targetDate, activeCommitmentCourt.id]);

  // Botón físico Atrás en Android/móvil: cierra el modal superior en vez de sacar de la app
  const openModalCount =
    (isTutorialOpen ? 1 : 0) +
    (isInfoOpen ? 1 : 0) +
    (isSettingsOpen ? 1 : 0) +
    (isNotificationsOpen ? 1 : 0) +
    (isJoinOpen ? 1 : 0) +
    (isAddCourtOpen ? 1 : 0) +
    (gpsModalTarget ? 1 : 0) +
    (cancelModalTarget ? 1 : 0) +
    (pendingNewCommitment ? 1 : 0) +
    (rankUpState ? 1 : 0) +
    (miniProfilePlayer ? 1 : 0);

  const prevModalCountRef = useRef(0);
  useEffect(() => {
    if (openModalCount > prevModalCountRef.current) {
      try {
        window.history.pushState({ pachangModal: openModalCount }, '');
      } catch {}
    }
    prevModalCountRef.current = openModalCount;
  }, [openModalCount]);

  useEffect(() => {
    const onPopState = () => {
      if (rankUpState) {
        setRankUpState(null);
      } else if (miniProfilePlayer) {
        setMiniProfilePlayer(null);
      } else if (isTutorialOpen) {
        setIsTutorialOpen(false);
      } else if (isInfoOpen) {
        setIsInfoOpen(false);
      } else if (isSettingsOpen) {
        setIsSettingsOpen(false);
      } else if (isNotificationsOpen) {
        setIsNotificationsOpen(false);
      } else if (gpsModalTarget) {
        setGpsModalTarget(null);
      } else if (cancelModalTarget) {
        setCancelModalTarget(null);
      } else if (pendingNewCommitment) {
        setPendingNewCommitment(null);
      } else if (isAddCourtOpen) {
        setIsAddCourtOpen(false);
      } else if (isJoinOpen) {
        setIsJoinOpen(false);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [
    rankUpState,
    miniProfilePlayer,
    isTutorialOpen,
    isInfoOpen,
    isSettingsOpen,
    isNotificationsOpen,
    gpsModalTarget,
    cancelModalTarget,
    pendingNewCommitment,
    isAddCourtOpen,
    isJoinOpen,
  ]);

  if (!isRegistered) {
    return (
      <Suspense fallback={null}>
        <OnboardingScreen
          courts={courts}
          onComplete={(newProfile, preferredSport) => {
            setUser(newProfile);
            saveUserProfile(newProfile);
            setSportMode(preferredSport === 'basket' ? 'basket' : 'futbol');
            if (newProfile.favoriteCourtIds[0]) {
              setSelectedCourtId(newProfile.favoriteCourtIds[0]);
            }
            setIsRegistered(true);
          }}
        />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen text-zinc-100 flex flex-col pb-28 overflow-x-hidden">
      {/* Navbar Superior */}
      <Header
        user={user}
        theme={theme}
        sportMode={sportMode}
        unreadNotifications={unreadNotificationsCount}
        onToggleTheme={toggleTheme}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        onOpenInfo={() => setIsInfoOpen(true)}
        onOpenProfile={() => setActiveTab('profile')}
      />

      <main className="flex-1 max-w-xl w-full mx-auto px-3 sm:px-4 py-3 space-y-4">
        {/* Banner automático de nueva versión disponible (sin desinstalar la app) */}
        {updateAvailable && (
          <div className="px-3.5 py-2.5 rounded-2xl bg-[var(--accent)]/15 border-2 border-[var(--accent)] text-white text-xs font-bold flex items-center justify-between gap-2 shadow-lg animate-tab-enter">
            <div className="min-w-0">
              <span className="block text-[11px] font-black uppercase tracking-wider text-[var(--accent)]">
                🚀 {lang === 'en' ? 'New update available!' : '¡Nueva actualización lista!'}
              </span>
              <span className="text-[11px] text-zinc-200 truncate block">
                {lang === 'en'
                  ? 'Tap to load the latest version right here.'
                  : 'Pulsa para actualizar la app sin desinstalar.'}
              </span>
            </div>
            <button
              type="button"
              disabled={updatingApp}
              onClick={() => {
                triggerHaptic('success');
                setUpdatingApp(true);
                applyAppUpdate();
              }}
              className="px-3 py-1.5 rounded-xl bg-[var(--accent)] text-black font-black text-[11px] uppercase tracking-wider shrink-0 cursor-pointer disabled:opacity-60"
            >
              {updatingApp
                ? lang === 'en'
                  ? 'Updating...'
                  : 'Actualizando...'
                : lang === 'en'
                ? 'Update'
                : 'Actualizar'}
            </button>
          </div>
        )}

        {/* Aviso automático cuando el usuario está dentro del radio GPS (<= 150m) de su cita */}
        {userActiveCommitment && gpsNearbyDistance !== null && !gpsBannerDismissed && (
          <div className="px-3.5 py-2.5 rounded-2xl bg-[var(--accent)]/15 border-2 border-[var(--accent)] text-white text-xs font-bold flex items-center justify-between gap-2 shadow-lg animate-tab-enter">
            <div className="min-w-0">
              <span className="block text-[11px] font-black uppercase tracking-wider text-[var(--accent)]">
                📍 {lang === 'en' ? `You're at the court (${gpsNearbyDistance}m)!` : `¡Estás en la pista (${gpsNearbyDistance}m)!`}
              </span>
              <span className="text-[11px] text-zinc-200 truncate block">
                {activeCommitmentCourt.name}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setGpsModalTarget(userActiveCommitment)}
                className="px-3 py-1.5 rounded-xl bg-[var(--accent)] text-black font-black text-[10px] uppercase tracking-wider cursor-pointer active:scale-95"
              >
                {lang === 'en' ? 'Check in' : 'Confirmar'}
              </button>
              <button
                type="button"
                onClick={() => setGpsBannerDismissed(true)}
                className="p-1 text-zinc-400 hover:text-white cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Aviso discreto si caducó alguna cita sin confirmar GPS (-5 pts) */}
        {noShowNotice && (
          <div className="px-3.5 py-2.5 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-start justify-between gap-2">
            <span>⚠️ {noShowNotice}</span>
            <button
              type="button"
              onClick={() => setNoShowNotice(null)}
              className="p-0.5 text-rose-300 hover:text-white cursor-pointer shrink-0"
              title="Cerrar aviso"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {/* Switch global Modo Fútbol (verde) ↔ Modo Basket (naranja) con balón giratorio en cúpula */}
        {(activeTab === 'explore' || activeTab === 'commitments') && (
          <div data-tour="sport-switch">
            <SportHorizonSwitch sportMode={sportMode} onSelectSport={setSportMode} />
          </div>
        )}

        {/* ==================== TAB 1: EXPLORAR ==================== */}
        {activeTab === 'explore' && (
          <div className="space-y-4 animate-tab-enter">
            {/* Header de Exploración en tarjeta con borde blanco neón estilo faro */}
            <div data-tour="explore-filters" className="p-3 rounded-3xl bg-[#0c0f14] neon-headlight">
              <ExploreHeader
                days={days7}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                viewMode={viewMode}
                onSelectViewMode={setViewMode}
                filterFavoritesOnly={filterFavoritesOnly}
                onToggleFavoritesOnly={() => setFilterFavoritesOnly(!filterFavoritesOnly)}
                filterLightingOnly={filterLightingOnly}
                onToggleLightingOnly={() => setFilterLightingOnly((prev) => !prev)}
                weatherByDate={weatherByDate}
              />
            </div>

            {/* Aviso de Cooldown si ya confirmó recientemente */}
            {isCooldownActive && selectedDate === getTodayDateString() && (
              <div className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center gap-2.5 text-xs text-zinc-300">
                <Clock className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>
                  Has confirmado asistencia recientemente. Podrás apuntarte a otra pachanga en <strong>{cooldownRemainingHours} horas</strong>.
                </span>
              </div>
            )}

            {/* Banner discreto para instalar como App en el móvil */}
            {!isStandalone && !installBannerDismissed && (installPrompt || isIos) && (
              <div className="px-3 py-2.5 rounded-2xl bg-[var(--accent)]/12 border border-[var(--accent)]/30 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Download className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  <span className="text-zinc-200 font-medium truncate">
                    {installPrompt
                      ? 'Instala PachangAPP en tu móvil'
                      : 'iPhone: pulsa Compartir → Añadir a inicio'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {installPrompt && (
                    <button
                      type="button"
                      onClick={handleInstallPwa}
                      className="px-2.5 py-1 rounded-xl bg-[var(--accent)] text-black font-black text-[10px] uppercase cursor-pointer"
                    >
                      Instalar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={dismissInstallBanner}
                    className="p-1 text-zinc-400 hover:text-white cursor-pointer"
                    title="Ocultar aviso"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Vista MAPA vs Vista TARJETAS */}
            <div data-tour="court-selector">
            {viewMode === 'map' ? (
              <Suspense
                fallback={
                  <div className="h-[340px] rounded-3xl bg-[#0c0f14] border border-zinc-800 flex items-center justify-center text-xs text-zinc-400 font-bold">
                    Cargando mapa de pistas...
                  </div>
                }
              >
                <CourtMap
                  courts={visibleCourts}
                  selectedCourtId={selectedCourt.id}
                  onSelectCourt={setSelectedCourtId}
                  players={players.filter((p) => p.targetDate === selectedDate && p.sport === sportMode)}
                  sportMode={sportMode}
                  onOpenAddCourt={() => setIsAddCourtOpen(true)}
                  onViewportChange={(center, zoom) => setMapViewport({ center, zoom })}
                />
              </Suspense>
            ) : (
              <CourtSelector
                courts={visibleCourts}
                selectedCourtId={selectedCourt.id}
                onSelectCourt={setSelectedCourtId}
                players={players.filter((p) => p.targetDate === selectedDate && p.sport === sportMode)}
                sportMode={sportMode}
                onResetFavorites={() => setFilterFavoritesOnly(false)}
              />
            )}
            </div>

            {/* Bloque UNIFICADO con borde blanco neón estilo faro (Cancha + Apuntados + Chat) con caída en eje Z al cambiar */}
            <div
              key={`${sportMode}-${selectedCourt.id}`}
              className="rounded-3xl bg-[#0c0f14] neon-headlight overflow-hidden animate-brick-drop"
            >
              {/* Ficha Visual de la Cancha Seleccionada con Foto Real y botón Fav */}
              <CourtHero
                court={selectedCourt}
                sportMode={sportMode}
                isFavorite={user.favoriteCourtIds.includes(selectedCourt.id)}
                onToggleFavorite={() => handleToggleFavorite(selectedCourt.id)}
                embedded={true}
                onReportCourt={(c, reason) =>
                  handleSendReport({
                    userId: user.id,
                    userNick: user.nick,
                    courtId: c.id,
                    category: 'cancha_rota',
                    message: `Reporte en "${c.name}": ${reason}`,
                  })
                }
              />

              {/* Tablón de apuntados integrado en el mismo cuadro */}
              <div className="p-3.5 border-t border-zinc-800/80 space-y-3">
                <div className="space-y-2 px-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Users className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      <span className="text-xs font-black uppercase tracking-widest text-zinc-300 truncate">
                        QUIÉNES VAN // {selectedCourt.name.replace('Pistas de ', '').replace('Canchas de ', '').replace('Pistas Deportivas ', '')}
                      </span>
                    </div>
                    <span
                      key={sortedPlayers.reduce((sum, p) => sum + 1 + (p.extraFriends || 0), 0)}
                      className="px-2 py-0.5 rounded-lg bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30 text-[10px] font-black shrink-0 animate-score-pop"
                    >
                      {sortedPlayers.reduce((sum, p) => sum + 1 + (p.extraFriends || 0), 0)} PERS.
                    </span>
                  </div>

                  {/* Aviso discreto si la cancha está pendiente de aprobación DEV */}
                  {selectedCourt.approvalStatus === 'pending' && (
                    <div className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-200 text-[10px] font-bold">
                      ⏳ {lang === 'en' ? 'Pending admin verification (only visible to you for now)' : 'Pendiente de verificación (de momento solo visible para ti)'}
                    </div>
                  )}

                  {/* Indicador visual de cabezas 3D (apuntados vs vacías + confirmados con visto) */}
                  <MatchCapacityBar
                    sportMode={sportMode}
                    totalSignedUp={sortedPlayers.reduce((sum, p) => sum + 1 + (p.extraFriends || 0), 0)}
                    confirmedCount={sortedPlayers
                      .filter((p) => p.status === 'confirmed')
                      .reduce((sum, p) => sum + 1 + (p.extraFriends || 0), 0)}
                  />

                  {/* Indicador destacado de Balón asegurado (#3) */}
                  {sortedPlayers.length > 0 && (() => {
                    const ballCarrier = sortedPlayers.find((p) => p.hasBall);
                    const ballEmoji = sportMode === 'basket' ? '🏀' : '⚽';
                    return ballCarrier ? (
                      <div className="px-2.5 py-1.5 rounded-xl bg-[var(--accent)]/12 border border-[var(--accent)]/35 text-[var(--accent)] text-[11px] font-black flex items-center justify-between gap-2">
                        <span>
                          {ballEmoji}{' '}
                          {lang === 'en'
                            ? `Ball secured by ${ballCarrier.nick}`
                            : `Balón asegurado (por ${ballCarrier.nick})`}
                        </span>
                        <span className="text-[9px] uppercase tracking-wider opacity-85">OK</span>
                      </div>
                    ) : (
                      <div className="px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-bold">
                        ⚠️ {lang === 'en' ? 'No one confirmed a ball yet' : 'Nadie ha marcado que lleva balón aún'}
                      </div>
                    );
                  })()}

                  <div className="flex items-center justify-between gap-2">
                    {/* Botón WhatsApp: "Falta gente" */}
                    <button
                      type="button"
                      onClick={() => {
                        const total = sortedPlayers.reduce(
                          (sum, p) => sum + 1 + (p.extraFriends || 0),
                          0
                        );
                        const shareUrl = `${window.location.origin}${window.location.pathname}?court=${selectedCourt.id}&sport=${sportMode}`;
                        const dayLabel = selectedDate === getTodayDateString() ? 'HOY' : selectedDate;
                        const sportEmoji = sportMode === 'basket' ? '🏀' : '⚽';
                        const sportWord = sportMode === 'basket' ? 'basket' : 'fútbol';
                        const msg =
                          total > 0
                            ? `${sportEmoji} ¡Pachanga de ${sportWord} en ${selectedCourt.name} (${dayLabel})! Ya somos ${total} apuntados. ¿Alguien se baja? 👉 ${shareUrl}`
                            : `${sportEmoji} ¿Bajamos a jugar al ${sportWord} en ${selectedCourt.name} (${dayLabel})? Apúntate aquí para ver quién va 👉 ${shareUrl}`;
                        window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-xl bg-[var(--accent)]/20 hover:bg-[var(--accent)]/30 text-[var(--accent)] border border-[var(--accent)]/40 text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer truncate"
                      title="Avisar por WhatsApp si falta gente para completar equipo"
                    >
                      <Share2 className="w-3 h-3 shrink-0" />
                      <span className="truncate">Falta gente (WhatsApp)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                      className="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5 cursor-pointer transition shrink-0"
                      title="Fecha elegida en el selector de arriba (pulsa para cambiar)"
                    >
                      <Calendar className="w-3 h-3 text-[var(--accent)] shrink-0" />
                      <span>{selectedDateLabel}</span>
                    </button>
                  </div>
                </div>

                {/* Resumen rápido por horas */}
                {timeSummary.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {timeSummary.map(([slot, count]) => (
                      <button
                        key={slot}
                        type="button"
                        disabled={Boolean(isCooldownActive && selectedDate === getTodayDateString())}
                        onClick={() => {
                          setJoinDefaultTime(slot);
                          setIsJoinOpen(true);
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-[#0f1318] hover:border-[var(--accent)]/60 border border-zinc-800 text-[11px] font-bold text-zinc-200 flex items-center gap-1.5 shrink-0 cursor-pointer transition disabled:opacity-50"
                        title={`Apuntarte a las ${slot}`}
                      >
                        <span className="text-[var(--accent)] font-black">{slot}</span>
                        <span className="text-zinc-400">· {count} {count === 1 ? 'pers.' : 'pers.'}</span>
                      </button>
                    ))}
                  </div>
                )}

                {sortedPlayers.length === 0 ? (
                  <div className="py-8 px-4 rounded-2xl bg-[#0f1318] border border-zinc-800/80 text-center space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-zinc-900 flex items-center justify-center mx-auto text-3xl shadow-inner border border-zinc-800">
                      {sportMode === 'basket' ? '🏀' : '⚽'}
                    </div>
                    <div>
                      <h3 className="text-sm font-black uppercase tracking-wider text-white">
                        {sportMode === 'basket'
                          ? 'Nadie apuntado al basket para este día'
                          : 'Nadie apuntado al fútbol para este día'}
                      </h3>
                      <p className="text-xs text-zinc-400 max-w-xs mx-auto mt-1">
                        {sportMode === 'basket'
                          ? 'Sé el primero en montar un 3x3 o pachanga de basket en el barrio.'
                          : 'Sé el primero en avisar a la gente del barrio para jugar una pachanga.'}
                      </p>
                    </div>
                    <button
                      disabled={Boolean(isCooldownActive && selectedDate === getTodayDateString())}
                      onClick={() => setIsJoinOpen(true)}
                      className="px-5 py-2.5 bg-gradient-to-r from-[var(--accent)] to-[var(--accent-dark)] hover:brightness-110 text-black font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition active:scale-95 cursor-pointer disabled:opacity-50"
                    >
                      Apuntarme a {selectedCourt.name.replace('Pistas de ', '').replace('Canchas de ', '')}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {sortedPlayers.map((player) => (
                      <PlayerCard
                        key={player.id}
                        player={player}
                        courtName={selectedCourt.name}
                        isCurrentUser={player.nick.trim().toLowerCase() === normalizedUserNick}
                        isFollowing={(user.followingNicks || []).includes(player.nick.trim().toLowerCase())}
                        onToggleFollow={handleToggleFollow}
                        onOpenMiniProfile={setMiniProfilePlayer}
                        onConfirmAtLocation={(p) => setGpsModalTarget(p)}
                        onOpenCancelModal={(p) => setCancelModalTarget(p)}
                        onOpenInfo={() => setIsInfoOpen(true)}
                        onReportAvatar={(p) =>
                          handleSendReport({
                            userId: user.id,
                            userNick: user.nick,
                            courtId: selectedCourt.id,
                            category: 'mal_comportamiento',
                            message: `Foto de perfil inapropiada reportada del jugador "${p.nick}".`,
                          })
                        }
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Escena viva del Chat de la Cancha (campo + corro animado + globo de conversación destacado) */}
              {(() => {
                const courtMsgs = getCourtMessagesForSport(selectedCourt.id);
                const lastMsg = courtMsgs[courtMsgs.length - 1];
                const totalSigned = sortedPlayers.reduce(
                  (sum, p) => sum + 1 + (p.extraFriends || 0),
                  0
                );
                const shortCourt = selectedCourt.name
                  .replace('Pistas de ', '')
                  .replace('Canchas de ', '')
                  .replace('Pistas Deportivas ', '');
                return (
                  <button
                    type="button"
                    data-tour="court-chat"
                    onClick={() => {
                      if (userActiveCommitment?.courtId !== selectedCourt.id) {
                        setOpenOtherChatCourtId(selectedCourt.id);
                      }
                      setActiveTab('commitments');
                    }}
                    className="group relative w-full text-left border-t border-zinc-800/80 overflow-hidden min-h-[244px] flex flex-col justify-between p-3.5 cursor-pointer"
                  >
                    {/* Fondo vivo con montañas, focos públicos y corro creciendo según apuntados */}
                    <CourtChatBackdrop
                      sportMode={sportMode}
                      weather={weatherByDate[getTodayDateString()]}
                      crowdCount={totalSigned}
                    />

                    {/* Globo de conversación saliendo del corro / personita */}
                    <div className="relative z-10 max-w-full">
                      <div className="relative rounded-2xl bg-[#0c0f14]/92 backdrop-blur-md border-2 border-[var(--accent)]/80 group-hover:border-[var(--accent)] px-3.5 py-2.5 shadow-xl transition-all">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <MessageCircle className="w-4 h-4 text-[var(--accent)] shrink-0" />
                            <span className="text-xs font-black uppercase tracking-wider text-white truncate">
                              Chat {sportMode === 'basket' ? '🏀' : '⚽'} {shortCourt}
                            </span>
                            {/* Puntitos animados de conversación */}
                            <span className="inline-flex items-center gap-0.5 shrink-0" aria-hidden="true">
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] animate-chat-dot"
                                style={{ animationDelay: '0s' }}
                              />
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] animate-chat-dot"
                                style={{ animationDelay: '0.2s' }}
                              />
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] animate-chat-dot"
                                style={{ animationDelay: '0.4s' }}
                              />
                            </span>
                          </div>

                          <span className="px-2 py-0.5 rounded-lg bg-[var(--accent)] text-black text-[10px] font-black uppercase tracking-wider flex items-center gap-0.5 shrink-0 shadow-sm">
                            <span>Abrir chat</span>
                            <ChevronRight className="w-3 h-3 stroke-[3]" />
                          </span>
                        </div>

                        <p className="text-xs text-zinc-200 font-medium truncate m-0 mt-1.5">
                          {lastMsg
                            ? `${lastMsg.senderNick}: ${lastMsg.text}`
                            : totalSigned === 0
                            ? '¿Nadie todavía? ¡Sé el primero en apuntarte o escribir aquí!'
                            : '¡Ya hay corro en la pista! Toca para entrar al chat y coordinar.'}
                        </p>

                        <div className="flex items-center gap-1.5 mt-1.5">
                          <span className="px-2 py-0.5 rounded-md bg-zinc-800/90 text-[10px] font-bold text-zinc-300">
                            {courtMsgs.length > 0 ? `${courtMsgs.length} mens.` : 'Sin mensajes aún'}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-[var(--accent)]/15 text-[10px] font-bold text-[var(--accent)] border border-[var(--accent)]/30">
                            {totalSigned === 0
                              ? 'Pista libre'
                              : totalSigned === 1
                              ? '1 en el corro'
                              : `${totalSigned} en el corro`}
                          </span>
                        </div>

                        {/* Rabito del globo apuntando al corro / personita */}
                        <div
                          className={`absolute -bottom-2 w-3.5 h-3.5 rotate-45 bg-[#0c0f14] border-r-2 border-b-2 border-[var(--accent)]/80 ${
                            totalSigned === 0 ? 'left-[38%]' : 'left-1/2 -translate-x-1/2'
                          }`}
                        />
                      </div>
                    </div>

                    {/* Espacio inferior amplio para dejar lucir la pista, los focos, el "?" y los muñequitos sin taparlos */}
                    <div className="relative z-10 h-28 flex items-end justify-end">
                      {totalSigned > 8 && (
                        <span className="px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-md text-[10px] font-black text-[var(--accent)] border border-[var(--accent)]/40">
                          +{totalSigned - 8} más en pista
                        </span>
                      )}
                    </div>
                  </button>
                );
              })()}
            </div>

            {/* Espacio Publicitario */}
            <div className="p-3.5 rounded-2xl bg-[#0c0f14] border border-dashed border-zinc-800 text-center space-y-1">
              <div className="flex items-center justify-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[var(--accent)]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>ESPACIO DE ANUNCIOS & PATROCINIO LOCAL</span>
              </div>
              <p className="text-xs text-zinc-200 font-bold">
                ¿Tienes una tienda deportiva o club en Pamplona?
              </p>
              <p className="text-[10px] text-zinc-400 m-0">
                Llega a cientos de deportistas de tu barrio. Aquí se sitúa el banner oficial.
              </p>
            </div>
          </div>
        )}

        {/* ==================== TAB 2: MIS CITAS & CHAT ==================== */}
        {activeTab === 'commitments' && (
          <div data-tour="commitments-area" className="space-y-4 animate-tab-enter">
            {/* Tarjeta de Compromiso Activo ("Match Pass") + su Chat directo */}
            {userActiveCommitment ? (
              (() => {
                const todayStr = getTodayDateString();
                const tomorrowStr = days7[1]?.dateString;
                const dayBadge =
                  userActiveCommitment.targetDate === todayStr
                    ? lang === 'en'
                      ? 'Your Game · TODAY'
                      : 'Tu Cita · HOY'
                    : tomorrowStr && userActiveCommitment.targetDate === tomorrowStr
                    ? lang === 'en'
                      ? 'Your Game · TOMORROW'
                      : 'Tu Cita · MAÑANA'
                    : `${lang === 'en' ? 'Your Game' : 'Tu Cita'} · ${userActiveCommitment.targetDate.slice(8, 10)}/${userActiveCommitment.targetDate.slice(5, 7)}`;

                // Cuenta atrás en vivo hasta la hora de la cita
                const [cy, cm, cd] = userActiveCommitment.targetDate.split('-').map(Number);
                const [ch, cmin] = userActiveCommitment.targetTime.split(':').map(Number);
                const matchMs = new Date(cy, cm - 1, cd, ch, cmin, 0, 0).getTime();
                const diffMin = Math.round((matchMs - Date.now()) / 60000);
                const countdownText =
                  diffMin > 60
                    ? `${lang === 'en' ? 'In' : 'En'} ${Math.floor(diffMin / 60)}h ${diffMin % 60}m`
                    : diffMin > 0
                    ? `${lang === 'en' ? 'In' : 'En'} ${diffMin} min`
                    : diffMin >= -120
                    ? lang === 'en'
                      ? 'LIVE NOW'
                      : '¡EN JUEGO!'
                    : lang === 'en'
                    ? 'Finished'
                    : 'Finalizado';

                const matchWeather = weatherByDate[userActiveCommitment.targetDate];
                const matchSquad = players.filter(
                  (p) =>
                    p.courtId === userActiveCommitment.courtId &&
                    p.sport === userActiveCommitment.sport &&
                    p.targetDate === userActiveCommitment.targetDate
                );
                const totalSquadCount = matchSquad.reduce(
                  (sum, p) => sum + 1 + (p.extraFriends || 0),
                  0
                );

                return (
                  <>
                    <div
                      className={`relative rounded-3xl bg-[#0c0f14] neon-headlight overflow-hidden transition-shadow ${
                        diffMin <= 15 && diffMin >= -120
                          ? 'ring-2 ring-[var(--accent)] shadow-[0_0_28px_rgba(var(--accent-rgb),0.45)]'
                          : ''
                      }`}
                    >
                      {/* Cabecera visual con foto real de la cancha */}
                      <div className="relative h-28 w-full overflow-hidden">
                        <img
                          src={activeCommitmentCourt.photoUrl}
                          alt={activeCommitmentCourt.name}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0c0f14] via-[#0c0f14]/55 to-black/30" />

                        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                          <span className="px-2.5 py-1 rounded-lg bg-[var(--accent)] text-black text-[10px] font-black uppercase tracking-wider shadow-md">
                            {dayBadge}
                          </span>
                          <span
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider backdrop-blur-md border keep-white ${
                              diffMin <= 0 && diffMin >= -120
                                ? 'bg-rose-500/85 text-white border-rose-300/60 animate-pulse'
                                : 'bg-black/65 text-white border-white/20'
                            }`}
                          >
                            ⏱ {countdownText}
                          </span>
                        </div>

                        <div className="absolute bottom-2.5 left-4 right-4">
                          <h3 className="text-lg font-black text-white keep-white uppercase tracking-tight m-0 truncate drop-shadow">
                            {activeCommitmentCourt.name}
                          </h3>
                          <p className="text-[11px] text-zinc-200 keep-white/80 m-0 truncate">
                            {activeCommitmentCourt.neighborhood} • {activeCommitmentCourt.address}
                          </p>
                        </div>
                      </div>

                      <div className="p-4 pt-3 space-y-3">
                        {/* Info rápida: Hora + Clima + Compañeros apuntados */}
                        <div className="grid grid-cols-2 gap-2">
                          <div className="p-2.5 rounded-2xl bg-zinc-950/80 border border-zinc-800 flex items-center justify-between">
                            <span className="text-[11px] text-zinc-400 font-bold flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
                              {lang === 'en' ? 'Time' : 'Hora'}
                            </span>
                            <span className="text-sm font-black text-[var(--accent)]">
                              {userActiveCommitment.targetTime}
                            </span>
                          </div>

                          <div className="p-2.5 rounded-2xl bg-zinc-950/80 border border-zinc-800 flex items-center justify-between">
                            <span className="text-[11px] text-zinc-400 font-bold">
                              {matchWeather ? matchWeather.icon : '🌤️'} {lang === 'en' ? 'Weather' : 'Clima'}
                            </span>
                            <span className="text-xs font-black text-white">
                              {matchWeather
                                ? `${matchWeather.tempMax}°${matchWeather.rainProb >= 30 ? ` · 💧${matchWeather.rainProb}%` : ''}`
                                : '—'}
                            </span>
                          </div>
                        </div>

                        {/* Pila de compañeros apuntados a esta misma cancha */}
                        <div className="px-3 py-2 rounded-2xl bg-zinc-950/70 border border-zinc-800/80 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="flex -space-x-2 shrink-0">
                              {matchSquad.slice(0, 5).map((p) => (
                                <div
                                  key={p.id}
                                  className="w-6 h-6 rounded-full bg-zinc-800 border-2 border-[#0c0f14] flex items-center justify-center overflow-hidden text-[11px]"
                                  title={p.nick}
                                >
                                  {p.avatarUrl && p.avatarUrl.length > 4 ? (
                                    <img src={p.avatarUrl} alt={p.nick} className="w-full h-full object-cover" />
                                  ) : (
                                    <span>{p.avatarUrl || '⚡'}</span>
                                  )}
                                </div>
                              ))}
                            </div>
                            <span className="text-[11px] font-bold text-zinc-300 truncate">
                              {totalSquadCount}{' '}
                              {lang === 'en'
                                ? totalSquadCount === 1
                                  ? 'player signed up'
                                  : 'players signed up'
                                : totalSquadCount === 1
                                ? 'apuntado contigo'
                                : 'apuntados en pista'}
                            </span>
                          </div>
                          <a
                            href={activeCommitmentCourt.mapsDirectUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[10px] font-black uppercase tracking-wider text-[var(--accent)] hover:underline shrink-0"
                          >
                            Maps ↗
                          </a>
                        </div>

                        {/* Barra de cabezas 3D en tu Match Pass */}
                        <MatchCapacityBar
                          sportMode={userActiveCommitment.sport}
                          totalSignedUp={totalSquadCount}
                          confirmedCount={matchSquad
                            .filter((p) => p.status === 'confirmed')
                            .reduce((sum, p) => sum + 1 + (p.extraFriends || 0), 0)}
                          compact={true}
                        />

                        {/* Botones de acción principales */}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setCancelModalTarget(userActiveCommitment)}
                            className="w-1/2 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold transition border border-zinc-700 cursor-pointer"
                          >
                            {lang === 'en' ? 'Manage / Cancel' : 'Gestionar / Cancelar'}
                          </button>

                          <button
                            onClick={() => setGpsModalTarget(userActiveCommitment)}
                            className="w-1/2 py-2.5 rounded-xl bg-gradient-to-r from-[var(--accent)] to-[var(--accent-dark)] hover:brightness-110 text-black text-xs font-black uppercase tracking-wider shadow-lg transition active:scale-95 cursor-pointer"
                          >
                            {lang === 'en' ? 'Check-in (GPS)' : 'Confirmar GPS'}
                          </button>
                        </div>

                        {/* Acciones rápidas: Añadir a Calendario (.ics) + Invitar por WhatsApp */}
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic('tap');
                              downloadMatchIcs({
                                court: activeCommitmentCourt,
                                sport: userActiveCommitment.sport,
                                targetDate: userActiveCommitment.targetDate,
                                targetTime: userActiveCommitment.targetTime,
                              });
                            }}
                            className="py-2 px-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
                          >
                            <Calendar className="w-3.5 h-3.5 text-[var(--accent)]" />
                            <span>{lang === 'en' ? 'Calendar' : 'Calendario'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const shareUrl = `${window.location.origin}${window.location.pathname}?court=${userActiveCommitment.courtId}&sport=${userActiveCommitment.sport}`;
                              const emoji = userActiveCommitment.sport === 'basket' ? '🏀' : '⚽';
                              const sportWord = userActiveCommitment.sport === 'basket' ? 'basket' : 'fútbol';
                              const dayTxt =
                                userActiveCommitment.targetDate === getTodayDateString()
                                  ? 'HOY'
                                  : userActiveCommitment.targetDate;
                              const msg = `${emoji} ¡Me he apuntado a jugar al ${sportWord} en ${activeCommitmentCourt.name} (${dayTxt} a las ${userActiveCommitment.targetTime})! ¿Quién se baja? 👉 ${shareUrl}`;
                              window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
                            }}
                            className="py-2 px-2.5 rounded-xl bg-[var(--accent)]/15 hover:bg-[var(--accent)]/25 text-[var(--accent)] border border-[var(--accent)]/35 text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Chat directo de tu cita activa */}
                    <CourtChat
                      courtId={userActiveCommitment.courtId}
                      courtName={activeCommitmentCourt.name}
                      sportMode={sportMode}
                      user={user}
                      messages={messages}
                      courtPlayers={players}
                      weather={weatherByDate[getTodayDateString()]}
                      onSendMessage={handleSendMessage}
                      onReportUser={(targetNick, msgText) =>
                        handleSendReport({
                          userId: user.id,
                          userNick: user.nick,
                          courtId: userActiveCommitment.courtId,
                          category: 'mal_comportamiento',
                          message: `Reporte en chat contra "${targetNick}": "${msgText}"`,
                        })
                      }
                    />
                  </>
                );
              })()
            ) : (
              /* Radar de Partidos HOY cuando aún no tienes cita activa */
              (() => {
                const todayStr = getTodayDateString();
                const rankedCourts = [...sportCourts]
                  .map((c) => {
                    const cPlayers = players.filter(
                      (p) => p.courtId === c.id && p.sport === sportMode && p.targetDate === todayStr
                    );
                    const total = cPlayers.reduce((sum, p) => sum + 1 + (p.extraFriends || 0), 0);
                    return { court: c, total, players: cPlayers };
                  })
                  .sort((a, b) => b.total - a.total)
                  .slice(0, 3);

                return (
                  <div className="p-4 rounded-3xl bg-[#0c0f14] neon-headlight space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-black uppercase tracking-wider text-white m-0">
                          {lang === 'en'
                            ? t('commitments_empty_title')
                            : sportMode === 'basket'
                            ? 'Sin cita de Basket activa'
                            : 'Sin cita de Fútbol activa'}
                        </h3>
                        <p className="text-[11px] text-zinc-400 m-0 mt-0.5">
                          {lang === 'en'
                            ? 'Jump into a court right now in 1 tap:'
                            : 'Apúntate en 1 toque a las pistas con movimiento hoy:'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('explore')}
                        className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-[10px] font-black uppercase text-[var(--accent)] border border-zinc-700 cursor-pointer shrink-0"
                      >
                        {t('nav_explore')}
                      </button>
                    </div>

                    <div className="space-y-2">
                      {rankedCourts.map(({ court: c, total }) => (
                        <div
                          key={c.id}
                          className="p-2.5 rounded-2xl bg-zinc-950/80 border border-zinc-800/90 flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={c.photoUrl}
                              alt={c.name}
                              className="w-11 h-11 rounded-xl object-cover border border-zinc-700 shrink-0"
                            />
                            <div className="min-w-0">
                              <span className="text-xs font-black text-white block truncate">
                                {c.name.replace('Pistas de ', '').replace('Canchas de ', '').replace('Pistas Deportivas ', '')}
                              </span>
                              <span
                                className={`text-[10px] font-bold block ${
                                  total > 0 ? 'text-[var(--accent)]' : 'text-zinc-500'
                                }`}
                              >
                                {total > 0
                                  ? `🔥 ${total} ${lang === 'en' ? 'going today' : 'apuntados hoy'}`
                                  : lang === 'en'
                                  ? 'Be the first today'
                                  : 'Sé el primero hoy'}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCourtId(c.id);
                              setSelectedDate(todayStr);
                              setIsJoinOpen(true);
                            }}
                            className="px-3 py-2 rounded-xl bg-[var(--accent)] hover:brightness-110 text-black font-black text-[10px] uppercase tracking-wider shrink-0 cursor-pointer active:scale-95 transition"
                          >
                            {lang === 'en' ? 'Join' : 'Apuntarme'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()
            )}

            {/* Chats de las demás canchas (desplegables con botón X) */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-black uppercase tracking-widest text-zinc-400">
                  {sportMode === 'basket' ? '🏀 Chats de canchas (Basket)' : '⚽ Chats de canchas (Fútbol)'}
                </span>
                <span className="text-[10px] font-bold text-zinc-500">
                  Toca para abrir
                </span>
              </div>

              {(userActiveCommitment
                ? sportCourts.filter((c) => c.id !== userActiveCommitment.courtId)
                : sportCourts
              ).map((c) => {
                const isOpen = openOtherChatCourtId === c.id;
                const cMsgs = getCourtMessagesForSport(c.id);
                const unreadCount = getUnreadCountForCourt(c.id);
                const cPlayersToday = players
                  .filter(
                    (p) =>
                      p.courtId === c.id &&
                      p.sport === sportMode &&
                      p.targetDate === getTodayDateString()
                  )
                  .reduce((sum, p) => sum + 1 + (p.extraFriends || 0), 0);
                const shortName = c.name
                  .replace('Pistas de ', '')
                  .replace('Canchas de ', '')
                  .replace('Pistas Deportivas ', '');

                return (
                  <div key={c.id} className="space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        const nextOpen = isOpen ? null : c.id;
                        setOpenOtherChatCourtId(nextOpen);
                        if (nextOpen) markChatSeen(c.id, sportMode);
                      }}
                      className={`w-full px-3.5 py-3 rounded-2xl border flex items-center justify-between gap-2 transition cursor-pointer ${
                        isOpen
                          ? 'bg-[var(--accent)]/10 border-[var(--accent)]/50 text-white'
                          : unreadCount > 0
                          ? 'bg-[#0c0f14] border-rose-500/45 text-white'
                          : 'bg-[#0c0f14] border-zinc-800 hover:border-zinc-700 text-zinc-200'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <MessageCircle className="w-4 h-4 text-[var(--accent)] shrink-0" />
                        <span className="text-xs font-black uppercase truncate">{shortName}</span>
                        {unreadCount > 0 && !isOpen && (
                          <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white keep-white text-[9px] font-black leading-none shrink-0">
                            {unreadCount} nuevo{unreadCount === 1 ? '' : 's'}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {cPlayersToday > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-[var(--accent)]/15 text-[var(--accent)] text-[10px] font-bold">
                            {cPlayersToday} hoy
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-300 text-[10px] font-bold">
                          {cMsgs.length} mens.
                        </span>
                        <ChevronRight
                          className={`w-4 h-4 text-zinc-400 transition-transform ${
                            isOpen ? 'rotate-90 text-[var(--accent)]' : ''
                          }`}
                        />
                      </div>
                    </button>

                    {isOpen && (
                      <CourtChat
                        courtId={c.id}
                        courtName={c.name}
                        sportMode={sportMode}
                        user={user}
                        messages={messages}
                        courtPlayers={players}
                        weather={weatherByDate[getTodayDateString()]}
                        onSendMessage={handleSendMessage}
                        onClose={() => setOpenOtherChatCourtId(null)}
                        onReportUser={(targetNick, msgText) =>
                          handleSendReport({
                            userId: user.id,
                            userNick: user.nick,
                            courtId: c.id,
                            category: 'mal_comportamiento',
                            message: `Reporte en chat contra "${targetNick}": "${msgText}"`,
                          })
                        }
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== TAB 3: PERFIL & DESARROLLADOR ==================== */}
        {activeTab === 'profile' && (
          <div className="animate-tab-enter">
            <Suspense fallback={null}>
              <ProfileView
              user={user}
              courts={courts}
              players={players}
              reports={reports}
              onUpdateUser={(updated) => {
                const prevNick = user.nick;
                const nickOrAvatarChanged =
                  updated.nick !== prevNick || updated.avatarUrl !== user.avatarUrl;

                setUser(updated);
                saveUserProfile(updated);

                if (nickOrAvatarChanged) {
                  // Sincronizar nueva foto/nick en compromisos activos (local + Supabase)
                  const updatedPlayers = players.map((p) => {
                    if ((p.userId && p.userId === user.id) || p.nick.trim().toLowerCase() === prevNick.trim().toLowerCase()) {
                      const nextP = { ...p, userId: user.id, nick: updated.nick, avatarUrl: updated.avatarUrl };
                      upsertCloudPlayer(nextP);
                      return nextP;
                    }
                    return p;
                  });
                  setPlayers(updatedPlayers);
                  saveStoredPlayers(updatedPlayers);

                  // Sincronizar nueva foto/nick en mensajes recientes del chat (local + Supabase)
                  const updatedMsgs = messages.map((m) => {
                    if ((m.senderId && m.senderId === user.id) || m.senderNick.trim().toLowerCase() === prevNick.trim().toLowerCase()) {
                      const nextM = { ...m, senderId: user.id, senderNick: updated.nick, senderAvatar: updated.avatarUrl };
                      upsertCloudMessage(nextM);
                      return nextM;
                    }
                    return m;
                  });
                  setMessages(updatedMsgs);
                  saveStoredMessages(updatedMsgs);
                }
              }}
              onResolveReport={handleResolveReport}
              onDeleteCourt={handleDeleteCourt}
              onApproveCourt={handleApproveCourt}
              onRemovePlayerAvatar={handleRemovePlayerAvatar}
              onOpenSettings={() => setIsSettingsOpen(true)}
            />
            </Suspense>
          </div>
        )}
      </main>

      {/* Botón Flotante Minimalista de Acción (Visible sólo en Explorar) */}
      {activeTab === 'explore' && (
        <div className="fixed bottom-[68px] inset-x-0 z-30 px-4 pointer-events-none">
          <div className="max-w-xl mx-auto">
            <button
              data-tour="join-btn"
              disabled={Boolean(isCooldownActive && selectedDate === getTodayDateString())}
              onClick={() => setIsJoinOpen(true)}
              className="pointer-events-auto w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-[var(--accent)] to-[var(--accent-dark)] hover:brightness-110 text-black font-display font-black text-sm uppercase tracking-wider shadow-2xl shadow-[rgba(var(--accent-rgb),0.32)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-5 h-5 stroke-[3]" />
              <span>
                {sportMode === 'basket' ? '🏀 ' : '⚽ '}
                {t('explore_join_btn')}{' '}
                {selectedCourt.name.replace('Pistas de ', '').replace('Canchas de ', '').replace('Pistas Deportivas ', '')}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Barra de Navegación Inferior (3 Pestañas) */}
      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        hasActiveCommitment={Boolean(userActiveCommitment)}
        unreadChatCount={totalUnreadChatsForSport}
      />

      {/* Modales (cargados bajo demanda) */}
      <Suspense fallback={null}>
        {isJoinOpen && (
          <JoinModal
            isOpen={true}
            onClose={() => {
              setIsJoinOpen(false);
              setJoinDefaultTime(undefined);
            }}
            court={selectedCourt}
            defaultSport={sportMode}
            defaultTime={joinDefaultTime}
            selectedDate={selectedDate}
            selectedDateLabel={selectedDateLabel}
            user={user}
            onJoin={handleJoinRequested}
          />
        )}

        {pendingNewCommitment && userActiveCommitment && (
          <ReplaceModal
            isOpen={true}
            onClose={() => setPendingNewCommitment(null)}
            existingCommitment={userActiveCommitment}
            existingCourt={activeCommitmentCourt}
            newCourt={courts.find((c) => c.id === pendingNewCommitment.courtId) || selectedCourt}
            newTime={pendingNewCommitment.targetTime}
            onConfirmReplace={() => {
              executeJoin(pendingNewCommitment);
              setPendingNewCommitment(null);
            }}
          />
        )}

        {cancelModalTarget && (
          <CancelModal
            isOpen={true}
            onClose={() => setCancelModalTarget(null)}
            player={cancelModalTarget}
            court={courts.find((c) => c.id === cancelModalTarget.courtId) || selectedCourt}
            onConfirmCancel={handleConfirmCancel}
            onChangeTime={handleChangeTime}
          />
        )}

        {isAddCourtOpen && (
          <AddCourtModal
            isOpen={true}
            onClose={() => setIsAddCourtOpen(false)}
            user={user}
            onAddCourt={handleAddCourt}
            initialCenter={mapViewport.center}
            initialZoom={mapViewport.zoom}
          />
        )}

        {isInfoOpen && (
          <InfoModal
            isOpen={true}
            onClose={() => setIsInfoOpen(false)}
          />
        )}

        {isSettingsOpen && (
          <SettingsModal
            isOpen={true}
            onClose={() => setIsSettingsOpen(false)}
            user={user}
            themeMode={themeMode}
            onSelectThemeMode={setThemeMode}
            onOpenTutorial={() => {
              setIsSettingsOpen(false);
              setActiveTab('explore');
              setIsTutorialOpen(true);
            }}
            onOpenInfo={() => setIsInfoOpen(true)}
            onUpdateUser={(updated) => {
              setUser(updated);
              saveUserProfile(updated);
            }}
            onSendReport={handleSendReport}
            onRecoverByCode={async (code) => {
              const cloudProfile = await fetchCloudProfileByCode(code);
              if (!cloudProfile) return false;
              setUser(cloudProfile);
              saveUserProfile(cloudProfile);
              triggerHaptic('success');
              return true;
            }}
          />
        )}

        {isTutorialOpen && (
          <TutorialCarouselModal
            isOpen={true}
            activeTab={activeTab}
            onNavigateTab={setActiveTab}
            onClose={() => {
              try {
                localStorage.setItem(STORAGE_TUTORIAL_SEEN_KEY, '1');
              } catch {}
              setIsTutorialOpen(false);
            }}
          />
        )}

        {isNotificationsOpen && (
          <NotificationsModal
            isOpen={true}
            onClose={() => setIsNotificationsOpen(false)}
            notifications={notifications}
            onMarkRead={handleMarkNotifRead}
            onMarkAllRead={handleMarkAllNotifsRead}
            onClearAll={handleClearAllNotifs}
            onVoteMvp={handleVoteMvp}
          />
        )}

        {rankUpState && (
          <RankUpModal
            newTier={rankUpState.tier}
            newScore={rankUpState.score}
            onClose={() => setRankUpState(null)}
          />
        )}

        {miniProfilePlayer && (
          <PlayerMiniProfileModal
            player={miniProfilePlayer}
            courtName={selectedCourt.name}
            isCurrentUser={Boolean(
              miniProfilePlayer.nick.trim().toLowerCase() === normalizedUserNick
            )}
            isFollowing={Boolean(
              (user.followingNicks || []).includes(miniProfilePlayer.nick.trim().toLowerCase())
            )}
            onToggleFollow={handleToggleFollow}
            onClose={() => setMiniProfilePlayer(null)}
          />
        )}

        {gpsModalTarget && (
          <GpsModal
            isOpen={true}
            onClose={() => setGpsModalTarget(null)}
            player={gpsModalTarget}
            court={courts.find((c) => c.id === gpsModalTarget.courtId) || selectedCourt}
            isDeveloper={user.isDeveloper}
            onConfirmSuccess={handleConfirmGpsSuccess}
          />
        )}
      </Suspense>
    </div>
  );
}

export default App;
