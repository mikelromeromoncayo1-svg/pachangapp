import React, { useId, useState, useEffect } from 'react';
import type { SportType } from '../types';
import type { WeatherDay } from '../utils/weather';

interface CourtChatBackdropProps {
  sportMode: SportType;
  weather?: WeatherDay;
  /** Si se pasa (ej. en Explorar), dibuja el corro de personitas creciendo según apuntados (o una personita dudando si es 0) */
  crowdCount?: number;
}

type SkyPhase = 'dawn' | 'day' | 'sunset' | 'night';

/**
 * Calcula la fase del cielo real para Pamplona según el mes del año y la hora decimal
 * (en invierno anochece sobre las 18:30, en entretiempo ~20:00 y en verano ~21:30).
 */
function getSkyPhase(date: Date): SkyPhase {
  const month = date.getMonth(); // 0 = ene .. 11 = dic
  const h = date.getHours() + date.getMinutes() / 60;

  // Verano (mayo - agosto)
  if (month >= 4 && month <= 7) {
    if (h >= 6 && h < 8) return 'dawn';
    if (h >= 8 && h < 20) return 'day';
    if (h >= 20 && h < 21.5) return 'sunset';
    return 'night';
  }
  // Invierno (noviembre - febrero)
  if (month >= 10 || month <= 1) {
    if (h >= 7.5 && h < 9) return 'dawn';
    if (h >= 9 && h < 17) return 'day';
    if (h >= 17 && h < 18.5) return 'sunset';
    return 'night';
  }
  // Primavera / Otoño (marzo-abril, septiembre-octubre)
  if (h >= 7 && h < 8.5) return 'dawn';
  if (h >= 8.5 && h < 18.5) return 'day';
  if (h >= 18.5 && h < 20) return 'sunset';
  return 'night';
}

// Posiciones en corro / rondo alrededor del círculo central (crece de 3 hasta 8 personitas visibles)
const RONDO_POSITIONS: Array<{ x: number; y: number; delay: string; scale: number; flip?: boolean }> = [
  { x: 162, y: 282, delay: '0s', scale: 1 },
  { x: 200, y: 266, delay: '0.28s', scale: 0.92 },
  { x: 238, y: 282, delay: '0.55s', scale: 1, flip: true },
  { x: 222, y: 298, delay: '0.18s', scale: 1.05, flip: true },
  { x: 178, y: 298, delay: '0.42s', scale: 1.05 },
  { x: 172, y: 269, delay: '0.7s', scale: 0.93 },
  { x: 228, y: 269, delay: '0.85s', scale: 0.93, flip: true },
  { x: 200, y: 302, delay: '0.35s', scale: 1.08 },
];

