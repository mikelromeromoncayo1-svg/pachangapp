import React, { useId } from 'react';

interface PachangLogoProps {
  className?: string;
}

// Monograma P atlético en 3D con ojo diseñado para alojar el balón híbrido fútbol/basket
const P_OUTER =
  'M 20.4 9.2 H 41.2 C 52.8 9.2 58.2 15.6 56.0 25.2 C 53.8 34.8 46.0 40.4 34.8 40.4 H 26.8 L 24.4 54.8 H 14.0 L 20.4 9.2 Z';
const P_HOLE =
  'M 29.8 16.0 L 28.0 33.8 H 37.0 C 43.2 33.8 47.4 30.3 48.2 24.9 C 49.0 19.5 45.4 16.0 39.2 16.0 Z';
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

        {/* Gradientes 3D del balón híbrido (Fútbol abajo-izq / Basket arriba-der) */}
        <radialGradient id={`ball-fut-${uid}`} cx="34%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="52%" stopColor="#e2e8f0" />
          <stop offset="85%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#475569" />
        </radialGradient>
        <radialGradient id={`ball-bask-${uid}`} cx="38%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#fed7aa" />
          <stop offset="42%" stopColor="#f97316" />
          <stop offset="82%" stopColor="#c2410c" />
          <stop offset="100%" stopColor="#7c2d12" />
        </radialGradient>
        <radialGradient id={`ball-shade-${uid}`} cx="32%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.42" />
        </radialGradient>

        <clipPath id={`ball-clip-${uid}`}>
          <circle cx="38.5" cy="24.9" r="8.2" />
        </clipPath>
        <clipPath id={`ball-bask-clip-${uid}`}>
          <polygon points="31.5,17.9 48.0,15.5 48.0,34.0 45.5,31.9" />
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

      {/* 4. Balón deportivo híbrido 3D ocupando el hueco interior de la P */}
      <g clipPath={`url(#ball-clip-${uid})`}>
        {/* Mitad Fútbol (base blanca perlada + pentágonos y costuras clásicas) */}
        <circle cx="38.5" cy="24.9" r="8.2" fill={`url(#ball-fut-${uid})`} />
        <g fill="#0f172a">
          {/* Pentágono principal inferior-izquierdo */}
          <polygon points="34.9,24.4 37.3,23.2 38.6,25.5 36.9,27.8 34.4,26.9" />
          {/* Pentágono parcial borde izquierdo */}
          <polygon points="29.8,22.0 31.8,21.5 32.3,23.8 30.6,25.4 29.4,24.2" />
          {/* Pentágono parcial inferior */}
          <polygon points="34.2,31.2 36.7,30.4 38.5,32.2 36.8,33.8 33.8,33.2" />
          {/* Pentágono parcial superior-izquierdo */}
          <polygon points="31.5,17.2 34.1,16.8 34.8,19.0 32.5,20.1 30.8,18.9" />
        </g>
        <g stroke="#1e293b" strokeWidth="0.72" strokeLinecap="round" opacity="0.75">
          <line x1="34.9" y1="24.4" x2="32.3" y2="23.8" />
          <line x1="37.3" y1="23.2" x2="34.8" y2="19.0" />
          <line x1="36.9" y1="27.8" x2="36.7" y2="30.4" />
          <line x1="34.4" y1="26.9" x2="32.1" y2="29.6" />
          <line x1="38.6" y1="25.5" x2="41.4" y2="27.8" />
        </g>

        {/* Mitad Basket (arriba-derecha naranja 3D + canales curvos clásicos) */}
        <g clipPath={`url(#ball-bask-clip-${uid})`}>
          <circle cx="38.5" cy="24.9" r="8.2" fill={`url(#ball-bask-${uid})`} />
          <g stroke="#291004" strokeWidth="1.05" strokeLinecap="round" fill="none" opacity="0.82">
            <path d="M 35.2 16.5 Q 40.8 21.6 46.8 25.0" />
            <path d="M 44.5 17.5 Q 40.8 22.8 40.2 29.2" />
            <path d="M 46.6 19.6 Q 43.2 23.0 46.0 28.4" />
          </g>
        </g>

        {/* Línea divisoria diagonal energética entre Fútbol y Basket */}
        <line x1="31.8" y1="18.2" x2="45.2" y2="31.6" stroke="#090d14" strokeWidth="1.15" opacity="0.75" />
        <line x1="32.1" y1="17.9" x2="45.5" y2="31.3" stroke="#ffffff" strokeWidth="0.65" opacity="0.65" />

        {/* Volumen esférico 3D + reflejo especular */}
        <circle cx="38.5" cy="24.9" r="8.2" fill={`url(#ball-shade-${uid})`} />
        <ellipse
          cx="35.6"
          cy="21.2"
          rx="2.3"
          ry="1.3"
          transform="rotate(-28 35.6 21.2)"
          fill="#ffffff"
          opacity="0.72"
        />
      </g>
      {/* Aro oscuro sutil alrededor del balón para profundidad dentro del hueco */}
      <circle cx="38.5" cy="24.9" r="8.2" stroke="#05070a" strokeWidth="0.9" opacity="0.7" />

      {/* 5. Sombra proyectada 3D de la P sobre el fondo */}
      <g transform="translate(2.6, 3.8)" opacity="0.78" filter={`url(#drop-3d-${uid})`}>
        <path d={P_FULL} fillRule="evenodd" fill="#000000" />
      </g>

      {/* 6. Extrusión 3D (grosor sólido detrás de la P) */}
      <g transform="translate(2.0, 2.2)">
        <path d={P_FULL} fillRule="evenodd" fill={`url(#p-depth-${uid})`} />
      </g>
      <g transform="translate(1.0, 1.1)">
        <path d={P_FULL} fillRule="evenodd" fill={`url(#p-depth-${uid})`} />
      </g>

      {/* 7. Cara frontal de la P 100% nítida + brillo especular 3D */}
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
