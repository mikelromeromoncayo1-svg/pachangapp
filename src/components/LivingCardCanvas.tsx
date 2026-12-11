import React, { useEffect, useRef, useState } from 'react';
import type { ReliabilityTierId } from '../utils/tiers';
import { loadPreferences } from '../utils/preferences';

interface LivingCardCanvasProps {
  variant: 'tier' | 'matches';
  tierId?: ReliabilityTierId;
  matchesCount?: number;
}

const FLAME_PALETTES: Record<
  'spark' | 'ember' | 'fire' | 'purple_fire' | 'blue_fire',
  { core: string; mid: string; outer: string; spark: string; intensity: number }
> = {
  spark: {
    core: 'rgba(255, 251, 235, 0.85)',
    mid: 'rgba(251, 191, 36, 0.55)',
    outer: 'rgba(245, 158, 11, 0)',
    spark: '#fde68a',
    intensity: 0.55,
  },
  ember: {
    core: 'rgba(254, 240, 138, 0.9)',
    mid: 'rgba(249, 115, 22, 0.72)',
    outer: 'rgba(220, 38, 38, 0)',
    spark: '#fdba74',
    intensity: 0.78,
  },
  fire: {
    core: 'rgba(254, 240, 138, 0.92)',
    mid: 'rgba(236, 72, 153, 0.72)',
    outer: 'rgba(217, 70, 239, 0)',
    spark: '#f5d0fe',
    intensity: 0.95,
  },
  purple_fire: {
    core: 'rgba(245, 208, 254, 0.92)',
    mid: 'rgba(168, 85, 247, 0.78)',
    outer: 'rgba(107, 33, 168, 0)',
    spark: '#e879f9',
    intensity: 1.05,
  },
  blue_fire: {
    core: 'rgba(224, 242, 254, 0.95)',
    mid: 'rgba(14, 165, 233, 0.82)',
    outer: 'rgba(3, 105, 161, 0)',
    spark: '#7dd3fc',
    intensity: 1.12,
  },
};

/**
 * Motor VFX Canvas 2D ligero (60fps, 0 dependencias) para tarjetas vivas estilo Balatro:
 * - Fuego orgánico real (lenguas ondeando + chispas rasgadas)
 * - Modo Espacial (estrellas + nebulosa + estrellas fugaces)
 * - Modo Rayo (arcos eléctricos procedurales tipo Tesla)
 * - Partidos (focos de estadio cruzándose + malla de pista luminosa + flashes)
 */
