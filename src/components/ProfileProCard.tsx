import React, { useEffect, useRef, useState } from 'react';
import type { ReliabilityTierId } from '../utils/tiers';
import { loadPreferences } from '../utils/preferences';
import { triggerHaptic } from '../utils/haptics';

interface ProfileProCardProps {
  variant: 'tier' | 'matches';
  tierId?: ReliabilityTierId;
  matchesCount?: number;
  children: React.ReactNode;
}

const TIER_METALS: Record<
  ReliabilityTierId,
  { tint: string; glare: string; border: string; shadow: string; foil: string }
> = {
  spark: {
    tint: 'rgba(148, 163, 184, 0.35)',
    glare: 'rgba(226, 232, 240, 0.36)',
    border: 'rgba(148, 163, 184, 0.55)',
    shadow: 'rgba(100, 116, 139, 0.35)',
    foil: 'linear-gradient(125deg, transparent 22%, rgba(226,232,240,0.22) 48%, rgba(255,255,255,0.34) 50%, rgba(148,163,184,0.18) 54%, transparent 76%)',
  },
  ember: {
    tint: 'rgba(217, 119, 6, 0.55)',
    glare: 'rgba(253, 186, 116, 0.45)',
    border: 'rgba(245, 158, 11, 0.65)',
    shadow: 'rgba(217, 119, 6, 0.4)',
    foil: 'linear-gradient(125deg, transparent 20%, rgba(251,146,60,0.26) 46%, rgba(254,240,138,0.42) 50%, rgba(234,88,12,0.22) 55%, transparent 78%)',
  },
  fire: {
    tint: 'rgba(226, 232, 240, 0.42)',
    glare: 'rgba(255, 255, 255, 0.52)',
    border: 'rgba(226, 232, 240, 0.72)',
    shadow: 'rgba(203, 213, 225, 0.38)',
    foil: 'linear-gradient(125deg, transparent 20%, rgba(203,213,225,0.26) 45%, rgba(255,255,255,0.5) 50%, rgba(148,163,184,0.24) 56%, transparent 78%)',
  },
  purple_fire: {
    tint: 'rgba(234, 179, 8, 0.65)',
    glare: 'rgba(254, 240, 138, 0.56)',
    border: 'rgba(250, 204, 21, 0.78)',
    shadow: 'rgba(234, 179, 8, 0.48)',
    foil: 'linear-gradient(125deg, transparent 18%, rgba(250,204,21,0.3) 44%, rgba(255,255,255,0.55) 50%, rgba(245,158,11,0.28) 56%, transparent 80%)',
  },
  blue_fire: {
    tint: 'rgba(14, 165, 233, 0.62)',
    glare: 'rgba(186, 230, 253, 0.56)',
    border: 'rgba(56, 189, 248, 0.78)',
    shadow: 'rgba(14, 165, 233, 0.5)',
    foil: 'linear-gradient(125deg, transparent 18%, rgba(56,189,248,0.34) 44%, rgba(255,255,255,0.58) 50%, rgba(125,211,252,0.28) 56%, transparent 80%)',
  },
  cosmic: {
    tint: 'rgba(168, 85, 247, 0.62)',
    glare: 'rgba(232, 121, 249, 0.52)',
    border: 'rgba(192, 132, 252, 0.8)',
    shadow: 'rgba(147, 51, 234, 0.55)',
    foil: 'linear-gradient(125deg, transparent 16%, rgba(168,85,247,0.34) 42%, rgba(240,171,252,0.52) 49%, rgba(56,189,248,0.34) 55%, transparent 82%)',
  },
  lightning: {
    tint: 'rgba(34, 211, 238, 0.62)',
    glare: 'rgba(255, 255, 255, 0.65)',
    border: 'rgba(103, 232, 249, 0.88)',
    shadow: 'rgba(56, 189, 248, 0.58)',
    foil: 'linear-gradient(125deg, transparent 15%, rgba(103,232,249,0.38) 40%, rgba(255,255,255,0.68) 49%, rgba(253,224,71,0.42) 57%, transparent 84%)',
  },
};

/**
 * Tarjeta coleccionable física 3D estilo EA FC / Pokémon TCG Pocket (60fps GPU, 0 librerías):
 * - Fondo artístico real de metal forjado / fibra de carbono
 * - Inclinación 3D interactiva con física de muelle al arrastrar el dedo o ratón
 * - Reflejo especular holo-foil ligado al ángulo 3D
 * - Capa flotante en eje Z (paralaje real del escudo y puntos)
 */
