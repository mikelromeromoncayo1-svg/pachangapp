import { loadPreferences } from './preferences';

/**
 * Micro-vibración háptica segura para dispositivos compatibles (Android Chrome/PWA).
 * En navegadores sin soporte (iOS Safari / escritorio) no hace nada y nunca lanza error.
 */
export function triggerHaptic(kind: 'tick' | 'tap' | 'success' = 'tick'): void {
  try {
    if (!loadPreferences().hapticsEnabled) {
      return;
    }
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
      return;
    }
    if (kind === 'tick') {
      navigator.vibrate(10);
    } else if (kind === 'tap') {
      navigator.vibrate(14);
    } else if (kind === 'success') {
      navigator.vibrate([18, 40, 28]);
    }
  } catch {
    // Ignorar silenciosamente si el navegador bloquea vibración
  }
}
