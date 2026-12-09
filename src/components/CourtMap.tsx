import React, { useEffect, useRef, useState } from 'react';
import type { Court, PlayerRecord, SportType } from '../types';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Plus, Lock, Move } from 'lucide-react';

interface CourtMapProps {
  courts: Court[];
  selectedCourtId: string;
  onSelectCourt: (courtId: string) => void;
  players: PlayerRecord[];
  sportMode: SportType;
  onOpenAddCourt: () => void;
  onViewportChange?: (center: { lat: number; lng: number }, zoom: number) => void;
}

export const CourtMap: React.FC<CourtMapProps> = ({
  courts,
  selectedCourtId,
  onSelectCourt,
  players,
  sportMode,
  onOpenAddCourt,
  onViewportChange,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersRef = useRef<{ [courtId: string]: L.Marker }>({});
  const openPopupCourtIdRef = useRef<string | null>(null);
  // Satélite activado por defecto como solicitó el usuario para mejor vista de pistas
  const [mapLayerType, setMapLayerType] = useState<'streets' | 'satellite'>('satellite');
  const [isMapLocked, setIsMapLocked] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(pointer: coarse)').matches : false
  );

  // URL de capas de mapas 100% libres sin marcas de agua ni API keys:
  // - streets: OpenStreetMap (limpio, en español, sin API key)
  // - satellite: Esri World Imagery (satélite real de alta resolución, nítido y gratuito)
  const TILE_URLS = {
    streets: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  };

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const isTouch = window.matchMedia('(pointer: coarse)').matches;
      const map = L.map(mapContainerRef.current, {
        center: [42.818, -1.644],
        zoom: 14,
        zoomControl: false,
        scrollWheelZoom: false,
        dragging: !isTouch,
      });

      const tileLayer = L.tileLayer(TILE_URLS[mapLayerType], {
        attribution:
          mapLayerType === 'streets'
            ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            : '&copy; Esri World Imagery',
        maxZoom: 19,
      }).addTo(map);

      tileLayerRef.current = tileLayer;
      L.control.zoom({ position: 'bottomright' }).addTo(map);

      // Notificar cambio de visor (centro y zoom) para que Añadir Cancha empiece en la misma toma
      map.on('moveend', () => {
        const center = map.getCenter();
        const zoom = map.getZoom();
        onViewportChange?.({ lat: center.lat, lng: center.lng }, zoom);
      });

      // Cerrar popup al tocar fuera en el mapa
      map.on('click', () => {
        openPopupCourtIdRef.current = null;
        map.closePopup();
      });

      mapInstanceRef.current = map;
    }
  }, []);

  // Bloquear/desbloquear arrastre del mapa para no interferir con el scroll táctil en móvil
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (isMapLocked) {
      map.dragging.disable();
    } else {
      map.dragging.enable();
    }
  }, [isMapLocked]);

  // Cambiar capa satélite / callejero
  useEffect(() => {
    if (!mapInstanceRef.current || !tileLayerRef.current) return;
    mapInstanceRef.current.removeLayer(tileLayerRef.current);

    const newLayer = L.tileLayer(TILE_URLS[mapLayerType], {
      attribution:
        mapLayerType === 'streets'
          ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          : '&copy; Esri World Imagery',
      maxZoom: 19,
    }).addTo(mapInstanceRef.current);

    tileLayerRef.current = newLayer;
  }, [mapLayerType]);

  // Actualizar marcadores
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Limpiar marcadores viejos
    Object.values(markersRef.current).forEach((m) => m.remove());
    markersRef.current = {};

    courts.forEach((court) => {
      const isSelected = court.id === selectedCourtId;
      const courtPlayers = players.filter((p) => p.courtId === court.id);
      const totalCount = courtPlayers.reduce((sum, p) => sum + 1 + (p.extraFriends || 0), 0);
      const confirmedCount = courtPlayers
        .filter((p) => p.status === 'confirmed')
        .reduce((sum, p) => sum + 1 + (p.extraFriends || 0), 0);

      const accentHex = sportMode === 'basket' ? '#f97316' : '#10b981';
      const accentBrightHex = sportMode === 'basket' ? '#fb923c' : '#34d399';
      const sportEmoji = sportMode === 'basket' ? '🏀' : '⚽';

      // Pin deportivo estilizado en verde (fútbol) o naranja (basket)
      const customIcon = L.divIcon({
        className: 'custom-court-marker',
        html: `
          <div class="relative cursor-pointer transition-transform duration-300 ${
            isSelected ? 'scale-125 z-50' : 'scale-100 z-10 hover:scale-110'
          }">
            <div style="${
              isSelected
                ? `background: ${accentHex}; color: #000; box-shadow: 0 0 0 4px ${accentHex}66, 0 10px 25px rgba(0,0,0,0.5);`
                : `background: #18181b; color: #fff; border: 2px solid ${accentHex};`
            }" class="w-10 h-10 rounded-2xl flex items-center justify-center font-black text-sm shadow-lg">
              ${sportEmoji}
            </div>
            ${
              confirmedCount > 0
                ? `<span style="background: ${accentBrightHex};" class="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-zinc-950 animate-pulse"></span>`
                : ''
            }
          </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      });

      const marker = L.marker([court.coordinates.lat, court.coordinates.lng], {
        icon: customIcon,
      }).addTo(map);

      // Popup informativo estilo Google Maps (autoPan: false evita que flyTo lo cierre al instante)
      marker.bindPopup(
        `
        <div style="font-family: inherit; color: #f4f4f5; background: #090b0e; padding: 10px; border-radius: 16px; border: 1px solid #1e2530; min-width: 200px;">
          <div style="font-weight: 900; text-transform: uppercase; font-size: 13px; color: ${accentHex}; margin-bottom: 2px;">
            ${court.name}
          </div>
          <div style="font-size: 10px; color: #94a3b8; margin-bottom: 8px;">
            📍 ${court.neighborhood}
          </div>
          <div style="font-size: 11px; font-weight: bold; color: #fff; margin-bottom: 8px; background: #131720; padding: 6px; border-radius: 8px;">
            👥 ${totalCount} apuntados hoy ${
              confirmedCount > 0 ? `<br><span style="color: ${accentBrightHex};">⚡ ${confirmedCount} en la pista</span>` : ''
            }
          </div>
          <div style="display: flex; gap: 4px;">
            <button id="btn-select-${court.id}" style="flex: 1; background: ${accentHex}; color: #000; font-weight: 900; font-size: 11px; padding: 6px 8px; border-radius: 8px; border: none; cursor: pointer; text-transform: uppercase;">
              Ver Cancha
            </button>
            <button id="btn-share-${court.id}" style="background: #1e2530; color: ${accentHex}; font-size: 11px; padding: 6px 8px; border-radius: 8px; border: 1px solid #27303f; cursor: pointer;" title="Copiar enlace directo">
              🔗
            </button>
            <a href="${court.mapsDirectUrl}" target="_blank" style="background: #1e2530; color: #fff; font-size: 11px; padding: 6px 8px; border-radius: 8px; text-decoration: none; display: flex; align-items: center; justify-content: center;" title="Abrir en Google Maps">
              ↗
            </a>
          </div>
        </div>
      `,
        { autoPan: false, closeOnClick: false }
      );

      marker.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        openPopupCourtIdRef.current = court.id;
        onSelectCourt(court.id);
        marker.openPopup();
        map.flyTo([court.coordinates.lat, court.coordinates.lng], 15, {
          duration: 0.65,
        });
      });

      markersRef.current[court.id] = marker;
    });

    // Mantener abierto el popup de la cancha clicada tras re-renderizar los marcadores
    if (openPopupCourtIdRef.current && markersRef.current[openPopupCourtIdRef.current]) {
      markersRef.current[openPopupCourtIdRef.current].openPopup();
    }

    const handlePopupClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target && target.id) {
        if (target.id.startsWith('btn-select-')) {
          const id = target.id.replace('btn-select-', '');
          onSelectCourt(id);
        } else if (target.id.startsWith('btn-share-')) {
          const id = target.id.replace('btn-share-', '');
          const shareUrl = `${window.location.origin}${window.location.pathname}?court=${id}&sport=${sportMode}`;
          navigator.clipboard.writeText(shareUrl).then(() => {
            target.innerText = '✓';
            setTimeout(() => {
              target.innerText = '🔗';
            }, 2000);
          });
        }
      }
    };

    document.addEventListener('click', handlePopupClick);
    return () => {
      document.removeEventListener('click', handlePopupClick);
    };
  }, [courts, selectedCourtId, players, sportMode]);

  // Si cambia la cancha seleccionada desde fuera, volar a ella sin cerrar el popup
  useEffect(() => {
    const selected = courts.find((c) => c.id === selectedCourtId);
    if (selected && mapInstanceRef.current) {
      mapInstanceRef.current.flyTo(
        [selected.coordinates.lat, selected.coordinates.lng],
        15,
        { duration: 0.65 }
      );
      if (openPopupCourtIdRef.current === selected.id && markersRef.current[selected.id]) {
        markersRef.current[selected.id].openPopup();
      }
    }
  }, [selectedCourtId]);

  return (
    <div className="relative w-full h-[360px] sm:h-[420px] rounded-3xl overflow-hidden border border-zinc-800 shadow-2xl">
      {/* Contenedor Leaflet */}
      <div ref={mapContainerRef} className="w-full h-full z-0 bg-[#090b0e]" />

      {/* Controles flotantes superiores */}
      <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between pointer-events-none">
        {/* Switcher Satélite / Callejero */}
        <div className="pointer-events-auto flex items-center gap-1 bg-zinc-950/90 backdrop-blur-md p-1 rounded-xl border border-zinc-800 shadow-lg text-[10px] font-black uppercase">
          <button
            type="button"
            onClick={() => setMapLayerType('satellite')}
            className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
              mapLayerType === 'satellite'
                ? 'bg-[var(--accent)] text-black shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Satélite
          </button>
          <button
            type="button"
            onClick={() => setMapLayerType('streets')}
            className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
              mapLayerType === 'streets'
                ? 'bg-[var(--accent)] text-black shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Callejero
          </button>
        </div>

        {/* Botón Añadir Cancha */}
        <button
          type="button"
          onClick={onOpenAddCourt}
          className="pointer-events-auto px-3 py-2 rounded-xl bg-zinc-950/90 hover:bg-zinc-900 text-white border border-[var(--accent)]/50 shadow-xl backdrop-blur-md flex items-center gap-1.5 text-xs font-black uppercase tracking-wider transition active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[var(--accent)] stroke-[3]" />
          <span>Añadir Cancha</span>
        </button>
      </div>

      {/* Leyenda + botón bloquear/mover mapa en inferior izquierda */}
      <div className="absolute bottom-3 left-3 z-10 flex items-center gap-2">
        <div className="p-2 rounded-xl bg-zinc-950/90 backdrop-blur-md border border-zinc-800 text-[10px] text-zinc-300 flex items-center gap-2.5">
          <span className="flex items-center gap-1 font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent)]" />
            Seleccionada
          </span>
          <span className="flex items-center gap-1 font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent-bright)] animate-pulse" />
            En pista
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsMapLocked((prev) => !prev)}
          className={`px-2.5 py-2 rounded-xl backdrop-blur-md border text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-lg cursor-pointer transition ${
            isMapLocked
              ? 'bg-zinc-950/90 border-zinc-800 text-zinc-300 hover:text-white'
              : 'bg-[var(--accent)] border-[var(--accent)] text-black'
          }`}
          title={isMapLocked ? 'Desbloquear para mover el mapa' : 'Fijar mapa para hacer scroll sin moverlo'}
        >
          {isMapLocked ? (
            <>
              <Move className="w-3 h-3 text-[var(--accent)]" />
              <span>Mover</span>
            </>
          ) : (
            <>
              <Lock className="w-3 h-3" />
              <span>Fijar</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
