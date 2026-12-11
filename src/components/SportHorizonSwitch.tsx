import React, { useEffect, useRef, useState } from 'react';
import type { SportType } from '../types';
import { useI18n } from '../contexts/I18nContext';
import { loadPreferences } from '../utils/preferences';
import { triggerHaptic } from '../utils/haptics';

interface SportHorizonSwitchProps {
  sportMode: SportType;
  onSelectSport: (mode: SportType) => void;
}

/**
 * Switcher Fútbol ↔ Basket con cúpula superior de balón 3D real:
 * - Muestra la curvatura superior del balón activo encima de los botones.
 * - Al cambiar de deporte, el balón acelera girando a toda velocidad con motion-blur,
 *   se transforma en el otro balón en el pico de velocidad y desacelera con inercia
 *   hasta quedar asentado en el nuevo deporte.
 */
export const SportHorizonSwitch: React.FC<SportHorizonSwitchProps> = ({
  sportMode,
  onSelectSport,
}) => {
  const { t } = useI18n();
  const [displayedSport, setDisplayedSport] = useState<SportType>(sportMode);
  const prevSportRef = useRef<SportType>(sportMode);
  const ballImgRef = useRef<HTMLImageElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const angleRef = useRef<number>(0);

  const base = import.meta.env.BASE_URL || './';
  const footballSrc = `${base}balls/football.png`;
  const basketballSrc = `${base}balls/basketball.png`;

  // Precargar ambos balones para que el morph a máxima velocidad sea instantáneo (0 parpadeo)
  useEffect(() => {
    const img1 = new Image();
    img1.src = footballSrc;
    const img2 = new Image();
    img2.src = basketballSrc;
  }, [footballSrc, basketballSrc]);

  useEffect(() => {
    if (prevSportRef.current === sportMode) return;
    const fromSport = prevSportRef.current;
    prevSportRef.current = sportMode;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    if (loadPreferences().reducedMotion) {
      setDisplayedSport(sportMode);
      return;
    }

    // Dirección natural: hacia derecha (+1) al ir a Basket, hacia izquierda (-1) al ir a Fútbol
    const dir = sportMode === 'basket' ? 1 : -1;
    const startAngle = angleRef.current;
    const totalSpin = dir * 1080; // 3 vueltas completas con aceleración y frenada física
    const duration = 820; // ms
    const startTime = performance.now();
    let swapped = false;

    setDisplayedSport(fromSport);

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const u = Math.min(1, elapsed / duration);

      // Curva física: aceleración rápida + frenada progresiva con inercia
      // Derivada (velocidad angular) alcanza su pico máximo justo alrededor de u = 0.44
      const eased =
        u < 0.44
          ? 0.5 * Math.pow(u / 0.44, 2.35)
          : 1 - 0.5 * Math.pow((1 - u) / 0.56, 2.6);

      // Micro-asentamiento elástico muy sutil al frenar
      const settle = u > 0.82 ? Math.sin(((u - 0.82) / 0.18) * Math.PI) * dir * 3.5 : 0;
      const currentAngle = startAngle + totalSpin * eased + settle;
      angleRef.current = currentAngle;

      // Velocidad normalizada (0 en reposo, 1 en el pico máximo de giro)
      const speed = Math.sin(Math.pow(u, 0.85) * Math.PI);
      const blurPx = Math.max(0, (speed - 0.25) * 4.4);
      const stretch = 1 + speed * 0.035;

      // En el pico de máxima velocidad hacemos el morph al nuevo balón
      if (!swapped && u >= 0.44) {
        swapped = true;
        setDisplayedSport(sportMode);
        triggerHaptic('tick');
      }

      if (ballImgRef.current) {
        ballImgRef.current.style.transform = `rotate(${currentAngle.toFixed(1)}deg) scale(${stretch.toFixed(3)})`;
        ballImgRef.current.style.filter = blurPx > 0.15 ? `blur(${blurPx.toFixed(2)}px) brightness(${(1 + speed * 0.18).toFixed(2)})` : 'none';
      }

      if (flashRef.current) {
        const flashOpacity = Math.max(0, (speed - 0.45) * 1.15);
        flashRef.current.style.opacity = flashOpacity.toFixed(3);
      }

      if (u < 1) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        // Normalizar ángulo limpio para evitar números gigantes
        angleRef.current = currentAngle % 360;
        if (ballImgRef.current) {
          ballImgRef.current.style.transform = `rotate(${angleRef.current.toFixed(1)}deg) scale(1)`;
          ballImgRef.current.style.filter = 'none';
        }
        if (flashRef.current) {
          flashRef.current.style.opacity = '0';
        }
      }
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [sportMode]);

  const isBasket = sportMode === 'basket';

  return (
    <div className="relative pt-8">
      {/* Cúpula superior con la curvatura del balón asomando justo encima de los botones */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-11 flex justify-center overflow-hidden z-10">
        {/* Resplandor neón detrás del horizonte del balón */}
        <div
          className="absolute top-1.5 w-36 h-12 rounded-full blur-xl transition-colors duration-500"
          style={{
            background: isBasket
              ? 'radial-gradient(circle, rgba(249,115,22,0.52) 0%, transparent 72%)'
              : 'radial-gradient(circle, rgba(16,185,129,0.52) 0%, transparent 72%)',
          }}
        />

        {/* Botón interactivo del balón (también permite tocar el balón para cambiar de deporte) */}
        <button
          type="button"
          onClick={() => onSelectSport(isBasket ? 'futbol' : 'basket')}
          aria-label={isBasket ? t('explore_sport_futbol') : t('explore_sport_basket')}
          className="pointer-events-auto relative top-1 w-[112px] h-[112px] rounded-full cursor-pointer focus:outline-none group"
        >
          {/* Esfera giratoria real */}
          <img
            ref={ballImgRef}
            src={displayedSport === 'basket' ? basketballSrc : footballSrc}
            alt={displayedSport === 'basket' ? 'Basket' : 'Fútbol'}
            className="w-full h-full rounded-full object-cover select-none will-change-transform"
            style={{
              boxShadow: isBasket
                ? '0 0 18px rgba(249,115,22,0.45)'
                : '0 0 18px rgba(16,185,129,0.45)',
            }}
          />

          {/* Iluminación 3D fija de estadio (NO gira con el balón, da volumen esférico real) */}
          <div
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              background:
                'radial-gradient(circle at 50% 14%, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.04) 36%, rgba(0,0,0,0.42) 78%)',
              boxShadow: 'inset 0 1.5px 2px rgba(255,255,255,0.45)',
            }}
          />

          {/* Destello cinético en el pico de máxima velocidad */}
          <div
            ref={flashRef}
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              opacity: 0,
              background:
                'radial-gradient(circle at 50% 25%, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0.12) 55%, transparent 75%)',
              mixBlendMode: 'screen',
            }}
          />
        </button>
      </div>

      {/* Barra de botones Fútbol / Basket debajo de la curvatura del balón */}
      <div className="relative z-20 grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#0c0f14] border border-zinc-800 shadow-lg">
        <button
          type="button"
          onClick={() => onSelectSport('futbol')}
          className={`py-2 px-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            !isBasket
              ? 'bg-gradient-to-r from-[#10b981] to-emerald-600 text-black shadow-lg shadow-[#10b981]/25'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <span className="text-sm">⚽</span>
          <span>{t('explore_sport_futbol')}</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectSport('basket')}
          className={`py-2 px-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            isBasket
              ? 'bg-gradient-to-r from-[#f97316] to-orange-600 text-black shadow-lg shadow-[#f97316]/25'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <span className="text-sm">🏀</span>
          <span>{t('explore_sport_basket')}</span>
        </button>
      </div>
    </div>
  );
};
