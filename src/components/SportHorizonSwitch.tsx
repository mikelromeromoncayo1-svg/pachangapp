import React, { useEffect, useRef } from 'react';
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
 * - Ambas texturas están montadas y precargadas en GPU (sin re-render ni filter:blur por frame)
 *   para mantener 60fps constantes incluso en móviles modestos.
 */
export const SportHorizonSwitch: React.FC<SportHorizonSwitchProps> = ({
  sportMode,
  onSelectSport,
}) => {
  const { t } = useI18n();
  const prevSportRef = useRef<SportType>(sportMode);
  const ballWrapRef = useRef<HTMLDivElement>(null);
  const futbolImgRef = useRef<HTMLImageElement>(null);
  const basketImgRef = useRef<HTMLImageElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const angleRef = useRef<number>(0);

  const base = import.meta.env.BASE_URL || './';
  const footballSrc = `${base}balls/football.png`;
  const basketballSrc = `${base}balls/basketball.png`;

  // Sincronizar opacidad inicial sin animación
  useEffect(() => {
    if (futbolImgRef.current) {
      futbolImgRef.current.style.opacity = sportMode === 'futbol' ? '1' : '0';
    }
    if (basketImgRef.current) {
      basketImgRef.current.style.opacity = sportMode === 'basket' ? '1' : '0';
    }
  }, []);

  useEffect(() => {
    if (prevSportRef.current === sportMode) return;
    prevSportRef.current = sportMode;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    const toBasket = sportMode === 'basket';

    if (loadPreferences().reducedMotion) {
      if (futbolImgRef.current) futbolImgRef.current.style.opacity = toBasket ? '0' : '1';
      if (basketImgRef.current) basketImgRef.current.style.opacity = toBasket ? '1' : '0';
      return;
    }

    const dir = toBasket ? 1 : -1;
    const startAngle = angleRef.current;
    const totalSpin = dir * 1080; // 3 vueltas completas con aceleración y frenada física
    const duration = 760; // ms
    const startTime = performance.now();
    let hapticFired = false;

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const u = Math.min(1, elapsed / duration);

      // Curva física: aceleración rápida + frenada progresiva con inercia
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
      const stretch = 1 + speed * 0.032;

      // Crossfade puro en GPU entre ambos balones en el pico de velocidad (sin re-render)
      const blend = u < 0.36 ? 0 : u > 0.52 ? 1 : (u - 0.36) / 0.16;
      const basketOpacity = toBasket ? blend : 1 - blend;
      const futbolOpacity = 1 - basketOpacity;

      if (!hapticFired && u >= 0.44) {
        hapticFired = true;
        triggerHaptic('tick');
      }

      if (ballWrapRef.current) {
        ballWrapRef.current.style.transform = `translate3d(0, 0, 0) rotate(${currentAngle.toFixed(1)}deg) scale(${stretch.toFixed(3)})`;
      }
      if (futbolImgRef.current) {
        futbolImgRef.current.style.opacity = futbolOpacity.toFixed(3);
      }
      if (basketImgRef.current) {
        basketImgRef.current.style.opacity = basketOpacity.toFixed(3);
      }
      if (flashRef.current) {
        const flashOpacity = Math.max(0, (speed - 0.42) * 1.05);
        flashRef.current.style.opacity = flashOpacity.toFixed(3);
      }

      if (u < 1) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        angleRef.current = currentAngle % 360;
        if (ballWrapRef.current) {
          ballWrapRef.current.style.transform = `translate3d(0, 0, 0) rotate(${angleRef.current.toFixed(1)}deg) scale(1)`;
        }
        if (futbolImgRef.current) {
          futbolImgRef.current.style.opacity = toBasket ? '0' : '1';
        }
        if (basketImgRef.current) {
          basketImgRef.current.style.opacity = toBasket ? '1' : '0';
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
      {/* Resplandor neón SIN overflow-hidden arriba para que se difumine suave sin corte brusco */}
      <div
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-2 w-44 h-16 rounded-full blur-2xl transition-colors duration-500 z-0"
        style={{
          background: isBasket
            ? 'radial-gradient(ellipse at 50% 65%, rgba(249,115,22,0.42) 0%, rgba(249,115,22,0.12) 48%, transparent 75%)'
            : 'radial-gradient(ellipse at 50% 65%, rgba(16,185,129,0.42) 0%, rgba(16,185,129,0.12) 48%, transparent 75%)',
        }}
      />

      {/* Cúpula superior con la curvatura del balón asomando justo encima de los botones */}
      <div className="pointer-events-none absolute inset-x-0 -top-2 h-[52px] flex justify-center overflow-hidden z-10">
        <button
          type="button"
          onClick={() => onSelectSport(isBasket ? 'futbol' : 'basket')}
          aria-label={isBasket ? t('explore_sport_futbol') : t('explore_sport_basket')}
          className="pointer-events-auto relative top-2.5 w-[112px] h-[112px] rounded-full cursor-pointer focus:outline-none group"
        >
          {/* Contenedor giratorio acelerado por GPU (ambos balones ya decodificados) */}
          <div
            ref={ballWrapRef}
            className="relative w-full h-full rounded-full will-change-transform"
            style={{ transform: 'translate3d(0, 0, 0)' }}
          >
            <img
              ref={futbolImgRef}
              src={footballSrc}
              alt="Fútbol"
              decoding="async"
              className="absolute inset-0 w-full h-full rounded-full object-cover select-none"
            />
            <img
              ref={basketImgRef}
              src={basketballSrc}
              alt="Basket"
              decoding="async"
              className="absolute inset-0 w-full h-full rounded-full object-cover select-none"
            />
          </div>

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
