// Offline support helpers (the worker itself is public/sw.js).
const PRIVATE_CACHES = ['sts-data-v1'];

// Called on logout and when a session ends: nobody else on this device may open the previous person's lectures offline.
export async function clearPrivateCaches() {
  try {
    if ('caches' in window) await Promise.all(PRIVATE_CACHES.map((name) => caches.delete(name)));
  } catch { /* cache not available */ }
}

export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
}
