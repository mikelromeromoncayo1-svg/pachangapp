import type { UserProfile } from '../types';
import { getReliabilityTier, type ReliabilityTierId } from './tiers';

const SHIELD_PATHS: Record<ReliabilityTierId, string> = {
  spark: 'shields/iron.png',
  ember: 'shields/bronze.png',
  fire: 'shields/silver.png',
  purple_fire: 'shields/gold.png',
  blue_fire: 'shields/platinum.png',
  cosmic: 'shields/obsidian.png',
  lightning: 'shields/diamond.png',
};

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Genera una Carta Coleccionable PNG (720x960) estilo EA FC con el Escudo 3D,
 * foto de perfil, puntos, partidos y racha semanal, lista para compartir en WhatsApp / Stories.
 */
export async function sharePlayerCard(user: UserProfile): Promise<'shared' | 'downloaded' | 'error'> {
  try {
    const W = 720;
    const H = 960;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 'error';

    const tier = getReliabilityTier(user.reliabilityScore);
    const totalPlayed = Object.values(user.courtStats).reduce((a, b) => a + b, 0);
    const streak = user.weeklyStreak || 0;
    const base = import.meta.env.BASE_URL || './';

    const [bgImg, shieldImg, avatarImg] = await Promise.all([
      loadImage(`${base}cards/tier_bg.jpg`),
      loadImage(`${base}${SHIELD_PATHS[tier.id]}`),
      user.avatarUrl && user.avatarUrl.length > 4 ? loadImage(user.avatarUrl) : Promise.resolve(null),
    ]);

    // 1. Fondo metálico forjado
    ctx.fillStyle = '#07090d';
    ctx.fillRect(0, 0, W, H);
    if (bgImg) {
      ctx.drawImage(bgImg, 0, 0, W, H);
    }

    // 2. Tinte metálico del rango + viñeta elegante
    ctx.save();
    ctx.globalCompositeOperation = 'color';
    ctx.fillStyle = tier.textColor;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    const gradOverlay = ctx.createRadialGradient(W * 0.5, H * 0.34, 40, W * 0.5, H * 0.5, H * 0.7);
    gradOverlay.addColorStop(0, 'rgba(0,0,0,0.12)');
    gradOverlay.addColorStop(1, 'rgba(5,7,11,0.78)');
    ctx.fillStyle = gradOverlay;
    ctx.fillRect(0, 0, W, H);

    // 3. Cabecera de marca
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.fillText('PACHANGAPP · PAMPLONA', W / 2, 92);

    // 4. Escudo 3D grande centrado con aura luminosa
    const shieldCenterY = 290;
    const aura = ctx.createRadialGradient(W / 2, shieldCenterY, 20, W / 2, shieldCenterY, 190);
    aura.addColorStop(0, tier.glowRgba);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(W / 2, shieldCenterY, 190, 0, Math.PI * 2);
    ctx.fill();

    if (shieldImg) {
      ctx.drawImage(shieldImg, W / 2 - 135, shieldCenterY - 135, 270, 270);
    }

    // 5. Avatar circular + Nick
    const avatarY = 505;
    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2, avatarY, 64, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = '#18181b';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = tier.textColor;
    ctx.stroke();
    ctx.clip();

    if (avatarImg) {
      ctx.drawImage(avatarImg, W / 2 - 64, avatarY - 64, 128, 128);
    } else {
      ctx.font = '64px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(user.avatarUrl || '⚡', W / 2, avatarY + 4);
    }
    ctx.restore();

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillText(user.nick.toUpperCase(), W / 2, 628);

    // 6. Tres cajas de estadísticas (Fiabilidad / Partidos / Racha)
    const stats = [
      { label: 'FIABILIDAD', value: `${user.reliabilityScore}`, unit: 'PTS', color: tier.textColor },
      { label: 'PARTIDOS', value: `${totalPlayed}`, unit: 'GPS', color: '#38bdf8' },
      { label: 'RACHA', value: `${streak}`, unit: streak === 1 ? 'SEM' : 'SEMS', color: '#fb923c' },
    ];

    const boxW = 190;
    const boxH = 148;
    const gap = 22;
    const startX = (W - (boxW * 3 + gap * 2)) / 2;
    const boxY = 678;

    stats.forEach((st, i) => {
      const bx = startX + i * (boxW + gap);
      ctx.fillStyle = 'rgba(9, 11, 16, 0.84)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, boxY, boxW, boxH, 24);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.font = '800 16px system-ui, sans-serif';
      ctx.fillText(st.label, bx + boxW / 2, boxY + 38);

      ctx.fillStyle = st.color;
      ctx.font = '900 50px system-ui, sans-serif';
      ctx.fillText(st.value, bx + boxW / 2, boxY + 98);

      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '800 15px system-ui, sans-serif';
      ctx.fillText(st.unit, bx + boxW / 2, boxY + 128);
    });

    // 7. Pie con URL
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText('pachangapp · Street Fútbol & Basket', W / 2, 886);

    // Exportar a Blob y compartir (o descargar)
    const blob: Blob | null = await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png', 0.95)
    );
    if (!blob) return 'error';

    const file = new File([blob], `pachangapp-${user.nick.toLowerCase()}.png`, {
      type: 'image/png',
    });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: `Carta PachangAPP · ${user.nick}`,
        text: `¡Mira mi carta en PachangAPP! ${user.reliabilityScore} PTS y ${totalPlayed} partidos confirmados.`,
      });
      return 'shared';
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pachangapp-${user.nick.toLowerCase()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return 'downloaded';
  } catch {
    return 'error';
  }
}
