import React, { useId } from 'react';
import type { SportType } from '../types';
import type { WeatherDay } from '../utils/weather';

interface CourtChatBackdropProps {
  sportMode: SportType;
  weather?: WeatherDay;
}

type SkyPhase = 'dawn' | 'day' | 'sunset' | 'night';

function getSkyPhase(hour: number): SkyPhase {
  if (hour >= 6 && hour < 9) return 'dawn';
  if (hour >= 9 && hour < 17) return 'day';
  if (hour >= 17 && hour < 21) return 'sunset';
  return 'night';
}

export const CourtChatBackdrop: React.FC<CourtChatBackdropProps> = ({
  sportMode,
  weather,
}) => {
  const uid = useId().replace(/:/g, '');
  const hour = new Date().getHours();
  const phase = getSkyPhase(hour);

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

  // Paletas atmosféricas inspiradas en ilustración suave (cielo + montañas + pista)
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

  const courtSurface = isBasket ? '#271710' : '#0b221a';
  const courtLine = isBasket ? 'rgba(251, 146, 60, 0.45)' : 'rgba(52, 211, 153, 0.45)';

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
            <stop offset="0%" stopColor={skyTop} />
            <stop offset="55%" stopColor={skyMid} />
            <stop offset="100%" stopColor={skyBottom} />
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

          <linearGradient id={`beam-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0" />
          </linearGradient>

          <linearGradient id={`pitch-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={courtSurface} />
            <stop offset="100%" stopColor="#07090d" />
          </linearGradient>
        </defs>

        {/* 1. Cielo atmosférico */}
        <rect width="400" height="320" fill={`url(#sky-${uid})`} />

        {/* 2. Estrellas en Modo Noche sin lluvia */}
        {phase === 'night' && !isRainy && (
          <g fill="#ffffff" opacity="0.75">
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
        )}

        {/* 3. Sol / Luna con resplandor suave */}
        {!isRainy && (
          <g>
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
              opacity={phase === 'night' ? 0.9 : 0.92}
            />
          </g>
        )}

        {/* 4. Nubes suaves (siempre ligeras al atardecer o más densas si hay nubes/lluvia) */}
        {(isCloudy || phase === 'sunset' || phase === 'dawn') && (
          <g
            fill={
              phase === 'sunset' && !isRainy
                ? '#fda4af'
                : isRainy
                ? '#475569'
                : '#ffffff'
            }
            opacity={isRainy ? 0.36 : 0.22}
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
          opacity="0.88"
        />
        <path
          d="M0 234 Q72 192 146 210 T288 196 T400 212 L400 258 L0 258 Z"
          fill={mountainNear}
        />

        {/* 6. Valla metálica trasera de la pista callejera */}
        <g stroke="rgba(255,255,255,0.12)" strokeWidth="1">
          <line x1="16" y1="226" x2="384" y2="226" />
          <line x1="16" y1="242" x2="384" y2="242" />
          <line x1="40" y1="224" x2="40" y2="258" />
          <line x1="120" y1="224" x2="120" y2="258" />
          <line x1="200" y1="224" x2="200" y2="258" />
          <line x1="280" y1="224" x2="280" y2="258" />
          <line x1="360" y1="224" x2="360" y2="258" />
        </g>

        {/* 7. Torres de focos de la cancha */}
        <g>
          {/* Torre izquierda */}
          <line x1="46" y1="146" x2="46" y2="258" stroke="#334155" strokeWidth="2.5" />
          <rect x="38" y="142" width="16" height="5" rx="2" fill="#e2e8f0" />
          {/* Torre derecha */}
          <line x1="354" y1="146" x2="354" y2="258" stroke="#334155" strokeWidth="2.5" />
          <rect x="346" y="142" width="16" height="5" rx="2" fill="#e2e8f0" />

          {floodlightsOn && (
            <>
              <polygon points="46,147 6,272 142,272" fill={`url(#beam-${uid})`} />
              <polygon points="354,147 258,272 394,272" fill={`url(#beam-${uid})`} />
              <circle cx="46" cy="145" r="4" fill="#ffffff" opacity="0.95" />
              <circle cx="354" cy="145" r="4" fill="#ffffff" opacity="0.95" />
            </>
          )}
        </g>

        {/* 8. Pista vista lateral (suelo + líneas) */}
        <polygon points="0,256 400,256 400,320 0,320" fill={`url(#pitch-${uid})`} />
        <line x1="0" y1="256" x2="400" y2="256" stroke={courtLine} strokeWidth="1.5" />
        <line x1="200" y1="256" x2="200" y2="320" stroke={courtLine} strokeWidth="1.2" />
        <ellipse
          cx="200"
          cy="288"
          rx="38"
          ry="12"
          fill="none"
          stroke={courtLine}
          strokeWidth="1.2"
        />

        {/* 9. Equipamiento lateral según deporte: Porterías de Fútbol Sala vs Canastas de Basket */}
        {isBasket ? (
          <g>
            {/* Canasta izquierda */}
            <line x1="34" y1="200" x2="34" y2="274" stroke="#94a3b8" strokeWidth="3" />
            <line x1="34" y1="206" x2="50" y2="206" stroke="#94a3b8" strokeWidth="2.2" />
            <rect x="48" y="192" width="4" height="24" rx="1" fill="#f8fafc" />
            <line x1="52" y1="210" x2="64" y2="210" stroke="#f97316" strokeWidth="2.4" />
            <path d="M53 211 L56 222 L61 222 L63 211" fill="none" stroke="#e2e8f0" strokeWidth="1" opacity="0.8" />

            {/* Canasta derecha */}
            <line x1="366" y1="200" x2="366" y2="274" stroke="#94a3b8" strokeWidth="3" />
            <line x1="366" y1="206" x2="350" y2="206" stroke="#94a3b8" strokeWidth="2.2" />
            <rect x="348" y="192" width="4" height="24" rx="1" fill="#f8fafc" />
            <line x1="348" y1="210" x2="336" y2="210" stroke="#f97316" strokeWidth="2.4" />
            <path d="M347 211 L344 222 L339 222 L337 211" fill="none" stroke="#e2e8f0" strokeWidth="1" opacity="0.8" />
          </g>
        ) : (
          <g>
            {/* Portería izquierda */}
            <path d="M22 272 L22 238 L38 238 L44 272" fill="rgba(255,255,255,0.06)" stroke="#f8fafc" strokeWidth="2" />
            <path d="M26 238 L30 272 M32 238 L37 272 M22 248 L40 248 M22 258 L42 258" stroke="rgba(255,255,255,0.28)" strokeWidth="0.8" />

            {/* Portería derecha */}
            <path d="M378 272 L378 238 L362 238 L356 272" fill="rgba(255,255,255,0.06)" stroke="#f8fafc" strokeWidth="2" />
            <path d="M374 238 L370 272 M368 238 L363 272 M378 248 L360 248 M378 258 L358 258" stroke="rgba(255,255,255,0.28)" strokeWidth="0.8" />
          </g>
        )}

        {/* 10. Gotas de lluvia sutiles si llueve en Pamplona */}
        {isRainy && (
          <g stroke="#bae6fd" strokeWidth="1" opacity="0.38">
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

      {/* Velo translúcido para mantener 100% la legibilidad de las burbujas del chat */}
      <div className="chat-backdrop-veil absolute inset-0 bg-gradient-to-b from-[#090b0e]/68 via-[#090b0e]/56 to-[#090b0e]/74" />
    </div>
  );
};
