import React, { useId } from 'react';

interface PachangLogoProps {
  className?: string;
}

// Silueta P deportiva moderna, continua y limpia (sin cortes ni líneas internas)
const P_OUTER =
  'M 13.5 55 L 20.2 9 H 39.2 C 49.8 9 55.2 14.5 53.6 23.8 C 52.0 33.1 44.8 38.4 34.4 38.4 H 26.8 L 24.2 55 Z';
const P_HOLE =
  'M 29.2 17.6 L 27.6 29.6 H 34.0 C 39.0 29.6 42.1 27.4 42.8 23.6 C 43.4 19.8 41.0 17.6 36.2 17.6 Z';
const P_FULL = `${P_OUTER} ${P_HOLE}`;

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
        {/* Degradado limpio y vibrante de Verde Fútbol a Naranja Basket */}
        <linearGradient id={`p-grad-${uid}`} x1="12" y1="54" x2="52" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="30%" stopColor="#10b981" />
          <stop offset="58%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#f97316" />
        </linearGradient>

        {/* Sombra sutil limpia */}
        <filter id={`p-shadow-${uid}`} x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000000" floodOpacity="0.4" />
        </filter>
      </defs>

      <g filter={`url(#p-shadow-${uid})`}>
        <path d={P_FULL} fillRule="evenodd" fill={`url(#p-grad-${uid})`} />
      </g>
    </svg>
  );
};
