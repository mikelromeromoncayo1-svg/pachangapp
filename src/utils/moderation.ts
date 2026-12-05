const BLOCKED_URL_PATTERNS = [
  'porn',
  'xxx',
  'nsfw',
  'hentai',
  'xvideos',
  'xnxx',
  'pornhub',
  'onlyfans',
  'redtube',
  'youporn',
  'chaturbate',
  'brazzers',
  'nude',
  'nudes',
  'boobs',
  'naked',
  'erotic',
  'sex',
];

/**
 * Valida que una URL de avatar (si no es un emoji corto ni dataURL) no contenga términos o dominios +18.
 */
export function isSafeAvatarUrl(input: string): boolean {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length <= 4) return true; // emoji o vacío
  if (trimmed.startsWith('data:image/')) return true;

  const lower = trimmed.toLowerCase();
  if (!lower.startsWith('http://') && !lower.startsWith('https://')) {
    return false;
  }
  return !BLOCKED_URL_PATTERNS.some((word) => lower.includes(word));
}

/**
 * Comprobación local conservadora sobre el canvas recortado (YCbCr) para bloquear
 * imágenes con exposición extrema de piel sin afectar a selfies o fotos deportivas normales.
 */
export function checkCanvasForExplicitContent(
  canvas: HTMLCanvasElement
): { safe: boolean; reason?: string } {
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) return { safe: true };

    const size = 64;
    const sample = document.createElement('canvas');
    sample.width = size;
    sample.height = size;
    const sCtx = sample.getContext('2d');
    if (!sCtx) return { safe: true };
    sCtx.drawImage(canvas, 0, 0, size, size);

    const { data } = sCtx.getImageData(0, 0, size, size);
    const center = size / 2;
    const radiusSq = (size * 0.45) ** 2;

    let totalInCircle = 0;
    let skinPixels = 0;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - center;
        const dy = y - center;
        if (dx * dx + dy * dy > radiusSq) continue;

        const idx = (y * size + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];

        totalInCircle++;

        // Conversión a YCbCr para detección de tonos de piel
        const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
        const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;

        if (cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173 && r > 80 && g > 40 && b > 20) {
          skinPixels++;
        }
      }
    }

    if (totalInCircle === 0) return { safe: true };

    const skinRatio = skinPixels / totalInCircle;
    // Umbral muy conservador (>82% piel dentro del círculo) para evitar falsos positivos en caras
    if (skinRatio > 0.82) {
      return {
        safe: false,
        reason:
          'Esta imagen ha sido bloqueada por el filtro de seguridad (+18 / contenido explícito). Usa una foto de perfil apropiada.',
      };
    }

    return { safe: true };
  } catch {
    return { safe: true };
  }
}
