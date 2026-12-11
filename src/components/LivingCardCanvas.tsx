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
  {
    baseGlow: string;
    outer: string;
    mid: string;
    core: string;
    ember: string;
    intensity: number;
  }
> = {
  // Hierro: forja metálica acero
  spark: {
    baseGlow: 'rgba(148, 163, 184, 0.24)',
    outer: 'rgba(100, 116, 139, 0.36)',
    mid: 'rgba(148, 163, 184, 0.48)',
    core: 'rgba(226, 232, 240, 0.78)',
    ember: '#cbd5e1',
    intensity: 0.52,
  },
  // Bronce: cobre incandescente
  ember: {
    baseGlow: 'rgba(217, 119, 6, 0.34)',
    outer: 'rgba(180, 83, 9, 0.45)',
    mid: 'rgba(245, 158, 11, 0.62)',
    core: 'rgba(254, 240, 138, 0.88)',
    ember: '#fdba74',
    intensity: 0.75,
  },
  // Plata: brillo metálico cromado
  fire: {
    baseGlow: 'rgba(226, 232, 240, 0.3)',
    outer: 'rgba(148, 163, 184, 0.42)',
    mid: 'rgba(226, 232, 240, 0.64)',
    core: 'rgba(255, 255, 255, 0.92)',
    ember: '#f1f5f9',
    intensity: 0.88,
  },
  // Oro: resplandor dorado imperial
  purple_fire: {
    baseGlow: 'rgba(234, 179, 8, 0.4)',
    outer: 'rgba(161, 98, 7, 0.52)',
    mid: 'rgba(250, 204, 21, 0.72)',
    core: 'rgba(254, 249, 195, 0.95)',
    ember: '#fde047',
    intensity: 1.05,
  },
  // Platino: zafiro azul hielo
  blue_fire: {
    baseGlow: 'rgba(2, 132, 199, 0.44)',
    outer: 'rgba(3, 105, 161, 0.56)',
    mid: 'rgba(56, 189, 248, 0.76)',
    core: 'rgba(224, 242, 254, 0.96)',
    ember: '#7dd3fc',
    intensity: 1.15,
  },
};

