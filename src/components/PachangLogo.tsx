import React, { useId } from 'react';

interface PachangLogoProps {
  className?: string;
}

// Monograma P atlético en 3D con ojo generoso para el núcleo/balón luminoso
const P_OUTER =
  'M 20.6 9.5 H 41.2 C 52.6 9.5 58.0 15.8 55.8 25.4 C 53.6 35.0 45.8 40.4 34.8 40.4 H 26.8 L 24.4 54.5 H 14.2 L 20.6 9.5 Z';
const P_HOLE =
  'M 30.2 16.4 L 28.4 33.4 H 36.2 C 42.6 33.4 46.8 30.2 47.7 24.9 C 48.6 19.6 45.2 16.4 39.0 16.4 Z';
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
        <linearGradient id={`p-grad-${uid}`} x1="14" y1="54" x2="55" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="30%" stopColor="#10b981" />
          <stop offset="62%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#f97316" />
        </linearGradient>

        {/* Extrusión 3D (grosor profundo detrás de la cara frontal) */}
        <linearGradient id={`p-depth-${uid}`} x1="14" y1="54" x2="55" y2="10" gradientUnits="userSpaceOnUse">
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

        {/* Halo y esfera 3D del balón luminoso en el ojo de la P */}
        <radialGradient id={`ball-halo-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
          <stop offset="45%" stopColor="#34d399" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`ball-core-${uid}`} cx="36%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="48%" stopColor="#e2f8f0" />
          <stop offset="82%" stopColor="#fcd34d" />
          <stop offset="100%" stopColor="#f97316" />
        </radialGradient>

        <clipPath id={`ball-clip-${uid}`}>
          <circle cx="38.5" cy="24.9" r="5.5" />
        </clipPath>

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
      <g transform="translate(-8.8, 1.4)" opacity="0.15" filter={`url(#speed-blur-${uid})`}>
        <path d={P_FULL} fillRule="evenodd" fill={`url(#p-grad-${uid})`} />
      </g>
      <g transform="translate(-4.6, 0.7)" opacity="0.32" filter={`url(#speed-blur-${uid})`}>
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

      {/* 7. Núcleo / Balón luminoso minimalista en el hueco interior de la P */}
      <circle cx="38.5" cy="24.9" r="9.6" fill={`url(#ball-halo-${uid})`} />
      {/* Mini estela de velocidad del núcleo */}
      <g stroke="#ffffff" strokeLinecap="round" opacity="0.55">
        <line x1="30.0" y1="22.8" x2="32.6" y2="22.8" strokeWidth="0.8" />
        <line x1="29.4" y1="25.1" x2="32.2" y2="25.1" strokeWidth="1.0" />
        <line x1="30.4" y1="27.4" x2="32.7" y2="27.4" strokeWidth="0.7" />
      </g>
      {/* Esfera 3D luminosa */}
      <circle cx="38.5" cy="24.9" r="5.5" fill={`url(#ball-core-${uid})`} />
      {/* Costuras minimalistas híbridas fútbol/basket */}
      <g
        clipPath={`url(#ball-clip-${uid})`}
        stroke="#090d14"
        strokeOpacity="0.56"
        strokeWidth="0.95"
        strokeLinecap="round"
        fill="none"
      >
        <path d="M 33.2 22.3 Q 38.5 25.0 43.8 27.6" />
        <path d="M 40.2 19.0 Q 37.5 24.9 36.8 30.8" />
        <path d="M 34.4 28.4 Q 38.0 24.5 42.9 21.0" />
      </g>
      {/* Reflejo especular sobre el balón */}
      <circle cx="36.6" cy="22.8" r="1.35" fill="#ffffff" opacity="0.85" />
    </svg>
  );
};
