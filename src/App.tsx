import { useState, useEffect, lazy, Suspense } from 'react';
import type { Court, PlayerRecord, SportType, UserProfile, ReportItem, ChatMessage } from './types';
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
} from './utils/storage';
import { Header } from './components/Header';
import { ExploreHeader } from './components/ExploreHeader';
import { CourtSelector } from './components/CourtSelector';
import { CourtHero } from './components/CourtHero';
import { PlayerCard } from './components/PlayerCard';
import { CourtChat } from './components/CourtChat';
import { ProfileView } from './components/ProfileView';
import { BottomNav, type ActiveTab } from './components/BottomNav';
import { JoinModal } from './components/JoinModal';
import { InfoModal } from './components/InfoModal';
import { GpsModal } from './components/GpsModal';
import { CancelModal } from './components/CancelModal';
import { ReplaceModal } from './components/ReplaceModal';
import { OnboardingScreen } from './components/OnboardingScreen';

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
} from './utils/supabase';

const STORAGE_ACTIVE_TAB_KEY = 'pachangapp_active_tab_v1';
const STORAGE_THEME_KEY = 'pachangapp_theme_v1';

export function App() {
  // Modo Día / Noche persistido en localStorage
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_KEY);
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {}
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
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
  const [courts, setCourts] = useState<Court[]>(loadStoredCourts);
  const [players, setPlayers] = useState<PlayerRecord[]>(loadStoredPlayers);
  const [user, setUser] = useState<UserProfile>(loadUserProfile);
  const [reports, setReports] = useState<ReportItem[]>(loadStoredReports);
  const [messages, setMessages] = useState<ChatMessage[]>(loadStoredMessages);

  const days7 = getNext7Days();

  // Filtros de Exploración (recordar la última cancha elegida al recargar; a partir de las 22:00 abre el día siguiente)
  const [selectedCourtId, setSelectedCourtIdState] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('pachangapp_selected_court_v1');
      if (saved) return saved;
    } catch {}
    return user.favoriteCourtIds[0] || 'biurdana';
  });

  const setSelectedCourtId = (id: string) => {
    setSelectedCourtIdState(id);
    try {
      localStorage.setItem('pachangapp_selected_court_v1', id);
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
  const [activeSport, setActiveSport] = useState<SportType | 'all'>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'map'>('cards');
  const [filterFavoritesOnly, setFilterFavoritesOnly] = useState<boolean>(false);

  // Visor del mapa en Explorar para transferir la misma toma satélite a Añadir Cancha
  const [mapViewport, setMapViewport] = useState<{ center: { lat: number; lng: number }; zoom: number }>({
    center: { lat: 42.818, lng: -1.644 },
    zoom: 14,
  });

  // Leer parámetro ?court=id si alguien comparte enlace directo
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const courtParam = params.get('court');
      if (courtParam && courts.some((c) => c.id === courtParam)) {
        setSelectedCourtId(courtParam);
      }
    } catch {}
  }, [courts]);

  // Modales
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const [joinDefaultTime, setJoinDefaultTime] = useState<string | undefined>(undefined);
  const [openOtherChatCourtId, setOpenOtherChatCourtId] = useState<string | null>(null);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [isAddCourtOpen, setIsAddCourtOpen] = useState(false);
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
        // Si Supabase tenía una foto antigua (ej. cuatrovientos.png), actualizarla en la nube
        syncedCourts.forEach((sc) => {
          const raw = cCourts.find((rc) => rc.id === sc.id);
          if (raw && raw.photoUrl !== sc.photoUrl) {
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

  // Compromiso activo del usuario (en la fecha seleccionada o próximo, ordenado por fecha más cercana)
  const userActiveCommitment = [...players]
    .sort((a, b) => `${a.targetDate} ${a.targetTime}`.localeCompare(`${b.targetDate} ${b.targetTime}`))
    .find(
      (p) =>
        ((p.userId && p.userId === user.id) || p.nick.trim().toLowerCase() === normalizedUserNick) &&
        p.status === 'committed' &&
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

  // Canchas visibles según favoritos
  const visibleCourts = filterFavoritesOnly
    ? courts.filter((c) => user.favoriteCourtIds.includes(c.id))
    : courts;

  const selectedCourt =
    courts.find((c) => c.id === selectedCourtId) || courts[0] || visibleCourts[0];

  // Jugadores filtrados para la cancha actual, fecha y deporte activo
  const filteredPlayers = players.filter((p) => {
    const matchesCourt = p.courtId === selectedCourt.id;
    const matchesDate = p.targetDate === selectedDate;
    const matchesSport = activeSport === 'all' || p.sport === activeSport;
    return matchesCourt && matchesDate && matchesSport;
  });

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

  // Añadir cancha
  const handleAddCourt = (newCourt: Court) => {
    const updated = [newCourt, ...courts];
    setCourts(updated);
    saveStoredCourts(updated);
    setSelectedCourtId(newCourt.id);

    // Notificación automática al buzón del desarrollador
    const autoReport: ReportItem = {
      id: 'rep_' + Date.now(),
      userId: user.id,
      userNick: user.nick,
      courtId: newCourt.id,
      category: 'sugerencia',
      message: `¡Nueva cancha añadida! "${newCourt.name}" en ${newCourt.neighborhood}. Creada por ${user.nick}.`,
      createdAt: Date.now(),
      status: 'pendiente',
    };
    const updatedReports = [autoReport, ...reports];
    setReports(updatedReports);
    saveStoredReports(updatedReports);
    upsertCloudCourt(newCourt);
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
      (p) => p.nick === user.nick && p.status === 'committed' && p.targetDate === selectedDate
    );
    previousToRemove.forEach((p) => deleteCloudPlayer(p.id));

    const cleaned = players.filter(
      (p) => !(p.nick === user.nick && p.status === 'committed' && p.targetDate === selectedDate)
    );

    const updatedPlayers = [newRecord, ...cleaned];
    setPlayers(updatedPlayers);
    saveStoredPlayers(updatedPlayers);
    upsertCloudPlayer(newRecord);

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

    const currentCount = user.courtStats[courtId] || 0;
    const updatedUser: UserProfile = {
      ...user,
      reliabilityScore: Math.max(0, user.reliabilityScore + pointsDelta),
      courtStats: {
        ...user.courtStats,
        [courtId]: currentCount + 1,
      },
    };
    setUser(updatedUser);
    saveUserProfile(updatedUser);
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

  const activeCommitmentCourt = userActiveCommitment
    ? courts.find((c) => c.id === userActiveCommitment.courtId) || selectedCourt
    : selectedCourt;

  if (!isRegistered) {
    return (
      <OnboardingScreen
        courts={courts}
        onComplete={(newProfile, preferredSport) => {
          setUser(newProfile);
          saveUserProfile(newProfile);
          setActiveSport(preferredSport);
          if (newProfile.favoriteCourtIds[0]) {
            setSelectedCourtId(newProfile.favoriteCourtIds[0]);
          }
          setIsRegistered(true);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#090b0e] text-zinc-100 flex flex-col pb-28 overflow-x-hidden">
      {/* Navbar Superior */}
      <Header
        user={user}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenInfo={() => setIsInfoOpen(true)}
        onOpenProfile={() => setActiveTab('profile')}
      />

      <main className="flex-1 max-w-xl w-full mx-auto px-3 sm:px-4 py-3 space-y-4">
        {/* ==================== TAB 1: EXPLORAR ==================== */}
        {activeTab === 'explore' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Header de Exploración en tarjeta con borde naranja neón */}
            <div className="p-3 rounded-3xl bg-[#0c0f14] border-2 border-[#f97316]/80 shadow-[0_0_20px_rgba(249,115,22,0.22)]">
              <ExploreHeader
                days={days7}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                activeSport={activeSport}
                onSelectSport={setActiveSport}
                viewMode={viewMode}
                onSelectViewMode={setViewMode}
                filterFavoritesOnly={filterFavoritesOnly}
                onToggleFavoritesOnly={() => setFilterFavoritesOnly(!filterFavoritesOnly)}
                weatherByDate={weatherByDate}
              />
            </div>

            {/* Aviso de Cooldown si ya confirmó recientemente */}
            {isCooldownActive && selectedDate === getTodayDateString() && (
              <div className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center gap-2.5 text-xs text-zinc-300">
                <Clock className="w-4 h-4 text-[#10b981] shrink-0" />
                <span>
                  Has confirmado asistencia recientemente. Podrás apuntarte a otra pachanga en <strong>{cooldownRemainingHours} horas</strong>.
                </span>
              </div>
            )}

            {/* Banner discreto para instalar como App en el móvil */}
            {!isStandalone && !installBannerDismissed && (installPrompt || isIos) && (
              <div className="px-3 py-2.5 rounded-2xl bg-emerald-950/40 border border-[#10b981]/30 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Download className="w-4 h-4 text-[#10b981] shrink-0" />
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
                      className="px-2.5 py-1 rounded-xl bg-[#10b981] text-black font-black text-[10px] uppercase cursor-pointer"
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
                  players={players.filter((p) => p.targetDate === selectedDate)}
                  onOpenAddCourt={() => setIsAddCourtOpen(true)}
                  onViewportChange={(center, zoom) => setMapViewport({ center, zoom })}
                />
              </Suspense>
            ) : (
              <CourtSelector
                courts={visibleCourts}
                selectedCourtId={selectedCourt.id}
                onSelectCourt={setSelectedCourtId}
                players={players.filter((p) => p.targetDate === selectedDate)}
                activeSport={activeSport}
              />
            )}

            {/* Ficha Visual de la Cancha Seleccionada con Foto Real y botón Fav */}
            <CourtHero
              court={selectedCourt}
              isFavorite={user.favoriteCourtIds.includes(selectedCourt.id)}
              onToggleFavorite={() => handleToggleFavorite(selectedCourt.id)}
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

            {/* Tablón de la Cancha Seleccionada en cuadro redondeado con borde naranja neón */}
            <div className="p-3.5 rounded-3xl bg-[#0c0f14] border-2 border-[#f97316]/80 shadow-[0_0_20px_rgba(249,115,22,0.22)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#10b981]" />
                  <span className="text-xs font-black uppercase tracking-widest text-zinc-300">
                    QUIÉNES VAN // {selectedCourt.name.replace('Pistas de ', '').replace('Canchas de ', '')}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-[#10b981]/15 text-[#10b981] border border-[#10b981]/30 text-[10px] font-black">
                    {sortedPlayers.reduce((sum, p) => sum + 1 + (p.extraFriends || 0), 0)} PERSONAS
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {/* Botón WhatsApp: "Falta gente" */}
                  <button
                    type="button"
                    onClick={() => {
                      const total = sortedPlayers.reduce(
                        (sum, p) => sum + 1 + (p.extraFriends || 0),
                        0
                      );
                      const shareUrl = `${window.location.origin}${window.location.pathname}?court=${selectedCourt.id}`;
                      const dayLabel = selectedDate === getTodayDateString() ? 'HOY' : selectedDate;
                      const msg =
                        total > 0
                          ? `⚽🏀 ¡Pachanga en ${selectedCourt.name} (${dayLabel})! Ya somos ${total} apuntados. ¿Alguien se baja? 👉 ${shareUrl}`
                          : `⚽🏀 ¿Bajamos a jugar a ${selectedCourt.name} (${dayLabel})? Apúntate aquí para ver quién va 👉 ${shareUrl}`;
                      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
                    }}
                    className="px-2.5 py-1 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 text-[#10b981] border border-[#10b981]/40 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 transition active:scale-95 cursor-pointer"
                    title="Avisar por WhatsApp si falta gente para completar equipo"
                  >
                    <Share2 className="w-3 h-3" />
                    <span>Falta gente (WhatsApp)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    className="px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1 cursor-pointer transition"
                    title="Fecha elegida en el selector de arriba (pulsa para cambiar)"
                  >
                    <Calendar className="w-3 h-3 text-[#10b981]" />
                    <span>{selectedDateLabel} · Elegido arriba</span>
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
                      className="px-2.5 py-1.5 rounded-xl bg-[#0f1318] hover:border-[#10b981]/60 border border-zinc-800 text-[11px] font-bold text-zinc-200 flex items-center gap-1.5 shrink-0 cursor-pointer transition disabled:opacity-50"
                      title={`Apuntarte a las ${slot}`}
                    >
                      <span className="text-[#10b981] font-black">{slot}</span>
                      <span className="text-zinc-400">· {count} {count === 1 ? 'pers.' : 'pers.'}</span>
                    </button>
                  ))}
                </div>
              )}

              {sortedPlayers.length === 0 ? (
                <div className="py-10 px-4 rounded-3xl bg-[#0c0f14] border border-zinc-800 text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-zinc-900 flex items-center justify-center mx-auto text-3xl shadow-inner border border-zinc-800">
                    {activeSport === 'futbol' ? '⚽' : activeSport === 'basket' ? '🏀' : '🔥'}
                  </div>
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-wider text-white">
                      Nadie apuntado todavía para este día
                    </h3>
                    <p className="text-xs text-zinc-400 max-w-xs mx-auto mt-1">
                      Sé el primero en avisar a la gente del barrio para jugar una pachanga.
                    </p>
                  </div>
                  <button
                    disabled={Boolean(isCooldownActive && selectedDate === getTodayDateString())}
                    onClick={() => setIsJoinOpen(true)}
                    className="px-5 py-2.5 bg-gradient-to-r from-[#10b981] to-emerald-600 hover:brightness-110 text-black font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition active:scale-95 cursor-pointer disabled:opacity-50"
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
                      onConfirmAtLocation={(p) => setGpsModalTarget(p)}
                      onOpenCancelModal={(p) => setCancelModalTarget(p)}
                      onOpenInfo={() => setIsInfoOpen(true)}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Vista previa del Chat de la Cancha seleccionada */}
            {(() => {
              const courtMsgs = messages.filter((m) => m.courtId === selectedCourt.id);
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
                  onClick={() => {
                    if (userActiveCommitment?.courtId !== selectedCourt.id) {
                      setOpenOtherChatCourtId(selectedCourt.id);
                    }
                    setActiveTab('commitments');
                  }}
                  className="w-full text-left p-3.5 rounded-2xl bg-[#0c0f14] hover:border-[#10b981]/50 border border-zinc-800 transition flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
                        <MessageCircle className="w-3.5 h-3.5 text-[#10b981]" />
                        Chat de {shortCourt}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-zinc-800 text-[10px] font-bold text-zinc-300">
                        {courtMsgs.length > 0 ? `${courtMsgs.length} mens.` : 'Sin mensajes'}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#10b981]/15 text-[10px] font-bold text-[#10b981]">
                        {totalSigned} apuntados
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 truncate m-0">
                      {lastMsg
                        ? `${lastMsg.senderNick}: ${lastMsg.text}`
                        : 'Toca para preguntar o avisar si bajas a jugar'}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0" />
                </button>
              );
            })()}

            {/* Espacio Publicitario */}
            <div className="p-3.5 rounded-2xl bg-[#0c0f14] border border-dashed border-zinc-800 text-center space-y-1">
              <div className="flex items-center justify-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#10b981]">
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
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Tarjeta de Compromiso Activo + su Chat directo */}
            {userActiveCommitment ? (
              <>
                <div className="p-4 rounded-3xl bg-[#0c0f14] border-2 border-[#10b981] shadow-[0_0_22px_rgba(16,185,129,0.28)] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-lg bg-[#10b981] text-black text-[10px] font-black uppercase tracking-wider">
                      {(() => {
                        const today = getTodayDateString();
                        const tomorrow = days7[1]?.dateString;
                        if (userActiveCommitment.targetDate === today) return 'Tu Cita · HOY';
                        if (tomorrow && userActiveCommitment.targetDate === tomorrow) return 'Tu Cita · MAÑANA';
                        return `Tu Cita · ${userActiveCommitment.targetDate.slice(8, 10)}/${userActiveCommitment.targetDate.slice(5, 7)}`;
                      })()}
                    </span>
                    <span className="text-xs font-black text-white">
                      {userActiveCommitment.sport === 'futbol' ? '⚽ Fútbol' : '🏀 Basket'}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-black text-white uppercase tracking-tight m-0">
                      {activeCommitmentCourt.name}
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {activeCommitmentCourt.neighborhood} • {activeCommitmentCourt.address}
                    </p>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-2xl bg-zinc-950/80 border border-zinc-800">
                    <span className="text-xs text-zinc-300 font-bold flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-[#10b981]" />
                      Hora prevista:
                    </span>
                    <span className="text-sm font-black text-[#10b981]">
                      {userActiveCommitment.targetTime}
                    </span>
                  </div>

                  {/* Botones de acción */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => setCancelModalTarget(userActiveCommitment)}
                      className="w-1/2 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold transition border border-zinc-700 cursor-pointer"
                    >
                      Gestionar / Cancelar
                    </button>

                    <button
                      onClick={() => setGpsModalTarget(userActiveCommitment)}
                      className="w-1/2 py-2.5 rounded-xl bg-gradient-to-r from-[#10b981] to-emerald-600 hover:brightness-110 text-black text-xs font-black uppercase tracking-wider shadow-lg transition active:scale-95 cursor-pointer"
                    >
                      Confirmar en Pista (GPS)
                    </button>
                  </div>
                </div>

                {/* Chat directo de tu cita activa */}
                <CourtChat
                  courtId={userActiveCommitment.courtId}
                  courtName={activeCommitmentCourt.name}
                  user={user}
                  messages={messages}
                  courtPlayers={players}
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
            ) : (
              <div className="py-8 px-4 rounded-3xl bg-[#0c0f14] border border-zinc-800 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-zinc-900 flex items-center justify-center mx-auto text-2xl border border-zinc-800">
                  📅
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider text-white">
                    No tienes citas activas
                  </h3>
                  <p className="text-xs text-zinc-400 max-w-xs mx-auto mt-1">
                    Apúntate en "Explorar" o entra abajo en el chat de cualquier cancha.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('explore')}
                  className="px-5 py-2.5 bg-gradient-to-r from-[#10b981] to-emerald-600 hover:brightness-110 text-black font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition active:scale-95 cursor-pointer"
                >
                  Explorar Canchas de Pamplona
                </button>
              </div>
            )}

            {/* Chats de las demás canchas (desplegables con botón X) */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-black uppercase tracking-widest text-zinc-400">
                  Chats de las canchas
                </span>
                <span className="text-[10px] font-bold text-zinc-500">
                  Toca para abrir
                </span>
              </div>

              {(userActiveCommitment
                ? courts.filter((c) => c.id !== userActiveCommitment.courtId)
                : courts
              ).map((c) => {
                const isOpen = openOtherChatCourtId === c.id;
                const cMsgs = messages.filter((m) => m.courtId === c.id);
                const cPlayersToday = players
                  .filter((p) => p.courtId === c.id && p.targetDate === getTodayDateString())
                  .reduce((sum, p) => sum + 1 + (p.extraFriends || 0), 0);
                const shortName = c.name
                  .replace('Pistas de ', '')
                  .replace('Canchas de ', '')
                  .replace('Pistas Deportivas ', '');

                return (
                  <div key={c.id} className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setOpenOtherChatCourtId(isOpen ? null : c.id)}
                      className={`w-full px-3.5 py-3 rounded-2xl border flex items-center justify-between gap-2 transition cursor-pointer ${
                        isOpen
                          ? 'bg-[#10b981]/10 border-[#10b981]/50 text-white'
                          : 'bg-[#0c0f14] border-zinc-800 hover:border-zinc-700 text-zinc-200'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <MessageCircle className="w-4 h-4 text-[#10b981] shrink-0" />
                        <span className="text-xs font-black uppercase truncate">{shortName}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {cPlayersToday > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-[#10b981]/15 text-[#10b981] text-[10px] font-bold">
                            {cPlayersToday} hoy
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-300 text-[10px] font-bold">
                          {cMsgs.length} mens.
                        </span>
                        <ChevronRight
                          className={`w-4 h-4 text-zinc-400 transition-transform ${
                            isOpen ? 'rotate-90 text-[#10b981]' : ''
                          }`}
                        />
                      </div>
                    </button>

                    {isOpen && (
                      <CourtChat
                        courtId={c.id}
                        courtName={c.name}
                        user={user}
                        messages={messages}
                        courtPlayers={players}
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
          <div className="animate-in fade-in duration-200">
            <ProfileView
              user={user}
              courts={courts}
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
              onSendReport={handleSendReport}
              onResolveReport={handleResolveReport}
              onDeleteCourt={handleDeleteCourt}
            />
          </div>
        )}
      </main>

      {/* Botón Flotante Minimalista de Acción (Visible sólo en Explorar) */}
      {activeTab === 'explore' && (
        <div className="fixed bottom-[68px] inset-x-0 z-30 px-4 pointer-events-none">
          <div className="max-w-xl mx-auto">
            <button
              disabled={Boolean(isCooldownActive && selectedDate === getTodayDateString())}
              onClick={() => setIsJoinOpen(true)}
              className="pointer-events-auto w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-[#10b981] to-emerald-500 hover:brightness-110 text-black font-display font-black text-sm uppercase tracking-wider shadow-2xl shadow-[#10b981]/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-5 h-5 stroke-[3]" />
              <span>Me apunto a {selectedCourt.name.replace('Pistas de ', '').replace('Canchas de ', '').replace('Pistas Deportivas ', '')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Barra de Navegación Inferior (3 Pestañas) */}
      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        hasActiveCommitment={Boolean(userActiveCommitment)}
      />

      {/* Modales */}
      <JoinModal
        isOpen={isJoinOpen}
        onClose={() => {
          setIsJoinOpen(false);
          setJoinDefaultTime(undefined);
        }}
        court={selectedCourt}
        defaultSport={activeSport === 'all' ? 'futbol' : activeSport}
        defaultTime={joinDefaultTime}
        selectedDate={selectedDate}
        selectedDateLabel={selectedDateLabel}
        user={user}
        onJoin={handleJoinRequested}
      />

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
        <Suspense fallback={null}>
          <AddCourtModal
            isOpen={true}
            onClose={() => setIsAddCourtOpen(false)}
            user={user}
            onAddCourt={handleAddCourt}
            initialCenter={mapViewport.center}
            initialZoom={mapViewport.zoom}
          />
        </Suspense>
      )}

      <InfoModal
        isOpen={isInfoOpen}
        onClose={() => setIsInfoOpen(false)}
      />

      {gpsModalTarget && (
        <GpsModal
          isOpen={true}
          onClose={() => setGpsModalTarget(null)}
          player={gpsModalTarget}
          court={courts.find((c) => c.id === gpsModalTarget.courtId) || selectedCourt}
          onConfirmSuccess={handleConfirmGpsSuccess}
        />
      )}
    </div>
  );
}

export default App;
