export const CURRENT_APP_VERSION: string =
  typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : 'dev';

let swRegistration: ServiceWorkerRegistration | null = null;

/** Registra el Service Worker en producción para habilitar actualizaciones sin desinstalar */
export function registerAppServiceWorker(onUpdateFound?: () => void): void {
  if (!import.meta.env.PROD || typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        swRegistration = reg;
        if (reg.waiting) {
          onUpdateFound?.();
        }
        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              onUpdateFound?.();
            }
          });
        });
      })
      .catch(() => {
        // Silencioso si el navegador bloquea SW (ej. modo privado)
      });
  });
}

/** Comprueba en red si existe una compilación más nueva publicada */
export async function checkForAppUpdate(): Promise<boolean> {
  if (!import.meta.env.PROD || typeof window === 'undefined') {
    return false;
  }

  try {
    if (swRegistration) {
      swRegistration.update().catch(() => {});
    }
    const res = await fetch(`./version.json?t=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { version?: string };
    if (data.version && data.version !== CURRENT_APP_VERSION) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/** Limpia cachés viejas del SW y recarga la app instalada a la nueva versión */
export async function applyAppUpdate(): Promise<void> {
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      for (const reg of regs) {
        if (reg.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
        await reg.update().catch(() => {});
      }
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch {
    // Continuar con la recarga igualmente
  }

  const url = new URL(window.location.href);
  url.searchParams.set('u', String(Date.now()));
  window.location.replace(url.toString());
}