export const CourtChatBackdrop: React.FC<CourtChatBackdropProps> = ({
  sportMode,
  weather,
  crowdCount,
}) => {
  const uid = useId().replace(/:/g, '');
  const [nowDate, setNowDate] = useState<Date>(() => new Date());

  // Comprobar cambio de hora en vivo cada minuto para animar transiciones si alguien mira en ese momento
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowDate(new Date());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const phase = getSkyPhase(nowDate);

  const isRainy = Boolean(
    weather &&
      (weather.rainProb >= 50 ||
        weather.icon === '🌧️' ||
        weather.icon === '🌦️' ||
        weather.icon === '⛈️')
  );
  const isCloudy = Boolean(
    isRainy || (weather && (weather.icon === '⛅' || weather.icon === '🌫️'))
  );
  const floodlightsOn = phase === 'night' || phase === 'sunset' || isRainy;
  const isBasket = sportMode === 'basket';

  const skyColors: Record<SkyPhase, [string, string, string]> = {
    dawn: isRainy
      ? ['#1e293b', '#475569', '#94a3b8']
      : ['#312e81', '#be185d', '#fdba74'],
    day: isRainy
      ? ['#1e293b', '#334155', '#64748b']
      : ['#0369a1', '#38bdf8', '#bae6fd'],
    sunset: isRainy
      ? ['#1e1b4b', '#4c1d95', '#9d174d']
      : ['#2e1065', '#db2777', '#fb923c'],
    night: isRainy
      ? ['#020617', '#0f172a', '#1e293b']
      : ['#030712', '#0f172a', '#1e1b4b'],
  };

  const [skyTop, skyMid, skyBottom] = skyColors[phase];

  const mountainFar =
    phase === 'day' && !isRainy
      ? '#1e3a5f'
      : phase === 'sunset'
      ? '#3b1548'
      : '#111827';
  const mountainNear =
    phase === 'day' && !isRainy
      ? '#0f2942'
      : phase === 'sunset'
      ? '#1f0d2e'
      : '#090d16';

  const courtSurface = isBasket ? '#2d1910' : '#0c291f';
  const courtLine = isBasket ? 'rgba(251, 146, 60, 0.68)' : 'rgba(52, 211, 153, 0.68)';
  const accentHex = isBasket ? '#fb923c' : '#34d399';

  const visiblePeople =
    typeof crowdCount === 'number' ? Math.min(crowdCount, RONDO_POSITIONS.length) : 0;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      <svg
        viewBox="0 0 400 320"
        preserveAspectRatio="xMidYMax slice"
        className="w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={skyTop} className="transition-all duration-[2000ms]" />
            <stop offset="55%" stopColor={skyMid} className="transition-all duration-[2000ms]" />
            <stop offset="100%" stopColor={skyBottom} className="transition-all duration-[2000ms]" />
          </linearGradient>

          <radialGradient id={`sun-${uid}`} cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              stopColor={phase === 'night' ? '#e2e8f0' : '#fef08a'}
              stopOpacity="0.95"
            />
            <stop
              offset="45%"
              stopColor={phase === 'sunset' ? '#fb7185' : phase === 'night' ? '#94a3b8' : '#fde047'}
              stopOpacity="0.45"
            />
            <stop offset="100%" stopColor={skyMid} stopOpacity="0" />
          </radialGradient>

          {/* Haz de foco blanco de cancha pública */}
          <linearGradient id={`beam-l-${uid}`} x1="0" y1="0" x2="0.7" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.58" />
            <stop offset="45%" stopColor="#f0f9ff" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`beam-r-${uid}`} x1="1" y1="0" x2="0.3" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.58" />
            <stop offset="45%" stopColor="#f0f9ff" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0" />
          </linearGradient>

          <radialGradient id={`lamp-glow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="35%" stopColor="#e0f2fe" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={`pitch-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={courtSurface} />
            <stop offset="100%" stopColor="#07090d" />
          </linearGradient>
        </defs>

        {/* 1. Cielo atmosférico con transición suave */}
        <rect width="400" height="320" fill={`url(#sky-${uid})`} />

        {/* 2. Estrellas en Modo Noche sin lluvia */}
        <g
          fill="#ffffff"
          className="transition-opacity duration-[2000ms]"
          opacity={phase === 'night' && !isRainy ? 0.8 : 0}
        >
          <circle cx="42" cy="36" r="1.1" />
          <circle cx="96" cy="24" r="0.9" />
          <circle cx="148" cy="52" r="1.2" />
          <circle cx="212" cy="28" r="0.8" />
          <circle cx="268" cy="46" r="1.3" />
          <circle cx="326" cy="26" r="1" />
          <circle cx="364" cy="58" r="0.9" />
          <circle cx="182" cy="76" r="0.8" />
          <circle cx="294" cy="82" r="1.1" />
        </g>

        {/* 3. Sol / Luna con transición suave */}
        <g className="transition-opacity duration-[2000ms]" opacity={isRainy ? 0 : 1}>
          <circle
            cx={phase === 'sunset' ? 200 : phase === 'dawn' ? 110 : 300}
            cy={phase === 'sunset' ? 168 : phase === 'dawn' ? 156 : 72}
            r={phase === 'sunset' ? 68 : 44}
            fill={`url(#sun-${uid})`}
          />
          <circle
            cx={phase === 'sunset' ? 200 : phase === 'dawn' ? 110 : 300}
            cy={phase === 'sunset' ? 168 : phase === 'dawn' ? 156 : 72}
            r={phase === 'sunset' ? 18 : 12}
            fill={phase === 'night' ? '#f8fafc' : '#fef9c3'}
            opacity={0.92}
          />
        </g>

        {/* 4. Nubes suaves */}
        {(isCloudy || phase === 'sunset' || phase === 'dawn') && (
          <g
            fill={
              phase === 'sunset' && !isRainy
                ? '#fda4af'
                : isRainy
                ? '#475569'
                : '#ffffff'
            }
            opacity={isRainy ? 0.38 : 0.24}
          >
            <ellipse cx="90" cy="88" rx="58" ry="14" />
            <ellipse cx="122" cy="82" rx="34" ry="11" />
            <ellipse cx="304" cy="104" rx="64" ry="15" />
            <ellipse cx="272" cy="96" rx="38" ry="10" />
            <ellipse cx="200" cy="64" rx="46" ry="10" />
          </g>
        )}

        {/* 5. Silueta de montañas (estilo Pamplona / San Cristóbal) */}
        <path
          d="M0 218 Q48 164 106 184 T218 172 T332 180 L400 164 L400 245 L0 245 Z"
          fill={mountainFar}
          opacity="0.9"
          className="transition-colors duration-[2000ms]"
        />
        <path
          d="M0 234 Q72 192 146 210 T288 196 T400 212 L400 258 L0 258 Z"
          fill={mountainNear}
          className="transition-colors duration-[2000ms]"
        />

        {/* 6. Valla metálica trasera de la pista callejera */}
        <g stroke="rgba(255,255,255,0.14)" strokeWidth="1">
          <line x1="16" y1="226" x2="384" y2="226" />
          <line x1="16" y1="242" x2="384" y2="242" />
          <line x1="40" y1="224" x2="40" y2="258" />
          <line x1="120" y1="224" x2="120" y2="258" />
          <line x1="200" y1="224" x2="200" y2="258" />
          <line x1="280" y1="224" x2="280" y2="258" />
          <line x1="360" y1="224" x2="360" y2="258" />
        </g>

        {/* 7. Torres de 1 foco público a cada lado (centradas en zona segura para móvil) */}
        <g>
          {/* Poste izquierdo con brazo inclinado */}
          <line x1="66" y1="142" x2="66" y2="256" stroke="#475569" strokeWidth="2.8" />
          <line x1="66" y1="144" x2="78" y2="138" stroke="#64748b" strokeWidth="2.2" />
          <rect
            x="73"
            y="134"
            width="15"
            height="5.5"
            rx="2"
            transform="rotate(24 80 137)"
            fill="#e2e8f0"
          />

          {/* Poste derecho con brazo inclinado */}
          <line x1="334" y1="142" x2="334" y2="256" stroke="#475569" strokeWidth="2.8" />
          <line x1="334" y1="144" x2="322" y2="138" stroke="#64748b" strokeWidth="2.2" />
          <rect
            x="312"
            y="134"
            width="15"
            height="5.5"
            rx="2"
            transform="rotate(-24 320 137)"
            fill="#e2e8f0"
          />

          {floodlightsOn && (
            <g key={`lights-${phase}`} className="animate-floodlight-on">
              {/* Conos de luz blanca cubriendo la pista */}
              <polygon points="80,140 34,306 212,306" fill={`url(#beam-l-${uid})`} />
              <polygon points="320,140 188,306 366,306" fill={`url(#beam-r-${uid})`} />
              {/* Halo blanco brillante en cada foco */}
              <circle cx="80" cy="139" r="18" fill={`url(#lamp-glow-${uid})`} />
              <circle cx="320" cy="139" r="18" fill={`url(#lamp-glow-${uid})`} />
              <circle cx="80" cy="139" r="4.5" fill="#ffffff" />
              <circle cx="320" cy="139" r="4.5" fill="#ffffff" />
            </g>
          )}
        </g>

        {/* 8. Pista vista lateral en perspectiva con líneas completas de campo */}
        <polygon points="0,254 400,254 400,320 0,320" fill={`url(#pitch-${uid})`} />
        {/* Rectángulo exterior del campo en perspectiva (zona segura centrada) */}
        <polygon
          points="66,258 334,258 364,313 36,313"
          fill={isBasket ? 'rgba(249,115,22,0.08)' : 'rgba(16,185,129,0.09)'}
          stroke={courtLine}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        {/* Línea de medio campo y círculo central */}
        <line x1="200" y1="258" x2="200" y2="313" stroke={courtLine} strokeWidth="1.5" />
        <ellipse
          cx="200"
          cy="285"
          rx="32"
          ry="11"
          fill="none"
          stroke={courtLine}
          strokeWidth="1.5"
        />
        <circle cx="200" cy="285" r="2.2" fill={courtLine} />

        {/* Líneas específicas de áreas según deporte */}
        {isBasket ? (
          <g fill="none" stroke={courtLine} strokeWidth="1.4">
            {/* Zona pintada + triple izquierda */}
            <polygon
              points="55,274 106,274 100,296 44,296"
              fill="rgba(249,115,22,0.14)"
            />
            <path d="M 106 274 A 10 11 0 0 1 100 296" />
            <path d="M 62 262 Q 144 285 40 309" strokeDasharray="3 2" opacity="0.8" />

            {/* Zona pintada + triple derecha */}
            <polygon
              points="345,274 294,274 300,296 356,296"
              fill="rgba(249,115,22,0.14)"
            />
            <path d="M 294 274 A 10 11 0 0 0 300 296" />
            <path d="M 338 262 Q 256 285 360 309" strokeDasharray="3 2" opacity="0.8" />
          </g>
        ) : (
          <g fill="none" stroke={courtLine} strokeWidth="1.4">
            {/* Área de fútbol sala izquierda + punto de penalti */}
            <path d="M 59 269 Q 112 285 45 301" />
            <circle cx="84" cy="285" r="1.8" fill={courtLine} />

            {/* Área de fútbol sala derecha + punto de penalti */}
            <path d="M 341 269 Q 288 285 355 301" />
            <circle cx="316" cy="285" r="1.8" fill={courtLine} />
          </g>
        )}

        {/* 9. Equipamiento lateral centrado exactamente sobre cada línea de fondo */}
        {isBasket ? (
          <g>
            {/* Canasta izquierda */}
            <line x1="48" y1="224" x2="48" y2="288" stroke="#94a3b8" strokeWidth="2.8" />
            <line x1="48" y1="230" x2="64" y2="230" stroke="#94a3b8" strokeWidth="2.2" />
            <rect x="62" y="218" width="4" height="22" rx="1" fill="#f8fafc" />
            <line x1="66" y1="234" x2="77" y2="234" stroke="#f97316" strokeWidth="2.5" />
            <path d="M67 235 L69 245 L74 245 L76 235" fill="none" stroke="#e2e8f0" strokeWidth="1" opacity="0.85" />

            {/* Canasta derecha */}
            <line x1="352" y1="224" x2="352" y2="288" stroke="#94a3b8" strokeWidth="2.8" />
            <line x1="352" y1="230" x2="336" y2="230" stroke="#94a3b8" strokeWidth="2.2" />
            <rect x="334" y="218" width="4" height="22" rx="1" fill="#f8fafc" />
            <line x1="334" y1="234" x2="323" y2="234" stroke="#f97316" strokeWidth="2.5" />
            <path d="M333 235 L331 245 L326 245 L324 235" fill="none" stroke="#e2e8f0" strokeWidth="1" opacity="0.85" />
          </g>
        ) : (
          <g>
            {/* Portería izquierda centrada en su línea de fondo (y=276..294) */}
            {/* Red trasera */}
            <polygon
              points="44,291 53,273 53,253 44,271"
              fill="rgba(255,255,255,0.08)"
              stroke="rgba(255,255,255,0.35)"
              strokeWidth="1"
            />
            <polygon
              points="44,291 55,293 64,275 53,273"
              fill="rgba(255,255,255,0.05)"
            />
            {/* Malla sutil */}
            <path
              d="M44 281 L53 263 M49 272 L49 291 M55 273 L44 271 M60 264 L49 262 M64 255 L53 253"
              stroke="rgba(255,255,255,0.32)"
              strokeWidth="0.8"
            />
            {/* Marco blanco principal (postes + larguero) */}
            <path
              d="M55 293 L55 268 L64 250 L64 275"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Portería derecha centrada en su línea de fondo (espejo simétrico) */}
            <polygon
              points="356,291 347,273 347,253 356,271"
              fill="rgba(255,255,255,0.08)"
              stroke="rgba(255,255,255,0.35)"
              strokeWidth="1"
            />
            <polygon
              points="356,291 345,293 336,275 347,273"
              fill="rgba(255,255,255,0.05)"
            />
            <path
              d="M356 281 L347 263 M351 272 L351 291 M345 273 L356 271 M340 264 L351 262 M336 255 L347 253"
              stroke="rgba(255,255,255,0.32)"
              strokeWidth="0.8"
            />
            <path
              d="M345 293 L345 268 L336 250 L336 275"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* 10. Escena viva en la pista según nº de apuntados:
            0 -> personita con balón en la banda dudando si entrar
            1 -> toques/botes, tiro a portería/canasta y recoger balón en bucle
            2 -> 2 jugadores dándose pases
            3+ -> rondo/corro calentando pasándose el balón (crece hasta 8) */}
        {typeof crowdCount === 'number' && (
          <g>
            {crowdCount === 0 ? (
              /* 0 apuntados: personita en la línea de banda con el balón dudando si entrar */
              <g transform="translate(142, 266)">
                <g className="animate-sideline-hesitate">
                  <ellipse cx="0" cy="24" rx="10" ry="2.8" fill="rgba(0,0,0,0.45)" />
                  {/* Balón junto a su pie en la línea de banda */}
                  <circle
                    cx="12"
                    cy="21"
                    r="4"
                    fill={isBasket ? '#f97316' : '#f8fafc'}
                    stroke="#090b0e"
                    strokeWidth="1"
                  />
                  {/* Cabeza y tronco */}
                  <circle cx="0" cy="-6" r="5.4" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.2" />
                  <line x1="0" y1="0" x2="0" y2="14" stroke="#f8fafc" strokeWidth="2.4" strokeLinecap="round" />
                  {/* Brazo derecho pivotando desde el hombro en gesto de duda */}
                  <g transform="translate(0, 4)">
                    <path
                      d="M0 0 L8 -3 L11 -7"
                      fill="none"
                      stroke="#f8fafc"
                      strokeWidth="2"
                      strokeLinecap="round"
                      className="limb-doubt-arm"
                    />
                  </g>
                  <line x1="0" y1="4" x2="-6" y2="11" stroke="#f8fafc" strokeWidth="2" strokeLinecap="round" />
                  {/* Piernas (pie delantero tantea el balón) */}
                  <line x1="0" y1="14" x2="-4" y2="23" stroke="#f8fafc" strokeWidth="2.2" strokeLinecap="round" />
                  <g transform="translate(0, 14)">
                    <line x1="0" y1="0" x2="5" y2="9" stroke="#f8fafc" strokeWidth="2.2" strokeLinecap="round" className="limb-doubt-arm" />
                  </g>
                  <text
                    x="13"
                    y="-10"
                    textAnchor="middle"
                    fill={accentHex}
                    stroke="#090b0e"
                    strokeWidth="0.8"
                    paintOrder="stroke"
                    fontSize="17"
                    fontWeight="900"
                    className="animate-wonder-float"
                  >
                    ?
                  </text>
                </g>
              </g>
            ) : crowdCount === 1 ? (
              /* 1 apuntado: toques/botes, chute/tiro y correr a recoger el balón 100% sincronizado */
              <g transform="translate(206, 272)">
                <g className="animate-solo-player">
                  <ellipse cx="0" cy="19" rx="8" ry="2.4" fill="rgba(0,0,0,0.45)" />
                  <circle cx="0" cy="-6" r="5" fill={accentHex} stroke="#090b0e" strokeWidth="1.1" />
                  <line x1="0" y1="-1" x2="0" y2="11" stroke={accentHex} strokeWidth="2.3" strokeLinecap="round" />
                  {/* Brazos pivotando desde el hombro (0, 3) */}
                  <g transform="translate(0, 3)">
                    <line
                      x1="0"
                      y1="0"
                      x2="7"
                      y2="5"
                      stroke={accentHex}
                      strokeWidth="2"
                      strokeLinecap="round"
                      className={isBasket ? 'solo-bask-arm-r' : 'solo-fut-arm-r'}
                    />
                    <line
                      x1="0"
                      y1="0"
                      x2="-6"
                      y2="5"
                      stroke={accentHex}
                      strokeWidth="2"
                      strokeLinecap="round"
                      className={isBasket ? 'solo-bask-arm-l' : 'solo-fut-arm-l'}
                    />
                  </g>
                  {/* Piernas pivotando desde la cadera (0, 11) */}
                  <g transform="translate(0, 11)">
                    <line
                      x1="0"
                      y1="0"
                      x2="-3.5"
                      y2="7.5"
                      stroke={accentHex}
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      className="solo-fut-leg-l"
                    />
                    <line
                      x1="0"
                      y1="0"
                      x2="4"
                      y2="7.5"
                      stroke={accentHex}
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      className="solo-fut-leg-r"
                    />
                  </g>
                </g>
                {/* Balón animado: toques/botes -> disparo/tiro -> vuelve */}
                <g transform="translate(12, 16)">
                  <circle
                    cx="0"
                    cy="0"
                    r="4"
                    fill={isBasket ? '#f97316' : '#f8fafc'}
                    stroke="#090b0e"
                    strokeWidth="1"
                    className={isBasket ? 'animate-solo-ball-basket' : 'animate-solo-ball-futbol'}
                  />
                </g>
              </g>
            ) : crowdCount === 2 ? (
              /* 2 apuntados: se pasan el balón frente a frente sincronizados con cada pase */
              <g>
                {/* Jugador izquierda */}
                <g transform="translate(148, 276)">
                  <ellipse cx="0" cy="18" rx="7.5" ry="2.2" fill="rgba(0,0,0,0.45)" />
                  <circle cx="0" cy="-6" r="5" fill="#f8fafc" stroke="#090b0e" strokeWidth="1" />
                  <line x1="0" y1="-1" x2="0" y2="10" stroke="#f8fafc" strokeWidth="2.2" strokeLinecap="round" />
                  <g transform="translate(0, 2)">
                    <line
                      x1="0"
                      y1="0"
                      x2="6"
                      y2="4"
                      stroke="#f8fafc"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      className={isBasket ? 'pass-throw-l' : ''}
                    />
                    <line x1="0" y1="0" x2="-5" y2="6" stroke="#f8fafc" strokeWidth="1.9" strokeLinecap="round" />
                  </g>
                  <g transform="translate(0, 10)">
                    <line x1="0" y1="0" x2="-3.5" y2="7" stroke="#f8fafc" strokeWidth="2" strokeLinecap="round" />
                    <line
                      x1="0"
                      y1="0"
                      x2="4"
                      y2="7"
                      stroke="#f8fafc"
                      strokeWidth="2"
                      strokeLinecap="round"
                      className={!isBasket ? 'pass-kick-l' : ''}
                    />
                  </g>
                </g>

                {/* Jugador derecha */}
                <g transform="translate(252, 276)">
                  <ellipse cx="0" cy="18" rx="7.5" ry="2.2" fill="rgba(0,0,0,0.45)" />
                  <circle cx="0" cy="-6" r="5" fill={accentHex} stroke="#090b0e" strokeWidth="1" />
                  <line x1="0" y1="-1" x2="0" y2="10" stroke={accentHex} strokeWidth="2.2" strokeLinecap="round" />
                  <g transform="translate(0, 2)">
                    <line
                      x1="0"
                      y1="0"
                      x2="-6"
                      y2="4"
                      stroke={accentHex}
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      className={isBasket ? 'pass-throw-r' : ''}
                    />
                    <line x1="0" y1="0" x2="5" y2="6" stroke={accentHex} strokeWidth="1.9" strokeLinecap="round" />
                  </g>
                  <g transform="translate(0, 10)">
                    <line
                      x1="0"
                      y1="0"
                      x2="-4"
                      y2="7"
                      stroke={accentHex}
                      strokeWidth="2"
                      strokeLinecap="round"
                      className={!isBasket ? 'pass-kick-r' : ''}
                    />
                    <line x1="0" y1="0" x2="3.5" y2="7" stroke={accentHex} strokeWidth="2" strokeLinecap="round" />
                  </g>
                </g>

                {/* Balón yendo y viniendo en pase */}
                <g transform="translate(200, 290)">
                  <circle
                    cx="0"
                    cy="0"
                    r="4"
                    fill={isBasket ? '#f97316' : '#f8fafc'}
                    stroke="#090b0e"
                    strokeWidth="1"
                    className={isBasket ? 'animate-pass-two-basket' : 'animate-pass-two-futbol'}
                  />
                </g>
              </g>
            ) : (
              /* 3+ apuntados: rondo / corro calentando pasándose el balón (crece hasta 8) */
              <g>
                {RONDO_POSITIONS.slice(0, visiblePeople).map((pos, idx) => (
                  <g
                    key={idx}
                    transform={`translate(${pos.x}, ${pos.y}) scale(${pos.scale})`}
                  >
                    <g
                      className="animate-corro-bob"
                      style={{ animationDelay: pos.delay }}
                    >
                      <ellipse cx="0" cy="18" rx="7" ry="2.2" fill="rgba(0,0,0,0.45)" />
                      <circle
                        cx="0"
                        cy="-6"
                        r="4.8"
                        fill={idx % 2 === 0 ? '#f8fafc' : accentHex}
                        stroke="#090b0e"
                        strokeWidth="1"
                      />
                      <line
                        x1="0"
                        y1="-1"
                        x2="0"
                        y2="10"
                        stroke={idx % 2 === 0 ? '#f8fafc' : accentHex}
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                      <g transform="translate(0, 2)">
                        <line
                          x1="0"
                          y1="0"
                          x2={pos.flip ? -6 : 6}
                          y2="3.5"
                          stroke={idx % 2 === 0 ? '#f8fafc' : accentHex}
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          className={isBasket ? 'rondo-kick' : ''}
                          style={{ animationDelay: `${idx * 0.65}s` }}
                        />
                        <line
                          x1="0"
                          y1="0"
                          x2={pos.flip ? 4 : -4}
                          y2="6"
                          stroke={idx % 2 === 0 ? '#f8fafc' : accentHex}
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                      </g>
                      <g transform="translate(0, 10)">
                        <line
                          x1="0"
                          y1="0"
                          x2="-3.5"
                          y2="7"
                          stroke={idx % 2 === 0 ? '#f8fafc' : accentHex}
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                        <line
                          x1="0"
                          y1="0"
                          x2="3.5"
                          y2="7"
                          stroke={idx % 2 === 0 ? '#f8fafc' : accentHex}
                          strokeWidth="2"
                          strokeLinecap="round"
                          className={!isBasket ? 'rondo-kick' : ''}
                          style={{ animationDelay: `${idx * 0.65}s` }}
                        />
                      </g>
                    </g>
                  </g>
                ))}

                {/* Balón circulando en pases por el rondo */}
                <g transform="translate(200, 286)">
                  <circle
                    cx="0"
                    cy="0"
                    r="4"
                    fill={isBasket ? '#f97316' : '#f8fafc'}
                    stroke="#090b0e"
                    strokeWidth="1"
                    className="animate-rondo-ball"
                  />
                </g>
              </g>
            )}
          </g>
        )}

        {/* 11. Gotas de lluvia sutiles si llueve en Pamplona */}
        {isRainy && (
          <g stroke="#bae6fd" strokeWidth="1" opacity="0.42">
            <line x1="48" y1="24" x2="40" y2="48" />
            <line x1="108" y1="54" x2="100" y2="78" />
            <line x1="168" y1="18" x2="160" y2="42" />
            <line x1="232" y1="68" x2="224" y2="92" />
            <line x1="296" y1="30" x2="288" y2="54" />
            <line x1="352" y1="74" x2="344" y2="98" />
            <line x1="78" y1="126" x2="70" y2="150" />
            <line x1="196" y1="118" x2="188" y2="142" />
            <line x1="318" y1="132" x2="310" y2="156" />
          </g>
        )}
      </svg>

      {/* Velo translúcido equilibrado: fondo bien visible y contenido 100% legible */}
      <div className="chat-backdrop-veil absolute inset-0 bg-gradient-to-b from-[#090b0e]/42 via-[#090b0e]/24 to-[#090b0e]/48" />
    </div>
  );
};
