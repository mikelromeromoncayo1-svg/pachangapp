import React, { useState, useEffect, useRef } from 'react';
import type { Court, SportType, UserProfile } from '../types';
import { compressImageFile } from '../utils/storage';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { X, MapPin, Plus, Camera, Navigation, ZoomIn, ZoomOut } from 'lucide-react';

interface AddCourtModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  onAddCourt: (court: Court) => void;
  initialCenter?: { lat: number; lng: number };
  initialZoom?: number;
}

const STORAGE_DRAFT_KEY = 'pachangapp_add_court_draft_v2';

export const AddCourtModal: React.FC<AddCourtModalProps> = ({
  isOpen,
  onClose,
  user,
  onAddCourt,
  initialCenter = { lat: 42.818, lng: -1.644 },
  initialZoom = 15,
}) => {
  // Restaurar borrador de localStorage si existe
  const savedDraft = (() => {
    try {
      const raw = localStorage.getItem(STORAGE_DRAFT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const [name, setName] = useState(savedDraft?.name || '');
  const [neighborhood, setNeighborhood] = useState(savedDraft?.neighborhood || 'San Juan');
  const [address, setAddress] = useState(savedDraft?.address || '');
  const [sports, setSports] = useState<SportType[]>(savedDraft?.sports || ['futbol', 'basket']);
  const [surface] = useState(savedDraft?.surface || 'Hormigón deportivo / Asfalto');
  const [lighting, setLighting] = useState<boolean>(savedDraft?.lighting ?? true);
  const [photoUrl, setPhotoUrl] = useState<string>(savedDraft?.photoUrl || '');

  // Coordenadas fijas en el centro del mapa
  const [lat, setLat] = useState<number>(savedDraft?.lat || initialCenter.lat);
  const [lng, setLng] = useState<number>(savedDraft?.lng || initialCenter.lng);
  const [isDetectingAddress, setIsDetectingAddress] = useState(false);

  const manualAddressRef = useRef(Boolean(savedDraft?.address));
  const manualNeighborhoodRef = useRef(false);

  const miniMapContainerRef = useRef<HTMLDivElement>(null);
  const miniMapInstanceRef = useRef<L.Map | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const PAMPLONA_NEIGHBORHOODS = [
    'San Juan',
    'Iturrama',
    'Mendillorri',
    'San Jorge',
    'Chantrea (Txantrea)',
    'Rochapea (Rotxapea)',
    'Azpilagaña',
    'Milagrosa',
    'Buztintxuri',
    'Ermitagaña / Mendebaldea',
    'Lezkairu',
    'Casco Antiguo',
    'Ripagaina',
  ];

  // Guardar borrador automáticamente para que el usuario no pierda nada si el móvil se suspende
  useEffect(() => {
    if (!isOpen) return;
    try {
      localStorage.setItem(
        STORAGE_DRAFT_KEY,
        JSON.stringify({
          name,
          neighborhood,
          address,
          sports,
          surface,
          lighting,
          photoUrl,
          lat,
          lng,
        })
      );
    } catch {}
  }, [isOpen, name, neighborhood, address, sports, surface, lighting, photoUrl, lat, lng]);

  // Inicializar mini-mapa SATÉLITE con CHINCHETA FIJA EN EL CENTRO
  useEffect(() => {
    if (!isOpen || !miniMapContainerRef.current) return;

    if (!miniMapInstanceRef.current) {
      // Inicia en la toma satélite exacta que dejó el usuario en Explorar
      const startLat = savedDraft?.lat || initialCenter.lat;
      const startLng = savedDraft?.lng || initialCenter.lng;
      const startZoom = initialZoom || 15;

      const map = L.map(miniMapContainerRef.current, {
        center: [startLat, startLng],
        zoom: startZoom,
        zoomControl: false,
      });

      // Vista satélite de alta resolución (Esri World Imagery)
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: '&copy; Esri World Imagery',
          maxZoom: 19,
        }
      ).addTo(map);

      // Chincheta fija en el medio: a medida que el usuario arrastra el mapa,
      // la posición central se lee directamente de map.getCenter()
      const updateCenterCoords = () => {
        const center = map.getCenter();
        setLat(center.lat);
        setLng(center.lng);
      };

      map.on('move', updateCenterCoords);
      map.on('moveend', updateCenterCoords);
      map.on('zoomend', updateCenterCoords);

      miniMapInstanceRef.current = map;
    }
  }, []);

  // Autocompletar calle y barrio según la ubicación de la chincheta (Nominatim OpenStreetMap)
  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        setIsDetectingAddress(true);
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=es`
        );
        if (!res.ok) return;
        const data = await res.json();
        const addr = data?.address;
        if (!addr) return;

        // Autocompletar dirección o calle si el usuario no la editó manualmente
        if (!manualAddressRef.current) {
          const street =
            addr.road ||
            addr.pedestrian ||
            addr.footway ||
            addr.park ||
            addr.leisure ||
            addr.amenity ||
            '';
          const num = addr.house_number ? `, ${addr.house_number}` : '';
          const detectedAddress = `${street}${num}`.trim();
          if (detectedAddress) {
            setAddress(detectedAddress);
          }
        }

        // Autocompletar barrio si el usuario no lo seleccionó manualmente
        if (!manualNeighborhoodRef.current) {
          const rawSuburb = (
            addr.suburb ||
            addr.neighbourhood ||
            addr.quarter ||
            addr.city_district ||
            ''
          )
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');

          if (rawSuburb) {
            const matched = PAMPLONA_NEIGHBORHOODS.find((b) => {
              const normB = b
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '');
              return (
                normB.includes(rawSuburb) ||
                rawSuburb.includes(normB.split(' ')[0]) ||
                (rawSuburb.includes('txantrea') && normB.includes('chantrea')) ||
                (rawSuburb.includes('rotxapea') && normB.includes('rochapea')) ||
                (rawSuburb.includes('mendebaldea') && normB.includes('ermitagana'))
              );
            });
            if (matched) {
              setNeighborhood(matched);
            }
          }
        }
      } catch {
        // Silenciar errores de red si está offline
      } finally {
        setIsDetectingAddress(false);
      }
    }, 550);

    return () => clearTimeout(timer);
  }, [isOpen, lat, lng]);

  if (!isOpen) return null;

  const handleZoomIn = () => {
    miniMapInstanceRef.current?.zoomIn();
  };

  const handleZoomOut = () => {
    miniMapInstanceRef.current?.zoomOut();
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const uLat = pos.coords.latitude;
        const uLng = pos.coords.longitude;
        setLat(uLat);
        setLng(uLng);
        if (miniMapInstanceRef.current) {
          miniMapInstanceRef.current.flyTo([uLat, uLng], 17);
        }
      },
      () => {},
      { timeout: 8000 }
    );
  };

  // Subir foto de la cancha desde galería o cámara
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const base64 = await compressImageFile(file, 800, 0.85);
      setPhotoUrl(base64);
    } catch (err) {
      console.error('Error al subir foto', err);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const defaultSportPhoto =
      sports.length === 1 && sports[0] === 'basket'
        ? './courts/default_basket.jpg?v=2'
        : './courts/default_futbol.jpg?v=2';

    const newCourt: Court = {
      id: 'court_' + Date.now(),
      name: name.trim(),
      neighborhood,
      address: address.trim() || `${neighborhood}, Pamplona`,
      description: `Pista exterior en ${neighborhood}. Añadida por la comunidad de PachangAPP.`,
      coordinates: {
        lat,
        lng,
      },
      sports,
      surface,
      lighting,
      photoUrl: photoUrl || defaultSportPhoto,
      mapsDirectUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
      isCustom: true,
      createdBy: user.nick,
    };

    onAddCourt(newCourt);
    try {
      localStorage.removeItem(STORAGE_DRAFT_KEY);
    } catch {}
    onClose();
  };

  const toggleSport = (sport: SportType) => {
    if (sports.includes(sport)) {
      if (sports.length > 1) {
        setSports(sports.filter((s) => s !== sport));
      }
    } else {
      setSports([...sports, sport]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#090b0e] border border-zinc-800 rounded-3xl w-full max-w-lg p-5 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-[#10b981]/15 text-[#10b981] border border-[#10b981]/30">
              <Plus className="w-5 h-5 stroke-[3]" />
            </div>
            <div>
              <h2 className="text-base font-black text-white uppercase tracking-tight m-0">
                Añadir Cancha de Barrio
              </h2>
              <p className="text-xs text-zinc-400 m-0">
                Mueve el mapa satélite para encajar la chincheta
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* MAPA SATÉLITE INTERACTIVO CON CHINCHETA FIJA EN EL CENTRO */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-black uppercase tracking-wider text-zinc-200 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#10b981]" />
                1. Ubicación Satélite (Mueve el mapa)
              </label>
              <button
                type="button"
                onClick={handleUseMyLocation}
                className="text-[10px] text-[#10b981] font-bold hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Navigation className="w-3 h-3" />
                Mi GPS
              </button>
            </div>

            {/* Contenedor del mapa con chincheta fija en el medio */}
            <div className="relative w-full h-52 sm:h-56 rounded-2xl overflow-hidden border-2 border-[#10b981]/40 shadow-xl bg-black">
              {/* Contenedor Leaflet */}
              <div ref={miniMapContainerRef} className="w-full h-full z-0 cursor-grab active:cursor-grabbing" />

              {/* CHINCHETA FIJA EN EL CENTRO EXACTO (Estilo Uber / Google Maps) */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-full pointer-events-none z-[1000] flex flex-col items-center">
                <div className="relative flex flex-col items-center drop-shadow-2xl">
                  {/* Pin badge */}
                  <div className="w-9 h-9 rounded-2xl bg-[#10b981] text-black border-2 border-white shadow-2xl flex items-center justify-center font-black text-lg animate-bounce">
                    📍
                  </div>
                  {/* Pin tip */}
                  <div className="w-2.5 h-2.5 bg-[#10b981] border border-white rotate-45 -mt-1 shadow-md" />
                  {/* Shadow on ground */}
                  <div className="w-3 h-1.5 bg-black/60 rounded-full blur-[1px] mt-0.5" />
                </div>
              </div>

              {/* Instrucción visual flotante superior */}
              <div className="absolute top-2 left-2 right-2 z-10 p-1.5 rounded-xl bg-zinc-950/90 backdrop-blur-md text-[10px] text-zinc-200 border border-zinc-800 flex items-center justify-between shadow-lg pointer-events-none">
                <span className="font-bold flex items-center gap-1">
                  <span className="text-[#10b981]">🎯</span> Mueve el mapa para centrar la pista
                </span>
                <span className="font-mono text-[#10b981] text-[9px]">
                  {lat.toFixed(4)}, {lng.toFixed(4)}
                </span>
              </div>

              {/* Controles de Zoom en el mapa satélite */}
              <div className="absolute bottom-2 right-2 z-10 flex flex-col gap-1">
                <button
                  type="button"
                  onClick={handleZoomIn}
                  className="p-1.5 rounded-lg bg-zinc-950/90 hover:bg-zinc-800 text-white border border-zinc-700 shadow-md cursor-pointer"
                  title="Acercar mapa"
                >
                  <ZoomIn className="w-4 h-4 text-[#10b981]" />
                </button>
                <button
                  type="button"
                  onClick={handleZoomOut}
                  className="p-1.5 rounded-lg bg-zinc-950/90 hover:bg-zinc-800 text-white border border-zinc-700 shadow-md cursor-pointer"
                  title="Alejar mapa"
                >
                  <ZoomOut className="w-4 h-4 text-[#10b981]" />
                </button>
              </div>
            </div>
          </div>

          {/* 2. SUBIR FOTO DE LA NUEVA CANCHA (Voluntario) */}
          <div className="space-y-1.5">
            <label className="font-black uppercase tracking-wider text-zinc-200 flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-[#10b981]" />
              2. Foto de la cancha (Voluntaria)
            </label>

            {photoUrl ? (
              <div className="relative h-28 w-full rounded-2xl overflow-hidden border border-zinc-700">
                <img src={photoUrl} alt="Preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setPhotoUrl('')}
                  className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/80 text-white text-xs font-bold"
                >
                  Cambiar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2.5 px-4 rounded-2xl border-2 border-dashed border-zinc-700 hover:border-[#10b981] bg-zinc-900/60 text-zinc-300 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Camera className="w-4 h-4 text-[#10b981]" />
                <span>Subir foto desde galería o cámara</span>
              </button>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoUpload}
            />
          </div>

          {/* 3. DATOS DE LA CANCHA */}
          <div className="space-y-2.5">
            <div>
              <label className="block font-black uppercase tracking-wider text-zinc-300 mb-1">
                Nombre de la Cancha / Pista
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Pistas de Iturrama, Cancha de la Chantrea..."
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-white placeholder-zinc-500 font-bold focus:outline-none focus:border-[#10b981]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-black uppercase tracking-wider text-zinc-300 mb-1">
                  Barrio
                </label>
                <select
                  value={neighborhood}
                  onChange={(e) => {
                    manualNeighborhoodRef.current = true;
                    setNeighborhood(e.target.value);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-white font-medium focus:outline-none focus:border-[#10b981]"
                >
                  {PAMPLONA_NEIGHBORHOODS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-black uppercase tracking-wider text-zinc-300 mb-1 flex items-center justify-between">
                  <span>Dirección o calle</span>
                  {isDetectingAddress && (
                    <span className="text-[9px] text-[#10b981] font-bold animate-pulse">
                      Detectando...
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => {
                    manualAddressRef.current = e.target.value.trim().length > 0;
                    setAddress(e.target.value);
                  }}
                  placeholder="Se rellena según el mapa..."
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-white placeholder-zinc-500 font-medium focus:outline-none focus:border-[#10b981]"
                />
              </div>
            </div>

            {/* Deportes */}
            <div>
              <label className="block font-black uppercase tracking-wider text-zinc-300 mb-1.5">
                Deportes disponibles
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => toggleSport('futbol')}
                  className={`py-2 px-3 rounded-xl border font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                    sports.includes('futbol')
                      ? 'bg-[#10b981]/20 border-[#10b981] text-[#10b981]'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                  }`}
                >
                  <span>⚽</span> Fútbol Sala
                </button>
                <button
                  type="button"
                  onClick={() => toggleSport('basket')}
                  className={`py-2 px-3 rounded-xl border font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                    sports.includes('basket')
                      ? 'bg-[#10b981]/20 border-[#10b981] text-[#10b981]'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                  }`}
                >
                  <span>🏀</span> Baloncesto 3x3
                </button>
              </div>
            </div>

            {/* Iluminación (2 botones claros SÍ / NO) */}
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-zinc-900 border border-zinc-800">
              <span className="font-bold text-zinc-200">¿Tiene focos de luz por la noche?</span>
              <div className="flex items-center gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setLighting(true)}
                  className={`px-3 py-1.5 rounded-lg font-black uppercase text-xs transition cursor-pointer ${
                    lighting
                      ? 'bg-[#10b981] text-black shadow-md'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  💡 SÍ
                </button>
                <button
                  type="button"
                  onClick={() => setLighting(false)}
                  className={`px-3 py-1.5 rounded-lg font-black uppercase text-xs transition cursor-pointer ${
                    !lighting
                      ? 'bg-zinc-700 text-white shadow-md'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  NO
                </button>
              </div>
            </div>
          </div>

          {/* Botones de acción */}
          <div className="flex items-center gap-2 pt-2 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold hover:bg-zinc-700 transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-[#10b981] hover:bg-emerald-400 text-black font-black uppercase tracking-wider transition shadow-lg active:scale-95 cursor-pointer"
            >
              Publicar Cancha
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
