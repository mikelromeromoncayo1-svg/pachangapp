import React, { useId } from 'react';

interface PachangLogoProps {
  className?: string;
}

// Silueta P deportiva estilizada con curvas más dinámicas (inspiración Magneto/racing)
const P_OUTER =
  'M 15.5 54.5 L 22.8 10.5 C 23.2 8.8 24.6 8 26.5 8 H 41.5 C 51.8 8 56.8 13.8 54.8 23.4 C 52.8 33.0 45.2 38.4 34.8 38.4 H 28.4 L 26.2 51.8 C 25.9 53.6 24.6 54.5 22.8 54.5 Z';
const P_HOLE =
  'M 31.6 16.8 L 29.8 29.6 H 35.6 C 40.4 29.6 43.4 27.3 44.1 23.2 C 44.8 19.2 42.3 16.8 37.6 16.8 Z';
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
        {/* Degradado principal vibrante Verde Fútbol -> Naranja Basket */}
        <linearGradient id={`p-grad-${uid}`} x1="14" y1="54" x2="54" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="32%" stopColor="#10b981" />
          <stop offset="62%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#f97316" />
        </linearGradient>

        {/* Halo neón ligero detrás (verde abajo-izq + naranja arriba-der) */}
        <radialGradient id={`glow-g-${uid}`} cx="34%" cy="66%" r="42%">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`glow-o-${uid}`} cx="68%" cy="32%" r="42%">
          <stop offset="0%" stopColor="#f97316" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
        </radialGradient>

        {/* Glow neón muy suave solo para la capa trasera */}
        <filter id={`soft-neon-${uid}`} x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="2.6" />
        </filter>
      </defs>

      {/* 1. Halo ambiental neón ligero */}
      <rect width="64" height="64" fill={`url(#glow-g-${uid})`} />
      <rect width="64" height="64" fill={`url(#glow-o-${uid})`} />

      {/* 2. Resplandor neón trasero pegado a la forma de la P */}
      <path
        d={P_FULL}
        fillRule="evenodd"
        fill={`url(#p-grad-${uid})`}
        opacity="0.42"
        filter={`url(#soft-neon-${uid})`}
      />

      {/* 3. Estela cinética: siluetas que se repiten y se diluyen hacia atrás */}
      <g transform="translate(-8.5, 2.2)" opacity="0.16">
        <path d={P_FULL} fillRule="evenodd" fill={`url(#p-grad-${uid})`} />
      </g>
      <g transform="translate(-4.4, 1.1)" opacity="0.34">
        <path d={P_FULL} fillRule="evenodd" fill={`url(#p-grad-${uid})`} />
      </g>

      {/* 4. P principal 100% nítida encima */}
      <path d={P_FULL} fillRule="evenodd" fill={`url(#p-grad-${uid})`} />
    </svg>
  );
};
