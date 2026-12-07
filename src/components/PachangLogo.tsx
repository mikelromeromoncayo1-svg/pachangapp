import React, { useId } from 'react';

interface PachangLogoProps {
  className?: string;
}

const P_OUTER_PATH =
  'M 14 54 L 20 10 H 38 C 48 10 53 15 51.5 23.5 C 50 32 43.5 37 33.5 37 H 26.5 L 24 54 Z';
const P_INNER_HOLE =
  'M 28.8 18.2 L 27.4 28.8 H 33.5 C 38.2 28.8 41.2 26.7 41.8 23.4 C 42.3 20.1 40.1 18.2 35.5 18.2 Z';
const P_FULL_PATH = `${P_OUTER_PATH} ${P_INNER_HOLE}`;

// Línea divisoria con un solo zigzag tipo rayo atravesando el relleno de la P
const ZIGZAG_LINE = 'M 38 6 L 22 32.5 L 34 32.5 L 19 58';

export const PachangLogo: React.FC<PachangLogoProps> = ({ className = 'w-7 h-7' }) => {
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
        {/* Recorte exacto con la forma de la P */}
        <clipPath id={`p-clip-${uid}`}>
          <path d={P_FULL_PATH} clipRule="evenodd" />
        </clipPath>

        {/* Gradiente verde (Fútbol) */}
        <linearGradient id={`green-${uid}`} x1="12" y1="10" x2="32" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="50%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>

        {/* Gradiente naranja (Basket) */}
        <linearGradient id={`orange-${uid}`} x1="28" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fb923c" />
          <stop offset="50%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>

        {/* Brillo neón blanco tipo faro */}
        <filter id={`neon-${uid}`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.2" result="blur1" />
          <feGaussianBlur stdDeviation="4.5" result="blur2" />
          <feMerge>
            <feMergeNode in="blur2" />
            <feMergeNode in="blur1" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Relleno dividido en 2 mitades (verde izquierda / naranja derecha) + línea zigzag neón blanco */}
      <g clipPath={`url(#p-clip-${uid})`}>
        {/* Mitad izquierda verde */}
        <polygon
          points="0,0 38,6 22,32.5 34,32.5 19,58 0,64"
          fill={`url(#green-${uid})`}
        />
        {/* Mitad derecha naranja */}
        <polygon
          points="64,0 38,6 22,32.5 34,32.5 19,58 64,64"
          fill={`url(#orange-${uid})`}
        />
        {/* División central en un solo zigzag de neón blanco */}
        <path
          d={ZIGZAG_LINE}
          stroke="#ffffff"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.7"
          filter={`url(#neon-${uid})`}
        />
        <path
          d={ZIGZAG_LINE}
          stroke="#ffffff"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Contorno exterior e interior de la P en neón blanco brillante */}
      <path
        d={P_FULL_PATH}
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.6"
        strokeLinejoin="round"
        opacity="0.85"
        filter={`url(#neon-${uid})`}
      />
      <path
        d={P_FULL_PATH}
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
    </svg>
  );
};
