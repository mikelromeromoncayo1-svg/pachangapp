import React, { useId } from 'react';

interface PachangLogoProps {
  className?: string;
}

// Monograma P estilo "THE SPORT": inclinación racing agresiva, muesca atlética y remate en filo diagonal
const P_OUTER =
  'M 24.6 10.5 H 48.2 C 53.5 10.5 55.8 13.4 54.2 18.8 L 51.2 28.8 C 49.7 33.8 46.2 36.4 40.4 36.4 H 29.6 L 28.4 38.0 L 30.0 38.4 L 24.2 51.4 L 11.4 55.2 L 16.8 39.0 L 18.3 38.4 L 17.5 37.0 L 24.6 10.5 Z';
const P_HOLE =
  'M 32.8 17.6 L 34.1 18.9 L 30.7 29.2 H 38.4 C 40.4 29.2 41.6 28.2 42.2 26.2 L 43.9 20.5 C 44.4 18.6 43.6 17.6 41.6 17.6 Z';
const P_FULL = `${P_OUTER} ${P_HOLE}`;

export const PachangLogo: React.FC<PachangLogoProps> = ({ className = 'w-10 h-10' }) => {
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
        {/* Fondo oscuro nocturno de baja luz */}
        <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0d1117" />
          <stop offset="100%" stopColor="#05070a" />
        </linearGradient>

        {/* Degradado principal vibrante Verde Fútbol -> Naranja Basket */}
        <linearGradient id={`p-grad-${uid}`} x1="12" y1="54" x2="54" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="30%" stopColor="#10b981" />
          <stop offset="62%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#f97316" />
        </linearGradient>

        {/* Extrusión 3D (bisel profundo detrás de la cara frontal) */}
        <linearGradient id={`p-depth-${uid}`} x1="12" y1="54" x2="54" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#022c22" />
          <stop offset="35%" stopColor="#065f46" />
          <stop offset="70%" stopColor="#9a3412" />
          <stop offset="100%" stopColor="#7c2d12" />
        </linearGradient>

        {/* Brillo especular 3D en la arista superior */}
        <linearGradient id={`p-sheen-${uid}`} x1="18" y1="10" x2="46" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.46" />
          <stop offset="38%" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>

        {/* Halo ambiental sutil */}
        <radialGradient id={`glow-g-${uid}`} cx="28%" cy="72%" r="46%">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`glow-o-${uid}`} cx="74%" cy="28%" r="46%">
          <stop offset="0%" stopColor="#f97316" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
        </radialGradient>

        {/* Sombra profunda para elevar la P en 3D sobre la cancha */}
        <filter id={`drop-3d-${uid}`} x="-25%" y="-25%" width="155%" height="155%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>

        {/* Estela difuminada de velocidad */}
        <filter id={`speed-blur-${uid}`} x="-30%" y="-20%" width="160%" height="140%">
          <feGaussianBlur stdDeviation="1.4 0.3" />
        </filter>
      </defs>

      {/* 1. Fondo negro/grafito con baja luz */}
      <rect width="64" height="64" fill={`url(#bg-${uid})`} />
      <rect width="64" height="64" fill={`url(#glow-g-${uid})`} />
      <rect width="64" height="64" fill={`url(#glow-o-${uid})`} />

      {/* 2. Suelo 2D de fondo: mitad cancha fútbol sala (izq) + mitad basket (der) en líneas grises muy leves */}
      <g stroke="#cbd5e1" strokeOpacity="0.14" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="6" width="56" height="52" rx="2.5" />
        <line x1="32" y1="6" x2="32" y2="58" />
        <circle cx="32" cy="32" r="7.5" />
        <circle cx="32" cy="32" r="0.9" fill="#cbd5e1" fillOpacity="0.18" stroke="none" />
        {/* Mitad izquierda: Fútbol Sala */}
        <path d="M 4 19 A 13 13 0 0 1 4 45" />
        <rect x="4" y="26" width="4.2" height="12" />
        <circle cx="12.5" cy="32" r="0.85" fill="#cbd5e1" fillOpacity="0.16" stroke="none" />
        {/* Mitad derecha: Basket */}
        <path d="M 60 12.5 H 55 A 19.5 19.5 0 0 0 55 51.5 H 60" />
        <rect x="46.5" y="24" width="13.5" height="16" />
        <path d="M 46.5 26 A 6 6 0 0 0 46.5 38" />
        <line x1="57.2" y1="29" x2="57.2" y2="35" />
        <circle cx="55.4" cy="32" r="1.4" />
      </g>

      {/* 3. Estela cinética difuminada hacia atrás */}
      <g transform="translate(-8.6, 1.4)" opacity="0.16" filter={`url(#speed-blur-${uid})`}>
        <path d={P_FULL} fillRule="evenodd" fill={`url(#p-grad-${uid})`} />
      </g>
      <g transform="translate(-4.4, 0.7)" opacity="0.34" filter={`url(#speed-blur-${uid})`}>
        <path d={P_FULL} fillRule="evenodd" fill={`url(#p-grad-${uid})`} />
      </g>

      {/* 4. Sombra proyectada 3D sobre el fondo */}
      <g transform="translate(2.6, 3.8)" opacity="0.78" filter={`url(#drop-3d-${uid})`}>
        <path d={P_FULL} fillRule="evenodd" fill="#000000" />
      </g>

      {/* 5. Extrusión 3D (grosor sólido detrás de la P) */}
      <g transform="translate(2.0, 2.2)">
        <path d={P_FULL} fillRule="evenodd" fill={`url(#p-depth-${uid})`} />
      </g>
      <g transform="translate(1.0, 1.1)">
        <path d={P_FULL} fillRule="evenodd" fill={`url(#p-depth-${uid})`} />
      </g>

      {/* 6. Cara frontal de la P 100% nítida + brillo especular 3D */}
      <path d={P_FULL} fillRule="evenodd" fill={`url(#p-grad-${uid})`} />
      <path d={P_FULL} fillRule="evenodd" fill={`url(#p-sheen-${uid})`} />
      <path
        d={P_FULL}
        fillRule="evenodd"
        stroke="#ffffff"
        strokeOpacity="0.3"
        strokeWidth="0.7"
      />
    </svg>
  );
};