export const LivingCardCanvas: React.FC<LivingCardCanvasProps> = ({
  variant,
  tierId = 'fire',
  matchesCount = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [reducedMotion, setReducedMotion] = useState(() => loadPreferences().reducedMotion);

  useEffect(() => {
    const onPrefs = () => setReducedMotion(loadPreferences().reducedMotion);
    window.addEventListener('pachangapp:prefs-changed', onPrefs);
    return () => window.removeEventListener('pachangapp:prefs-changed', onPrefs);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (reducedMotion) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let rafId = 0;
    let width = 180;
    let height = 115;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    // Partículas ligeras reutilizables
    const sparks = Array.from({ length: 14 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vy: 0.25 + Math.random() * 0.45,
      phase: i * 1.37,
      len: 3 + Math.random() * 5,
    }));

    const stars = Array.from({ length: 24 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.6 + Math.random() * 1.2,
      phase: i * 0.9,
    }));

    let nextBoltTime = 0;
    let boltSegments: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    let boltAlpha = 0;

    let meteor = { x: 0, y: 0, vx: 0, vy: 0, life: 0 };

    const buildLightningBolt = () => {
      const segs: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
      const fromTop = Math.random() > 0.35;
      let x = fromTop ? width * (0.15 + Math.random() * 0.7) : 0;
      let y = fromTop ? 0 : height * (0.2 + Math.random() * 0.6);
      const targetX = fromTop ? width * (0.15 + Math.random() * 0.7) : width;
      const targetY = fromTop ? height : height * (0.2 + Math.random() * 0.6);
      const steps = 8;

      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const nx = x + (targetX - x) / (steps - i + 1) + (i < steps ? (Math.random() - 0.5) * 26 : 0);
        const ny = y + (targetY - y) / (steps - i + 1) + (i < steps ? (Math.random() - 0.5) * 18 : 0);
        segs.push({ x1: x, y1: y, x2: nx, y2: ny });

        // Rama secundaria eléctrica
        if (i === 3 || i === 5) {
          segs.push({
            x1: nx,
            y1: ny,
            x2: nx + (Math.random() - 0.5) * 28,
            y2: ny + 10 + Math.random() * 18,
          });
        }
        x = nx;
        y = ny;
        void t;
      }
      return segs;
    };

    const drawFlameTongue = (
      cx: number,
      baseW: number,
      flameH: number,
      sway: number,
      palette: (typeof FLAME_PALETTES)['fire']
    ) => {
      const grad = ctx.createRadialGradient(cx + sway * 0.4, height - flameH * 0.25, 2, cx, height - flameH * 0.3, flameH);
      grad.addColorStop(0, palette.core);
      grad.addColorStop(0.42, palette.mid);
      grad.addColorStop(1, palette.outer);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx - baseW, height + 4);
      ctx.bezierCurveTo(
        cx - baseW * 0.9,
        height - flameH * 0.45,
        cx - baseW * 0.25 + sway * 0.6,
        height - flameH * 0.78,
        cx + sway,
        height - flameH
      );
      ctx.bezierCurveTo(
        cx + baseW * 0.3 + sway * 0.5,
        height - flameH * 0.72,
        cx + baseW * 0.95,
        height - flameH * 0.42,
        cx + baseW,
        height + 4
      );
      ctx.closePath();
      ctx.fill();
    };

    const render = (now: number) => {
      if (document.visibilityState === 'hidden') {
        rafId = requestAnimationFrame(render);
        return;
      }

      const t = now * 0.001;
      ctx.clearRect(0, 0, width, height);

      if (variant === 'matches') {
        // ==================== TARJETA PARTIDOS: ESTADIO VIVO ====================
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        const accentR = matchesCount >= 20 ? 253 : matchesCount >= 6 ? 192 : 56;
        const accentG = matchesCount >= 20 ? 224 : matchesCount >= 6 ? 132 : 189;
        const accentB = matchesCount >= 20 ? 71 : matchesCount >= 6 ? 252 : 248;

        // 2 haces volumétricos de focos de estadio barriendo suavemente
        const sweepL = Math.sin(t * 0.85) * 26;
        const sweepR = Math.cos(t * 0.72) * 26;

        const beamL = ctx.createLinearGradient(0, 0, width * 0.75, height);
        beamL.addColorStop(0, `rgba(${accentR}, ${accentG}, ${accentB}, 0.34)`);
        beamL.addColorStop(0.6, `rgba(${accentR}, ${accentG}, ${accentB}, 0.1)`);
        beamL.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = beamL;
        ctx.beginPath();
        ctx.moveTo(-6, -4);
        ctx.lineTo(width * 0.38 + sweepL, height + 6);
        ctx.lineTo(width * 0.78 + sweepL, height + 6);
        ctx.closePath();
        ctx.fill();

        const beamR = ctx.createLinearGradient(width, 0, width * 0.25, height);
        beamR.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
        beamR.addColorStop(0.55, `rgba(${accentR}, ${accentG}, ${accentB}, 0.12)`);
        beamR.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = beamR;
        ctx.beginPath();
        ctx.moveTo(width + 6, -4);
        ctx.lineTo(width * 0.22 + sweepR, height + 6);
        ctx.lineTo(width * 0.62 + sweepR, height + 6);
        ctx.closePath();
        ctx.fill();

        // Líneas de pista en perspectiva pulsando en la base
        const pulse = 0.22 + 0.12 * Math.sin(t * 2.2);
        ctx.strokeStyle = `rgba(${accentR}, ${accentG}, ${accentB}, ${pulse})`;
        ctx.lineWidth = 1;
        const horizonY = height * 0.68;
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.lineTo(width, horizonY);
        ctx.moveTo(0, height * 0.84);
        ctx.lineTo(width, height * 0.84);
        for (let i = -2; i <= 2; i++) {
          ctx.moveTo(width * 0.5 + i * 24, horizonY);
          ctx.lineTo(width * 0.5 + i * 52, height);
        }
        ctx.stroke();

        // Flashes de cámara de estadio sutiles en la parte superior
        stars.slice(0, 6).forEach((s, idx) => {
          const flash = Math.pow(Math.max(0, Math.sin(t * 2.4 + s.phase * 3 + idx)), 10);
          if (flash > 0.15) {
            const fx = s.x * width;
            const fy = s.y * height * 0.55;
            ctx.fillStyle = `rgba(255, 255, 255, ${flash * 0.85})`;
            ctx.beginPath();
            ctx.moveTo(fx, fy - 5 * flash);
            ctx.lineTo(fx + 1.4, fy);
            ctx.lineTo(fx, fy + 5 * flash);
            ctx.lineTo(fx - 1.4, fy);
            ctx.closePath();
            ctx.fill();
          }
        });

        ctx.restore();
      } else if (tierId === 'lightning') {
        // ==================== MODO RAYO: ELECTRICIDAD REAL ====================
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // Brillo eléctrico pulsante en la base
        const glow = ctx.createRadialGradient(width * 0.5, height, 6, width * 0.5, height * 0.7, width * 0.75);
        glow.addColorStop(0, `rgba(253, 224, 71, ${0.28 + 0.12 * Math.sin(t * 9)})`);
        glow.addColorStop(0.55, 'rgba(56, 189, 248, 0.14)');
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);

        if (now > nextBoltTime) {
          boltSegments = buildLightningBolt();
          boltAlpha = 1;
          nextBoltTime = now + 520 + Math.random() * 900;
        }

        if (boltAlpha > 0.02) {
          ctx.lineCap = 'round';
          // Halo cian/oro
          ctx.strokeStyle = `rgba(56, 189, 248, ${boltAlpha * 0.65})`;
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          boltSegments.forEach((s) => {
            ctx.moveTo(s.x1, s.y1);
            ctx.lineTo(s.x2, s.y2);
          });
          ctx.stroke();

          // Núcleo blanco eléctrico
          ctx.strokeStyle = `rgba(255, 253, 220, ${boltAlpha})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          boltAlpha *= 0.86;
        }
        ctx.restore();
      } else if (tierId === 'cosmic') {
        // ==================== MODO ESPACIAL: NEBULOSA + ESTRELLAS FUGACES ====================
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        const nebX = width * (0.5 + 0.18 * Math.sin(t * 0.5));
        const nebY = height * (0.5 + 0.14 * Math.cos(t * 0.4));
        const neb = ctx.createRadialGradient(nebX, nebY, 4, nebX, nebY, width * 0.65);
        neb.addColorStop(0, 'rgba(232, 121, 249, 0.34)');
        neb.addColorStop(0.5, 'rgba(56, 189, 248, 0.2)');
        neb.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = neb;
        ctx.fillRect(0, 0, width, height);

        // Estrellas parpadeando
        stars.forEach((s) => {
          const a = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 2.5 + s.phase));
          ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
          ctx.beginPath();
          ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
          ctx.fill();
        });

        // Estrella fugaz ocasional
        if (meteor.life <= 0 && Math.random() < 0.018) {
          meteor = {
            x: width * (0.1 + Math.random() * 0.5),
            y: height * (0.05 + Math.random() * 0.3),
            vx: 2.8 + Math.random() * 1.6,
            vy: 1.2 + Math.random() * 0.8,
            life: 1,
          };
        }
        if (meteor.life > 0) {
          const grad = ctx.createLinearGradient(
            meteor.x,
            meteor.y,
            meteor.x - meteor.vx * 8,
            meteor.y - meteor.vy * 8
          );
          grad.addColorStop(0, `rgba(255, 255, 255, ${meteor.life})`);
          grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(meteor.x, meteor.y);
          ctx.lineTo(meteor.x - meteor.vx * 8, meteor.y - meteor.vy * 8);
          ctx.stroke();

          meteor.x += meteor.vx;
          meteor.y += meteor.vy;
          meteor.life -= 0.032;
        }
        ctx.restore();
      } else {
        // ==================== FUEGO REAL (Chispa / Brasa / Fuego / Morado / Azul) ====================
        const palette = FLAME_PALETTES[tierId] || FLAME_PALETTES.fire;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // 7 lenguas de fuego orgánicas ondeando desde la base de la tarjeta
        const tongueCount = tierId === 'spark' ? 4 : 7;
        for (let i = 0; i < tongueCount; i++) {
          const norm = (i + 0.5) / tongueCount;
          const cx = norm * width;
          const wave1 = Math.sin(t * 4.2 + i * 1.45);
          const wave2 = Math.cos(t * 6.5 + i * 2.1);
          const baseW = (width / tongueCount) * (0.85 + 0.15 * wave2);
          const flameH =
            height *
            (0.42 + 0.24 * palette.intensity + 0.14 * wave1) *
            (0.82 + 0.18 * Math.sin(norm * Math.PI));
          const sway = (wave1 * 9 + wave2 * 5) * palette.intensity;
          drawFlameTongue(cx, baseW, flameH, sway, palette);
        }

        // Chispas rasgadas (trazos afilados de brasa, NO burbujas)
        ctx.strokeStyle = palette.spark;
        ctx.lineCap = 'round';
        sparks.forEach((sp) => {
          const yNorm = 1 - ((t * sp.vy + sp.y) % 1);
          const xPos = sp.x * width + Math.sin(t * 5 + sp.phase) * 8;
          const yPos = yNorm * height;
          const alpha = Math.sin(yNorm * Math.PI) * 0.85;
          if (alpha > 0.05) {
            ctx.globalAlpha = alpha;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(xPos, yPos);
            ctx.lineTo(xPos - Math.cos(t * 5 + sp.phase) * 2.5, yPos + sp.len);
            ctx.stroke();
          }
        });

        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [variant, tierId, matchesCount, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 w-full h-full rounded-[inherit]"
      aria-hidden="true"
    />
  );
};
