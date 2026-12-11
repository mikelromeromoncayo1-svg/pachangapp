import React, { useEffect, useRef, useState } from 'react';
import type { SportType } from '../types';
import { loadPreferences } from '../utils/preferences';

interface CourtPlayersCanvasProps {
  sportMode: SportType;
  crowdCount: number;
}

interface AthletePose {
  x: number;
  y: number;
  jumpZ?: number;
  facing: 1 | -1; // 1 = derecha, -1 = izquierda
  scale?: number;
  jerseyColor: string;
  shortsColor: string;
  skinColor?: string;
  // Ángulos/desplazamientos expresivos (-1..1)
  runPhase?: number; // ciclo de carrera
  kickPhase?: number; // 0..1 chute de fútbol
  dribblePhase?: number; // 0..1 bote de basket
  shootArm?: number; // 0..1 brazos arriba en tiro a canasta
  lean?: number; // inclinación torso
  doubt?: boolean;
}

// Posiciones en rondo alrededor del círculo central (en coordenadas del SVG 400x320)
const RONDO_SLOTS = [
  { x: 150, y: 282, scale: 1.0, team: 0 },
  { x: 250, y: 282, scale: 1.0, team: 1 },
  { x: 200, y: 266, scale: 0.9, team: 1 },
  { x: 200, y: 300, scale: 1.08, team: 0 },
  { x: 168, y: 269, scale: 0.92, team: 0 },
  { x: 232, y: 269, scale: 0.92, team: 1 },
  { x: 170, y: 296, scale: 1.04, team: 1 },
  { x: 230, y: 296, scale: 1.04, team: 0 },
];

/**
 * Motor 60fps Canvas 2D para jugadores atléticos animados con física de balón real,
 * alineado 1:1 con el viewBox 400x320 (preserveAspectRatio="xMidYMax slice") de CourtChatBackdrop.
 */