/**
 * Motor VFX Canvas 2D ligero (60fps, 0 dependencias) con acabado deportivo premium:
 * - Partidos: Carta metálica holo-foil (trazado técnico de cancha + reflejo especular sedoso + micro-destellos reactivos)
 * - Fuego (Chispa→Azul): Cresta de llama fluida continua + brasas nítidas con estela física
 * - Espacial: Estrellas con paralaje real + órbita fina + meteoros nítidos
 * - Rayo: Arcos eléctricos ramificados con núcleo blanco 1px (midpoint displacement)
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

    // Brasas / micro-partículas físicas reutilizables
    const embers = Array.from({ length: 18 }, (_, i) => ({
      x: (i + 0.5) / 18 + (Math.random() - 0.5) * 0.06,
      y: Math.random(),
      vy: 0.18 + Math.random() * 0.34,
      drift: 6 + Math.random() * 10,
      freq: 1.4 + Math.random() * 2.2,
      phase: i * 1.618,
      size: 0.9 + Math.random() * 1.1,
    }));

    // Micro-destellos metálicos para el efecto holo-foil de Partidos
    const foilGlints = Array.from({ length: 16 }, (_, i) => ({
      x: 0.08 + Math.random() * 0.84,
      y: 0.1 + Math.random() * 0.8,
      size: 1.2 + Math.random() * 1.8,
      phase: i * 0.9,
    }));

    // Estrellas de 2 planos de paralaje para Modo Espacial
    const stars = Array.from({ length: 30 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      depth: i % 3 === 0 ? 1 : 0.45,
      r: i % 3 === 0 ? 1.25 : 0.65,
      phase: i * 1.13,
    }));

    let meteor = { x: 0, y: 0, vx: 0, vy: 0, life: 0 };

    // Midpoint displacement ligero para arcos eléctricos nítidos
    type Seg = { x1: number; y1: number; x2: number; y2: number; branch?: boolean };
    let nextBoltTime = 0;
    let boltSegments: Seg[] = [];
    let boltAlpha = 0;

    const subdivideBolt = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      disp: number,
      depth: number,
      out: Seg[],
      isBranch = false
    ) => {
      if (depth === 0) {
        out.push({ x1, y1, x2, y2, branch: isBranch });
        return;
      }
      const mx = (x1 + x2) * 0.5 + (Math.random() - 0.5) * disp;
      const my = (y1 + y2) * 0.5 + (Math.random() - 0.5) * disp;
      subdivideBolt(x1, y1, mx, my, disp * 0.55, depth - 1, out, isBranch);
      subdivideBolt(mx, my, x2, y2, disp * 0.55, depth - 1, out, isBranch);
      if (!isBranch && depth === 2 && Math.random() > 0.45) {
        const bx = mx + (Math.random() - 0.5) * 32;
        const by = my + (Math.random() - 0.25) * 26;
        subdivideBolt(mx, my, bx, by, disp * 0.4, 2, out, true);
      }
    };

    const buildLightningBolt = (): Seg[] => {
      const segs: Seg[] = [];
      const edgeMode = Math.random() > 0.45;
      if (edgeMode) {
        // Arco eléctrico recorriendo una esquina / borde superior o inferior
        const top = Math.random() > 0.5;
        const yBase = top ? 5 : height - 5;
        subdivideBolt(width * 0.08, yBase, width * 0.92, yBase, 18, 3, segs, false);
      } else {
        // Descarga diagonal rápida
        const leftToRight = Math.random() > 0.5;
        subdivideBolt(
          leftToRight ? 4 : width - 4,
          height * (0.1 + Math.random() * 0.3),
          leftToRight ? width - 4 : 4,
          height * (0.55 + Math.random() * 0.35),
          28,
          3,
          segs,
          false
        );
      }
      return segs;
    };

    const render = (now: number) => {
      if (document.visibilityState === 'hidden') {
        rafId = requestAnimationFrame(render);
        return;
      }

      const t = now * 0.001;
      ctx.clearRect(0, 0, width, height);

      if (variant === 'matches') {
        // ==================== PARTIDOS: CARTA METÁLICA HOLO-FOIL DEPORTIVA ====================
        const isGold = matchesCount >= 20;
        const isViolet = matchesCount >= 6 && !isGold;
        const rgb = isGold ? '250, 204, 21' : isViolet ? '192, 132, 252' : '56, 189, 248';

        ctx.save();

        // 1. Trazado técnico sutil de cancha (círculo central + línea de medio campo)
        ctx.strokeStyle = `rgba(${rgb}, 0.13)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, height * 0.5);
        ctx.lineTo(width, height * 0.5);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(width * 0.5, height * 0.5, Math.min(width, height) * 0.34, 0, Math.PI * 2);
        ctx.stroke();

        // Líneas de arco en esquinas opuestas (estética táctica FIFA/NBA)
        ctx.strokeStyle = `rgba(${rgb}, 0.09)`;
        ctx.beginPath();
        ctx.arc(0, height * 0.5, height * 0.32, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(width, height * 0.5, height * 0.32, Math.PI * 0.55, Math.PI * 1.45);
        ctx.stroke();

        // 2. Reflejo metálico Holo-Foil diagonal sedoso (ciclo suave de 4.2s)
        const cycle = (t % 4.2) / 4.2;
        const sweepProgress = cycle < 0.58 ? cycle / 0.58 : -1;
        if (sweepProgress >= 0) {
          // Ease in-out cúbico
          const eased =
            sweepProgress < 0.5
              ? 4 * sweepProgress * sweepProgress * sweepProgress
              : 1 - Math.pow(-2 * sweepProgress + 2, 3) / 2;

          const diagPos = -width * 0.55 + eased * (width * 2.1);

          ctx.globalCompositeOperation = 'lighter';
          const foilGrad = ctx.createLinearGradient(
            diagPos - 44,
            0,
            diagPos + 44,
            height
          );
          foilGrad.addColorStop(0, 'rgba(255,255,255,0)');
          foilGrad.addColorStop(0.35, `rgba(${rgb}, 0.14)`);
          foilGrad.addColorStop(0.5, 'rgba(255,255,255,0.24)');
          foilGrad.addColorStop(0.65, `rgba(${rgb}, 0.12)`);
          foilGrad.addColorStop(1, 'rgba(255,255,255,0)');

          ctx.fillStyle = foilGrad;
          ctx.fillRect(0, 0, width, height);

          // Micro-destellos metálicos que solo se encienden al pasar el haz de luz
          foilGlints.forEach((g) => {
            const gx = g.x * width;
            const gy = g.y * height;
            const projX = gx + gy * 0.38;
            const dist = Math.abs(projX - (diagPos + height * 0.18));
            if (dist < 24) {
              const alpha = (1 - dist / 24) * 0.85;
              ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
              ctx.beginPath();
              ctx.moveTo(gx, gy - g.size * 2.2);
              ctx.lineTo(gx + g.size * 0.55, gy);
              ctx.lineTo(gx, gy + g.size * 2.2);
              ctx.lineTo(gx - g.size * 0.55, gy);
              ctx.closePath();
              ctx.fill();
            }
          });
        }

        // 3. Rim light sutil en la base
        ctx.globalCompositeOperation = 'lighter';
        const rim = ctx.createRadialGradient(width * 0.5, height + 8, 4, width * 0.5, height, width * 0.65);
        rim.addColorStop(0, `rgba(${rgb}, ${0.22 + 0.06 * Math.sin(t * 2)})`);
        rim.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rim;
        ctx.fillRect(0, 0, width, height);

        ctx.restore();
      } else if (tierId === 'lightning') {
        // ==================== MODO RAYO: ARCOS ELÉCTRICOS NÍTIDOS ====================
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        const baseGlow = ctx.createRadialGradient(width * 0.5, height, 4, width * 0.5, height * 0.8, width * 0.72);
        baseGlow.addColorStop(0, `rgba(253, 224, 71, ${0.22 + 0.08 * Math.sin(t * 7)})`);
        baseGlow.addColorStop(0.55, 'rgba(56, 189, 248, 0.1)');
        baseGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = baseGlow;
        ctx.fillRect(0, 0, width, height);

        if (t >= nextBoltTime) {
          boltSegments = buildLightningBolt();
          boltAlpha = 0.95;
          nextBoltTime = t + 0.75 + Math.random() * 1.35;
        }

        if (boltAlpha > 0.03 && boltSegments.length > 0) {
          ctx.lineCap = 'round';
          // Halo azul/dorado
          ctx.strokeStyle = `rgba(56, 189, 248, ${boltAlpha * 0.65})`;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          boltSegments.forEach((s) => {
            if (!s.branch) {
              ctx.moveTo(s.x1, s.y1);
              ctx.lineTo(s.x2, s.y2);
            }
          });
          ctx.stroke();

          // Filamento blanco incandescente 1px
          ctx.strokeStyle = `rgba(255, 255, 255, ${boltAlpha})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          boltSegments.forEach((s) => {
            ctx.moveTo(s.x1, s.y1);
            ctx.lineTo(s.x2, s.y2);
          });
          ctx.stroke();

          boltAlpha *= 0.84;
        }

        ctx.restore();
      } else if (tierId === 'cosmic') {
        // ==================== MODO ESPACIAL: PARALAJE + ÓRBITA FINA ====================
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // Órbita elíptica ultra-fina rotando
        ctx.save();
        ctx.translate(width * 0.5, height * 0.54);
        ctx.rotate(-0.24);
        ctx.strokeStyle = 'rgba(167, 139, 250, 0.22)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(0, 0, width * 0.44, height * 0.24, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Satélite luminoso recorriendo la órbita
        const orbAngle = t * 0.95;
        const ox = Math.cos(orbAngle) * width * 0.44;
        const oy = Math.sin(orbAngle) * height * 0.24;
        ctx.fillStyle = '#e0e7ff';
        ctx.beginPath();
        ctx.arc(ox, oy, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Estrellas nítidas con paralaje suave
        stars.forEach((s) => {
          const sx = ((s.x + t * 0.008 * s.depth) % 1) * width;
          const sy = s.y * height;
          const twinkle = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 2.2 + s.phase));
          ctx.fillStyle = `rgba(224, 231, 255, ${twinkle * 0.85})`;
          ctx.beginPath();
          ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
          ctx.fill();
        });

        // Meteoro nítido ocasional
        if (meteor.life <= 0 && Math.random() < 0.012) {
          meteor = {
            x: width * (0.15 + Math.random() * 0.55),
            y: height * (0.08 + Math.random() * 0.28),
            vx: 3.4 + Math.random() * 2,
            vy: 1.4 + Math.random() * 1.1,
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
          grad.addColorStop(1, 'rgba(129, 140, 248, 0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(meteor.x, meteor.y);
          ctx.lineTo(meteor.x - meteor.vx * 8, meteor.y - meteor.vy * 8);
          ctx.stroke();
          meteor.x += meteor.vx;
          meteor.y += meteor.vy;
          meteor.life -= 0.04;
        }

        ctx.restore();
      } else {
        // ==================== FUEGO PRO (CHISPA → AZUL): CRESTA FLUIDA + BRASAS CON ESTELA ====================
        const palette = FLAME_PALETTES[tierId] || FLAME_PALETTES.fire;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // 1. Resplandor térmico pegado al suelo de la tarjeta
        const heat = ctx.createLinearGradient(0, height, 0, height * 0.38);
        heat.addColorStop(0, palette.baseGlow);
        heat.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = heat;
        ctx.fillRect(0, height * 0.35, width, height * 0.65);

        // 2. Dos velos continuos de llama fluida (trigonometría multi-octava, sin gotas borrosas)
        const drawWaveFlame = (
          maxH: number,
          speed: number,
          phaseShift: number,
          fillTop: string,
          fillBottom: string
        ) => {
          const grad = ctx.createLinearGradient(0, height - maxH, 0, height);
          grad.addColorStop(0, fillTop);
          grad.addColorStop(1, fillBottom);
          ctx.fillStyle = grad;

          ctx.beginPath();
          ctx.moveTo(0, height + 2);
          const steps = 28;
          for (let i = 0; i <= steps; i++) {
            const u = i / steps;
            const x = u * width;
            // Envolvente suave para que las llamas suban más limpias hacia el centro-lados
            const env = 0.55 + 0.45 * Math.sin(u * Math.PI);
            const wave =
              Math.sin(u * 7.5 + t * speed + phaseShift) * 0.45 +
              Math.sin(u * 14.0 - t * speed * 1.45 + phaseShift * 1.7) * 0.3 +
              Math.cos(u * 21.0 + t * speed * 0.9) * 0.25;
            const h = maxH * env * (0.58 + 0.42 * (0.5 + 0.5 * wave));
            ctx.lineTo(x, height - h);
          }
          ctx.lineTo(width, height + 2);
          ctx.closePath();
          ctx.fill();
        };

        drawWaveFlame(
          height * (0.28 + 0.08 * palette.intensity),
          3.4,
          0,
          'rgba(0,0,0,0)',
          palette.outer
        );
        drawWaveFlame(
          height * (0.18 + 0.05 * palette.intensity),
          4.6,
          2.1,
          palette.mid,
          palette.core
        );

        // 3. Brasas afiladas con estela física subiendo con turbulencia
        ctx.lineCap = 'round';
        embers.forEach((em) => {
          const progress = (em.y + t * em.vy) % 1;
          const yPos = height * (1 - progress * 0.92);
          const xOffset = Math.sin(t * em.freq + em.phase + progress * 4) * em.drift * progress;
          const xPos = em.x * width + xOffset;
          const prevX =
            em.x * width +
            Math.sin((t - 0.035) * em.freq + em.phase + Math.max(0, progress - 0.03) * 4) *
              em.drift *
              Math.max(0, progress - 0.03);
          const prevY = yPos + 5 + em.size * 2.5;

          const alpha = Math.sin(progress * Math.PI) * 0.92;
          if (alpha > 0.06) {
            ctx.strokeStyle = palette.ember;
            ctx.globalAlpha = alpha;
            ctx.lineWidth = em.size;
            ctx.beginPath();
            ctx.moveTo(xPos, yPos);
            ctx.lineTo(prevX, prevY);
            ctx.stroke();

            // Punta incandescente blanca
            ctx.fillStyle = '#ffffff';
            ctx.globalAlpha = alpha * 0.85;
            ctx.beginPath();
            ctx.arc(xPos, yPos, em.size * 0.55, 0, Math.PI * 2);
            ctx.fill();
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
