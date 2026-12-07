import React, { useId } from 'react';

interface PachangLogoProps {
  className?: string;
}

// Letra P deportiva con inclinación cinética (~10°) y proporciones anchas para máxima legibilidad en móvil
const P_OUTER =
  'M 11.5 56 L 18.8 8 H 39.5 C 50.5 8 56 13.6 54.3 23.2 C 52.6 32.8 45.2 38.2 34.2 38.2 H 26.2 L 23.4 56 Z';
const P_HOLE =
  'M 28.4 17.2 L 26.8 29.2 H 33.8 C 39.0 29.2 42.4 26.9 43.1 23.1 C 43.7 19.3 41.2 17.2 36.2 17.2 Z';
const P_FULL = `${P_OUTER} ${P_HOLE}`;

// Corte central con un solo zigzag limpio tipo rayo
const ZIGZAG = 'M 39.5 5 L 22.5 32.5 L 35.5 32.5 L 18.5 59';

export const PachangLogo: React.FC<PachangLogoProps> = ({ className = 'w-8 h-8' }) => {
  const uid = useId().replace(/:/g, '');

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Logo PachangAPP"
    >
      <defs>
        {/* Recorte mitad izquierda (Verde) */}
        <clipPath id={`left-half-${uid}`}>
          <polygon points="0,0 39.5,5 22.5,32.5 35.5,32.5 18.5,59 0,64" />
        </clipPath>

        {/* Recorte mitad derecha (Naranja) */}
        <clipPath id={`right-half-${uid}`}>
          <polygon points="64,0 39.5,5 22.5,32.5 35.5,32.5 18.5,59 64,64" />
        </clipPath>

        {/* Recorte exacto de la P para la grieta luminosa */}
        <clipPath id={`p-shape-${uid}`}>
          <path d={P_FULL} clipRule="evenodd" />
        </clipPath>

        {/* Gradiente verde deportivo con volumen */}
        <linearGradient id={`green-${uid}`} x1="10" y1="8" x2="34" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6ee7b7" />
          <stop offset="42%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>

        {/* Gradiente naranja deportivo con volumen */}
        <linearGradient id={`orange-${uid}`} x1="28" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fdba74" />
          <stop offset="42%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#c2410c" />
        </linearGradient>

        {/* Resplandor ambiental dual detrás de la P */}
        <radialGradient id={`glow-g-${uid}`} cx="32%" cy="62%" r="42%">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`glow-o-${uid}`} cx="68%" cy="36%" r="42%">
          <stop offset="0%" stopColor="#f97316" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
        </radialGradient>

        {/* Brillo neón blanco tipo faro */}
        <filter id={`neon-${uid}`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="1.9" result="b1" />
          <feGaussianBlur stdDeviation="4" result="b2" />
          <feMerge>
            <feMergeNode in="b2" />
            <feMergeNode in="b1" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Halo ambiental dual sutil (verde izquierda / naranja derecha) */}
      <rect width="64" height="64" fill={`url(#glow-g-${uid})`} />
      <rect width="64" height="64" fill={`url(#glow-o-${uid})`} />

      {/* MITAD IZQUIERDA (VERDE) con desplazamiento cinético abajo-izquierda */}
      <g transform="translate(-0.85, 0.75)" clipPath={`url(#left-half-${uid})`}>
        <path d={P_FULL} fillRule="evenodd" fill={`url(#green-${uid})`} />
        {/* Contorno neón blanco */}
        <path
          d={P_FULL}
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinejoin="round"
          opacity="0.85"
          filter={`url(#neon-${uid})`}
        />
        <path
          d={P_FULL}
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
      </g>

      {/* MITAD DERECHA (NARANJA) con desplazamiento cinético arriba-derecha */}
      <g transform="translate(0.85, -0.75)" clipPath={`url(#right-half-${uid})`}>
        <path d={P_FULL} fillRule="evenodd" fill={`url(#orange-${uid})`} />
        {/* Contorno neón blanco */}
        <path
          d={P_FULL}
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinejoin="round"
          opacity="0.85"
          filter={`url(#neon-${uid})`}
        />
        <path
          d={P_FULL}
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
      </g>

      {/* Corte central en UN SOLO ZIGZAG tipo rayo en neón blanco brillante */}
      <g clipPath={`url(#p-shape-${uid})`}>
        <path
          d={ZIGZAG}
          stroke="#ffffff"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.8"
          filter={`url(#neon-${uid})`}
        />
        <path
          d={ZIGZAG}
          stroke="#ffffff"
          strokeWidth="2.15"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
};