export const CourtPlayersCanvas: React.FC<CourtPlayersCanvasProps> = ({
  sportMode,
  crowdCount,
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

    const isBasket = sportMode === 'basket';
    const accentMain = isBasket ? '#f97316' : '#10b981';
    const accentLight = isBasket ? '#fdba74' : '#6ee7b7';
    const visibleCount = Math.min(Math.max(0, crowdCount), RONDO_SLOTS.length);

    let rafId = 0;
    let cssW = 400;
    let cssH = 220;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssW = rect.width;
      cssH = rect.height;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    // Estela de balón para tiros y pases rápidos
    const trail: Array<{ x: number; y: number; z: number; alpha: number }> = [];

    // Dibuja una pierna o brazo articulado en 2 segmentos con rodilla/codo
    const drawLimb = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      x3: number,
      y3: number,
      color: string,
      width: number
    ) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.stroke();
    };

    const drawAthlete = (p: AthletePose, t: number) => {
      const sc = p.scale ?? 1;
      const f = p.facing;
      const jump = p.jumpZ ?? 0;
      const skin = p.skinColor ?? '#f1c27d';

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(sc, sc);

      // 1. Sombra proyectada en el suelo (se encoge al saltar)
      const shadowScale = Math.max(0.45, 1 - jump * 0.025);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.5 * shadowScale, 2.3 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Elevar por salto
      ctx.translate(0, -jump);

      const bob =
        p.runPhase !== undefined
          ? Math.abs(Math.sin(p.runPhase)) * 1.8
          : Math.sin(t * 3.2 + p.x * 0.1) * 0.6;
      const hipY = -10.5 - bob;
      const leanX = (p.lean ?? 0) * f * 3;
      const shoulderY = hipY - 9.5;
      const shoulderX = leanX;

      // Cinemática de piernas
      const runSin = p.runPhase !== undefined ? Math.sin(p.runPhase) : 0;
      const kick = p.kickPhase ?? 0;
      const squat = p.dribblePhase !== undefined ? Math.sin(p.dribblePhase * Math.PI) * 2.2 : 0;

      // Pierna trasera (apoyo)
      const backKneeX = -f * (2 + runSin * 3.5);
      const backKneeY = hipY + 5.2 + squat * 0.4;
      const backFootX = -f * (3 + runSin * 5.2);
      const backFootY = -0.8 - Math.max(0, -runSin) * 2.2;
      drawLimb(-f * 1.2, hipY + squat * 0.4, backKneeX, backKneeY, backFootX, backFootY, '#cbd5e1', 2.2);
      // Zapatilla trasera
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(backFootX - 1.5, backFootY - 0.8, 3.6 * f, 1.8);

      // Pierna delantera (chute / zancada)
      let frontKneeX = f * (2.2 + runSin * 3.8);
      let frontKneeY = hipY + 5.0 + squat * 0.4;
      let frontFootX = f * (3.2 + runSin * 5.5);
      let frontFootY = -0.8 - Math.max(0, runSin) * 2.4;

      if (kick > 0) {
        // Armado hacia atrás (0..0.35) y latigazo hacia delante (0.35..1)
        const swing = kick < 0.35 ? -(kick / 0.35) * 0.85 : Math.sin(((kick - 0.35) / 0.65) * Math.PI) * 1.25;
        frontKneeX = f * (1.5 + swing * 5.5);
        frontKneeY = hipY + 4.8 - Math.max(0, swing) * 2.2;
        frontFootX = f * (2 + swing * 9.5);
        frontFootY = -1.2 - Math.abs(swing) * 3.2;
      }

      drawLimb(f * 1.2, hipY + squat * 0.4, frontKneeX, frontKneeY, frontFootX, frontFootY, '#f8fafc', 2.3);
      ctx.fillStyle = accentMain;
      ctx.fillRect(frontFootX - 1.2, frontFootY - 0.9, 3.8 * f, 1.9);

      // Pantalón corto deportivo
      ctx.fillStyle = p.shortsColor;
      ctx.beginPath();
      ctx.roundRect(-3.6, hipY - 1 + squat * 0.4, 7.2, 4.6, 1.5);
      ctx.fill();

      // Brazo trasero
      const shoot = p.shootArm ?? 0;
      const bElbowX = shoulderX - f * (3.5 - runSin * 3);
      const bElbowY = shoulderY + 4.5 - shoot * 7;
      const bHandX = shoulderX - f * (5 - runSin * 4.5 - shoot * 7);
      const bHandY = shoulderY + 8 - shoot * 13;
      drawLimb(shoulderX - f * 1.8, shoulderY + 1 + squat * 0.4, bElbowX, bElbowY, bHandX, bHandY, skin, 1.85);

      // Torso con camiseta deportiva
      ctx.fillStyle = p.jerseyColor;
      ctx.beginPath();
      ctx.moveTo(shoulderX - 4.2, shoulderY + squat * 0.4);
      ctx.lineTo(shoulderX + 4.2, shoulderY + squat * 0.4);
      ctx.lineTo(3.4, hipY + 0.5 + squat * 0.4);
      ctx.lineTo(-3.4, hipY + 0.5 + squat * 0.4);
      ctx.closePath();
      ctx.fill();

      // Franja deportiva sutil en camiseta
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(shoulderX - 1.2, shoulderY + 2 + squat * 0.4, 2.4, 5.5);

      // Cabeza proporcionada
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(shoulderX + f * 0.5, shoulderY - 3.6 + squat * 0.4, 3.6, 0, Math.PI * 2);
      ctx.fill();
      // Pelo estilizado oscuro
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(shoulderX + f * 0.1, shoulderY - 4.5 + squat * 0.4, 3.5, Math.PI * 0.95, Math.PI * 2.1);
      ctx.fill();

      // Brazo delantero (botando, lanzando o dudando)
      let fElbowX = shoulderX + f * (3.8 + runSin * 2.5);
      let fElbowY = shoulderY + 4.5 + squat * 0.4;
      let fHandX = shoulderX + f * (5.5 + runSin * 4);
      let fHandY = shoulderY + 8.2 + squat * 0.4;

      if (p.doubt) {
        const wave = Math.sin(t * 3.5) * 1.4;
        fElbowX = shoulderX + f * 4.5;
        fElbowY = shoulderY + 2.5;
        fHandX = shoulderX + f * (3.2 + wave * 0.3);
        fHandY = shoulderY - 2.2 + wave * 0.4;
      } else if (shoot > 0) {
        fElbowX = shoulderX + f * (4.2 + shoot * 1.5);
        fElbowY = shoulderY + 2 - shoot * 7.5;
        fHandX = shoulderX + f * (6 + shoot * 2.5);
        fHandY = shoulderY + 2 - shoot * 14.5;
      } else if (p.dribblePhase !== undefined) {
        const dp = Math.sin(p.dribblePhase * Math.PI * 2);
        fElbowX = shoulderX + f * 4.6;
        fElbowY = shoulderY + 4.2 + dp * 1.4;
        fHandX = shoulderX + f * 7.2;
        fHandY = shoulderY + 7.2 + dp * 3.4;
      }

      drawLimb(shoulderX + f * 1.8, shoulderY + 1 + squat * 0.4, fElbowX, fElbowY, fHandX, fHandY, skin, 1.9);

      // Signo de interrogación flotante limpio cuando duda en banda
      if (p.doubt) {
        const floatY = Math.sin(t * 2.8) * 2.2;
        ctx.font = '900 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = 'rgba(9, 11, 14, 0.9)';
        ctx.strokeText('?', f * 9, shoulderY - 12 + floatY);
        ctx.fillStyle = accentLight;
        ctx.fillText('?', f * 9, shoulderY - 12 + floatY);
      }

      ctx.restore();
    };

    const drawBall = (x: number, y: number, z: number, spin: number, highlightGoal = 0) => {
      // Sombra en el suelo
      const sScale = Math.max(0.35, 1 - z * 0.018);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(x, y, 4.2 * sScale, 1.5 * sScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Estela luminosa detrás del balón si se mueve rápido
      if (trail.length > 1) {
        for (let i = 0; i < trail.length; i++) {
          const tp = trail[i];
          const a = (i / trail.length) * tp.alpha * 0.42;
          if (a <= 0.02) continue;
          ctx.fillStyle = isBasket ? `rgba(251, 146, 60, ${a})` : `rgba(52, 211, 153, ${a})`;
          ctx.beginPath();
          ctx.arc(tp.x, tp.y - tp.z, 2.2 + (i / trail.length) * 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Destello de gol / canasta cuando entra
      if (highlightGoal > 0.05) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const grad = ctx.createRadialGradient(x, y - z, 1, x, y - z, 16 * highlightGoal);
        grad.addColorStop(0, `rgba(255,255,255,${highlightGoal * 0.9})`);
        grad.addColorStop(0.5, isBasket ? `rgba(249,115,22,${highlightGoal * 0.55})` : `rgba(16,185,129,${highlightGoal * 0.55})`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y - z, 16 * highlightGoal, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Esfera del balón
      ctx.save();
      ctx.translate(x, y - z - 3.6);
      ctx.rotate(spin);

      const r = 3.7;
      ctx.fillStyle = isBasket ? '#f97316' : '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#090b0e';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      if (isBasket) {
        // Costuras negras de basket
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        ctx.moveTo(0, -r);
        ctx.lineTo(0, r);
        ctx.stroke();
      } else {
        // Pentágono central + línea verde de fútbol
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(0, 0, 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.arc(0, 0, 2.5, 0, Math.PI * 1.2);
        ctx.stroke();
      }

      ctx.restore();
    };

    const renderFrame = (now: number) => {
      if (document.visibilityState === 'hidden') {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      const t = reducedMotion ? 0.5 : now * 0.001;
      ctx.clearRect(0, 0, cssW, cssH);

      // Replicar exactamente preserveAspectRatio="xMidYMax slice" de viewBox="0 0 400 320"
      const scale = Math.max(cssW / 400, cssH / 320);
      const offsetX = (cssW - 400 * scale) * 0.5;
      const offsetY = cssH - 320 * scale;

      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      let ballX = 200;
      let ballY = 285;
      let ballZ = 0;
      let ballSpin = t * 4;
      let trailIntensity = 0;
      let goalFlash = 0;

      if (visibleCount === 0) {
        // 0 apuntados: jugador en banda esperando con botes/toques suaves y mirando la pista
        const bounce = Math.abs(Math.sin(t * 2.6)) * 6.5;
        drawAthlete(
          {
            x: 138,
            y: 288,
            facing: 1,
            scale: 1.04,
            jerseyColor: '#f8fafc',
            shortsColor: '#1e293b',
            doubt: true,
          },
          t
        );
        ballX = 149;
        ballY = 289;
        ballZ = isBasket ? bounce : bounce * 0.55;
        ballSpin = t * 1.2;
      } else if (visibleCount === 1) {
        // 1 apuntado: ciclo completo de 5.6s (toques/botes -> tiro/chute -> gol/swish -> recoger -> volver)
        const cycle = 5.6;
        const u = (t % cycle) / cycle;

        if (!isBasket) {
          // FÚTBOL: toques (0..0.42) -> paso + chute (0.42..0.58) -> balón entra en portería derecha (0.52..0.72) -> trote a recoger (0.64..1.0)
          let px = 200;
          let py = 286;
          let facing: 1 | -1 = 1;
          let runPhase: number | undefined;
          let kickPhase = 0;

          if (u < 0.42) {
            const p = u / 0.42;
            const touchIdx = p * 3;
            const frac = touchIdx % 1;
            ballX = 208 + Math.sin(p * Math.PI * 2) * 3;
            ballY = 287;
            ballZ = Math.sin(frac * Math.PI) * 14;
            kickPhase = frac < 0.25 ? (0.25 - frac) * 2.5 : 0;
            ballSpin = t * 5;
          } else if (u < 0.56) {
            const p = (u - 0.42) / 0.14;
            px = 200 + p * 12;
            kickPhase = p;
            if (p < 0.55) {
              ballX = px + 9;
              ballY = 287;
              ballZ = (1 - p / 0.55) * 4;
            } else {
              const s = (p - 0.55) / 0.45;
              ballX = 221 + s * 42;
              ballY = 287 - s * 5;
              ballZ = Math.sin(s * Math.PI * 0.5) * 16;
              trailIntensity = 1;
              ballSpin = t * 18;
            }
          } else if (u < 0.76) {
            const p = (u - 0.56) / 0.2;
            px = 212 + p * 82;
            runPhase = t * 13;
            const s = Math.min(1, p * 1.45);
            ballX = 263 + s * 78;
            ballY = 282 - s * 4;
            ballZ = Math.max(0, Math.sin((0.5 + s * 0.5) * Math.PI) * 16);
            trailIntensity = s < 0.9 ? 1 : 0;
            if (s > 0.78 && s < 1) goalFlash = 1 - Math.abs(s - 0.89) / 0.12;
            ballSpin = t * (s < 1 ? 18 : 2);
          } else {
            const p = (u - 0.76) / 0.24;
            px = 294 - p * 94;
            facing = -1;
            runPhase = t * 11;
            ballX = px - 9;
            ballY = 286;
            ballZ = Math.abs(Math.sin(t * 9)) * 2.5;
            ballSpin = -t * 9;
          }

          drawAthlete(
            {
              x: px,
              y: py,
              facing,
              scale: 1.05,
              jerseyColor: accentMain,
              shortsColor: '#0f172a',
              runPhase,
              kickPhase,
              lean: runPhase ? 0.5 : kickPhase > 0.4 ? 0.4 : 0,
            },
            t
          );
        } else {
          // BASKET: botes (0..0.42) -> salto y tiro en suspensión (0.42..0.60) -> swish en aro derecho (0.50..0.76) -> rebote y vuelta (0.76..1.0)
          let px = 205;
          let py = 286;
          let jumpZ = 0;
          let facing: 1 | -1 = 1;
          let runPhase: number | undefined;
          let dribblePhase: number | undefined;
          let shootArm = 0;

          if (u < 0.42) {
            const p = u / 0.42;
            dribblePhase = p * 3;
            const frac = dribblePhase % 1;
            ballX = 214;
            ballY = 287;
            ballZ = Math.abs(Math.sin(frac * Math.PI)) * 13;
            ballSpin = t * 4;
          } else if (u < 0.62) {
            const p = (u - 0.42) / 0.2;
            px = 205 + p * 16;
            jumpZ = Math.sin(p * Math.PI) * 14;
            shootArm = Math.sin(Math.min(1, p * 1.4) * Math.PI * 0.5);
            if (p < 0.42) {
              ballX = px + 6;
              ballY = 286;
              ballZ = 18 + jumpZ;
            } else {
              const s = (p - 0.42) / 0.58;
              ballX = px + 6 + s * 44;
              ballY = 286 - s * 10;
              ballZ = 28 + Math.sin(s * Math.PI * 0.7) * 34;
              trailIntensity = 1;
              ballSpin = -t * 14;
            }
          } else if (u < 0.78) {
            const p = (u - 0.62) / 0.16;
            px = 221 + p * 82;
            runPhase = t * 12;
            const s = Math.min(1, p * 1.35);
            ballX = 265 + s * 63; // cae directo al aro derecho (x=328)
            ballY = 276 + s * 8;
            ballZ = Math.max(0, (1 - s) * 44 + (s < 0.65 ? Math.sin(s * Math.PI) * 18 : 0));
            trailIntensity = s < 0.75 ? 1 : 0;
            if (s > 0.55 && s < 0.85) goalFlash = 1 - Math.abs(s - 0.7) / 0.15;
            ballSpin = -t * 10;
          } else {
            const p = (u - 0.78) / 0.22;
            px = 303 - p * 98;
            facing = -1;
            runPhase = t * 11;
            ballX = px - 9;
            ballY = 286;
            ballZ = Math.abs(Math.sin(t * 10)) * 11;
            ballSpin = t * 6;
          }

          drawAthlete(
            {
              x: px,
              y: py,
              jumpZ,
              facing,
              scale: 1.05,
              jerseyColor: accentMain,
              shortsColor: '#0f172a',
              runPhase,
              dribblePhase,
              shootArm,
              lean: runPhase ? 0.45 : 0,
            },
            t
          );
        }
      } else if (visibleCount === 2) {
        // 2 apuntados: pases fluidos de lado a lado con parábola real
        const passCycle = 2.6;
        const raw = (t % passCycle) / passCycle;
        const goingRight = raw < 0.5;
        const p = goingRight ? raw * 2 : (raw - 0.5) * 2;
        const easeP = 0.5 - 0.5 * Math.cos(p * Math.PI);

        const leftX = 148;
        const rightX = 252;
        ballX = goingRight ? leftX + 10 + easeP * (rightX - leftX - 20) : rightX - 10 - easeP * (rightX - leftX - 20);
        ballY = 286;
        ballZ = Math.sin(p * Math.PI) * (isBasket ? 22 : 13);
        ballSpin = (goingRight ? 1 : -1) * t * 12;
        trailIntensity = Math.sin(p * Math.PI) > 0.35 ? 0.85 : 0;

        drawAthlete(
          {
            x: leftX,
            y: 286,
            facing: 1,
            scale: 1.04,
            jerseyColor: accentMain,
            shortsColor: '#0f172a',
            kickPhase: !isBasket && goingRight && p < 0.28 ? p / 0.28 : 0,
            shootArm: isBasket && goingRight && p < 0.3 ? Math.sin((p / 0.3) * Math.PI) * 0.7 : 0,
          },
          t
        );

        drawAthlete(
          {
            x: rightX,
            y: 286,
            facing: -1,
            scale: 1.04,
            jerseyColor: '#f8fafc',
            shortsColor: '#1e293b',
            kickPhase: !isBasket && !goingRight && p < 0.28 ? p / 0.28 : 0,
            shootArm: isBasket && !goingRight && p < 0.3 ? Math.sin((p / 0.3) * Math.PI) * 0.7 : 0,
          },
          t
        );
      } else {
        // 3 a 8 apuntados: rondo / corro vivo pasándose el balón entre jugadores
        const players = RONDO_SLOTS.slice(0, visibleCount);
        const passDur = 1.05;
        const stepIdx = Math.floor(t / passDur);
        const frac = (t % passDur) / passDur;
        const easeF = 0.5 - 0.5 * Math.cos(frac * Math.PI);

        // Secuencia determinista que cruza el rondo de forma natural
        const fromIdx = (stepIdx * 2 + Math.floor(stepIdx / players.length)) % players.length;
        const toIdx = ((stepIdx + 1) * 2 + Math.floor((stepIdx + 1) / players.length)) % players.length;
        const fromP = players[fromIdx];
        const toP = players[toIdx === fromIdx ? (fromIdx + 1) % players.length : toIdx];

        ballX = fromP.x + (toP.x - fromP.x) * easeF;
        ballY = fromP.y + (toP.y - fromP.y) * easeF;
        ballZ = Math.sin(frac * Math.PI) * (isBasket ? 18 : 9);
        ballSpin = t * 14;
        trailIntensity = Math.sin(frac * Math.PI) > 0.3 ? 0.75 : 0;

        // Ordenar por Y (pintor) para profundidad 3D realista
        const sorted = players
          .map((pl, idx) => ({ ...pl, idx }))
          .sort((a, b) => a.y - b.y);

        sorted.forEach((pl) => {
          const isPasser = pl.idx === fromIdx && frac < 0.32;
          const facing: 1 | -1 = ballX >= pl.x ? 1 : -1;
          drawAthlete(
            {
              x: pl.x,
              y: pl.y,
              facing,
              scale: pl.scale,
              jerseyColor: pl.team === 0 ? accentMain : '#f8fafc',
              shortsColor: pl.team === 0 ? '#0f172a' : '#1e293b',
              runPhase: t * 5.5 + pl.idx * 1.4,
              kickPhase: !isBasket && isPasser ? frac / 0.32 : 0,
              shootArm: isBasket && isPasser ? Math.sin((frac / 0.32) * Math.PI) * 0.6 : 0,
            },
            t
          );
        });
      }

      // Actualizar estela del balón
      if (trailIntensity > 0.1 && !reducedMotion) {
        trail.push({ x: ballX, y: ballY, z: ballZ + 3.6, alpha: trailIntensity });
        if (trail.length > 9) trail.shift();
      } else if (trail.length > 0) {
        trail.shift();
      }

      drawBall(ballX, ballY, ballZ, ballSpin, goalFlash);

      ctx.restore();

      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [sportMode, crowdCount, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 w-full h-full"
      aria-hidden="true"
    />
  );
};