export const ProfileProCard: React.FC<ProfileProCardProps> = ({
  variant,
  tierId = 'fire',
  matchesCount = 0,
  children,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const foilRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(() => loadPreferences().reducedMotion);
  const [isPressed, setIsPressed] = useState(false);

  // Estado físico mutable para 60fps sin re-renders de React
  const physRef = useRef({
    interacting: false,
    gyroActive: false,
    gyroRx: 0,
    gyroRy: 0,
    targetRx: 0,
    targetRy: 0,
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 35,
    targetGx: 50,
    targetGy: 35,
    burst: 0,
  });

  // Paleta metálica exacta para el marco/reflejo
  const metal =
    variant === 'tier'
      ? TIER_METALS[tierId] || TIER_METALS.fire
      : matchesCount >= 20
      ? TIER_METALS.purple_fire
      : matchesCount >= 6
      ? TIER_METALS.cosmic
      : {
          tint: 'rgba(14, 165, 233, 0.32)',
          glare: 'rgba(125, 211, 252, 0.45)',
          border: 'rgba(56, 189, 248, 0.62)',
          shadow: 'rgba(14, 165, 233, 0.36)',
          foil: 'linear-gradient(125deg, transparent 20%, rgba(56,189,248,0.26) 46%, rgba(255,255,255,0.48) 50%, rgba(14,165,233,0.22) 55%, transparent 78%)',
        };

  useEffect(() => {
    const onPrefs = () => setReducedMotion(loadPreferences().reducedMotion);
    window.addEventListener('pachangapp:prefs-changed', onPrefs);
    return () => window.removeEventListener('pachangapp:prefs-changed', onPrefs);
  }, []);

  // Giroscopio real del móvil (#14): inclina las tarjetas 3D al mover físicamente el teléfono
  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      return;
    }

    const onOrientation = (ev: DeviceOrientationEvent) => {
      if (ev.gamma === null || ev.beta === null) return;
      const p = physRef.current;
      p.gyroActive = true;
      // gamma: inclinación izquierda/derecha (-45..45), beta: adelante/atrás (reposo ~45° en mano)
      const clampedGamma = Math.max(-30, Math.min(30, ev.gamma));
      const clampedBeta = Math.max(-25, Math.min(25, ev.beta - 45));
      p.gyroRy = (clampedGamma / 30) * 14;
      p.gyroRx = -(clampedBeta / 25) * 11;
    };

    window.addEventListener('deviceorientation', onOrientation, true);
    return () => window.removeEventListener('deviceorientation', onOrientation, true);
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      if (cardRef.current) cardRef.current.style.transform = 'perspective(700px) rotateX(0deg) rotateY(0deg)';
      if (contentRef.current) contentRef.current.style.transform = 'translateZ(0px)';
      return;
    }

    let rafId = 0;
    const phaseOffset = variant === 'matches' ? 1.85 : 0;

    const tick = (now: number) => {
      if (document.visibilityState === 'hidden') {
        rafId = requestAnimationFrame(tick);
        return;
      }

      const t = now * 0.001 + phaseOffset;
      const p = physRef.current;

      if (!p.interacting) {
        if (p.gyroActive) {
          // Seguir la inclinación física real del móvil con suavizado
          p.targetRy = p.gyroRy;
          p.targetRx = p.gyroRx;
          p.targetGx = 50 + (p.gyroRy / 14) * 38;
          p.targetGy = 45 - (p.gyroRx / 11) * 32;
        } else {
          // Respiración 3D ambiental natural (Lissajous suave)
          p.targetRy = Math.sin(t * 0.85) * 5.2;
          p.targetRx = Math.cos(t * 0.65) * 4.0;
          p.targetGx = 50 + Math.sin(t * 0.85) * 32;
          p.targetGy = 42 + Math.cos(t * 0.65) * 24;
        }
      }

      // Amortiguación de muelle suave (spring lerp)
      const ease = p.interacting ? 0.2 : 0.06;
      p.rx += (p.targetRx - p.rx) * ease;
      p.ry += (p.targetRy - p.ry) * ease;
      p.gx += (p.targetGx - p.gx) * ease;
      p.gy += (p.targetGy - p.gy) * ease;
      p.burst *= 0.9;

      if (cardRef.current) {
        const scale = isPressed ? 0.965 : 1;
        cardRef.current.style.transform = `perspective(720px) rotateX(${p.rx.toFixed(2)}deg) rotateY(${p.ry.toFixed(2)}deg) scale(${scale})`;
      }

      if (glareRef.current) {
        const opacity = Math.min(0.88, (p.interacting ? 0.62 : 0.36) + p.burst * 0.45);
        glareRef.current.style.opacity = opacity.toFixed(3);
        if (variant === 'tier') {
          // Prisma cónico giratorio + foco especular que emana desde detrás del escudo
          const deg = (t * 48 + p.ry * 6) % 360;
          glareRef.current.style.background = `conic-gradient(from ${deg.toFixed(1)}deg at ${p.gx.toFixed(1)}% ${p.gy.toFixed(1)}%, transparent 0deg, ${metal.glare} 42deg, rgba(255,255,255,0.55) 56deg, transparent 98deg, transparent 180deg, ${metal.glare} 222deg, transparent 278deg)`;
        } else {
          // Onda radial líquida asimétrica (estilo sonar de estadio sobre carbono)
          const r1 = 18 + ((t * 28) % 58);
          const r2 = 18 + (((t * 28) + 29) % 58);
          glareRef.current.style.background = `radial-gradient(ellipse at ${p.gx.toFixed(1)}% ${p.gy.toFixed(1)}%, rgba(255,255,255,0.34) 0%, transparent 32%), radial-gradient(circle at 50% 50%, transparent ${r1.toFixed(1)}%, ${metal.glare} ${(r1 + 2.5).toFixed(1)}%, transparent ${(r1 + 7).toFixed(1)}%), radial-gradient(circle at 50% 50%, transparent ${r2.toFixed(1)}%, rgba(255,255,255,0.28) ${(r2 + 2).toFixed(1)}%, transparent ${(r2 + 6).toFixed(1)}%)`;
        }
      }

      if (foilRef.current) {
        // Perímetro cónico giratorio en el borde biselado (reemplaza la típica raya diagonal)
        const angle = (t * 68 + p.ry * 5) % 360;
        foilRef.current.style.background =
          variant === 'tier'
            ? `conic-gradient(from ${angle.toFixed(1)}deg at 50% 50%, transparent 0deg, ${metal.border} 40deg, #ffffff 55deg, ${metal.border} 70deg, transparent 120deg, transparent 180deg, ${metal.border} 225deg, #ffffff 238deg, transparent 295deg)`
            : `conic-gradient(from ${(-angle * 0.85).toFixed(1)}deg at 50% 50%, transparent 0deg, ${metal.border} 30deg, #ffffff 42deg, transparent 85deg, transparent 180deg, ${metal.glare} 215deg, transparent 265deg)`;
        foilRef.current.style.opacity = (p.interacting ? 0.95 : 0.72).toFixed(2);
      }

      if (contentRef.current) {
        const tx = p.ry * 0.45;
        const ty = -p.rx * 0.45;
        contentRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 24px)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion, isPressed, variant, metal.border, metal.glare]);

  const updatePointer = (clientX: number, clientY: number) => {
    const el = cardRef.current;
    if (!el || reducedMotion) return;
    const rect = el.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const p = physRef.current;
    p.interacting = true;
    p.targetRy = (nx - 0.5) * 24;
    p.targetRx = -(ny - 0.5) * 20;
    p.targetGx = nx * 100;
    p.targetGy = ny * 100;
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    setIsPressed(true);
    physRef.current.burst = 1;
    triggerHaptic('tap');
    updatePointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' || isPressed) {
      updatePointer(e.clientX, e.clientY);
    }
  };

  const handlePointerEnd = () => {
    setIsPressed(false);
    physRef.current.interacting = false;
  };

  const base = import.meta.env.BASE_URL || './';
  const bgUrl = variant === 'tier' ? `${base}cards/tier_bg.jpg` : `${base}cards/matches_bg.jpg`;

  return (
    <div
      ref={cardRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onPointerLeave={handlePointerEnd}
      className="relative rounded-2xl overflow-hidden select-none touch-pan-y cursor-pointer will-change-transform"
      style={{
        minHeight: '132px',
        transformStyle: 'preserve-3d',
        border: `1.5px solid ${metal.border}`,
        boxShadow: `0 10px 26px -8px ${metal.shadow}, inset 0 1px 0 rgba(255,255,255,0.22)`,
        backgroundColor: '#090b10',
      }}
    >
      {/* Capa 0: Textura artística de lujo (metal forjado / fibra de carbono) */}
      <img
        src={bgUrl}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-90"
      />

      {/* Capa 0.5: Tinte metálico real del rango sobre el acero forjado */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${metal.tint}, rgba(5,7,11,0.58) 88%)`,
          mixBlendMode: 'color',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 88%, ${metal.tint}, transparent 72%)`,
          mixBlendMode: 'screen',
          opacity: 0.45,
        }}
      />

      {/* Capa 1: Anillo de luz perimetral cónico giratorio (recortado solo al borde interior) */}
      <div
        ref={foilRef}
        className="pointer-events-none absolute inset-0 rounded-[inherit] p-[2px] will-change-transform"
        style={{
          WebkitMask:
            'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
          opacity: 0.72,
        }}
      />

      {/* Capa 2: Prisma cónico refractario (Fiabilidad) u Onda Radar Deportiva (Partidos) */}
      <div
        ref={glareRef}
        className="pointer-events-none absolute inset-0"
        style={{
          mixBlendMode: 'screen',
          opacity: 0.36,
        }}
      />

      {/* Capa 3: Contenido flotante en 3D con paralaje real */}
      <div
        ref={contentRef}
        className="relative z-10 w-full h-full p-3.5 flex flex-col items-center justify-center text-center gap-1 will-change-transform"
      >
        {children}
      </div>
    </div>
  );
};
