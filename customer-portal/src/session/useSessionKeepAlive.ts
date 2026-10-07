// Keeps the Power Pages session cookie alive while the user is active.
// SPA navigation never hits the server, so SlidingExpiration would otherwise lapse mid-use.
import { useEffect } from 'react';
import { fetchAntiForgeryToken } from './session';

const SESSION_EXPIRE_MS = 24 * 60 * 60 * 1000; // Power Pages default ExpireTimeSpan
const INTERVAL_MS = Math.min(SESSION_EXPIRE_MS / 3, 15 * 60 * 1000);
const IDLE_TIMEOUT_MS = Math.min(SESSION_EXPIRE_MS * 0.9, 30 * 60 * 1000);
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;

export function useSessionKeepAlive(signedIn: boolean, onSessionExpired: () => void) {
  useEffect(() => {
    if (!signedIn || import.meta.env.DEV) return;

    let lastActivity = Date.now();
    const markActive = () => {
      lastActivity = Date.now();
    };
    ACTIVITY_EVENTS.forEach((type) => window.addEventListener(type, markActive, { passive: true }));

    const timer = window.setInterval(async () => {
      if (document.visibilityState === 'hidden') return;
      if (Date.now() - lastActivity > IDLE_TIMEOUT_MS) return; // let an idle session expire
      try {
        await fetchAntiForgeryToken();
        if (!window.Microsoft?.Dynamic365?.Portal?.User?.contactId) onSessionExpired();
      } catch {
        onSessionExpired();
      }
    }, INTERVAL_MS);

    return () => {
      window.clearInterval(timer);
      ACTIVITY_EVENTS.forEach((type) => window.removeEventListener(type, markActive));
    };
  }, [signedIn, onSessionExpired]);
}
