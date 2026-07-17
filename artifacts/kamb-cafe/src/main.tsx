import { createRoot } from 'react-dom/client';

import App from './App';

import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

// ── PWA Service Worker Registration ──────────────────────────────────────────
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/service-worker.js', { scope: '/' })
      .then((registration) => {
        // Check for updates every 60 seconds
        setInterval(() => registration.update(), 60_000);

        // When a new SW is waiting, activate it immediately on next navigation
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', () => {
            if (
              newWorker.state === 'installed' &&
              navigator.serviceWorker.controller
            ) {
              // New version available — the SW will activate on next page load
              console.info('[KAMB PWA] New version available — will activate on next visit.');
            }
          });
        });
      })
      .catch((err) => {
        console.warn('[KAMB PWA] Service worker registration failed:', err);
      });
  });
}

// ── Install prompt ("Add to Home Screen") ────────────────────────────────────
// Capture the beforeinstallprompt event so it can be triggered on demand.
// Stored globally so any component can access it if needed.
let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

window.addEventListener('beforeinstallprompt', (e) => {
  // Don't let the browser show the default mini-infobar immediately;
  // we'll trigger it at a better moment (e.g. after menu interaction).
  e.preventDefault();
  deferredInstallPrompt = e as BeforeInstallPromptEvent;

  // Auto-show the install prompt after 30 seconds if the user hasn't dismissed
  setTimeout(() => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then((choice) => {
        if (choice.outcome === 'accepted') {
          console.info('[KAMB PWA] User accepted the install prompt.');
        }
        deferredInstallPrompt = null;
      });
    }
  }, 30_000);
});

// Expose so components can trigger install on demand
(window as unknown as Record<string, unknown>).__kambInstallPrompt = () => {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    deferredInstallPrompt.userChoice.then(() => {
      deferredInstallPrompt = null;
    });
  }
};

window.addEventListener('appinstalled', () => {
  console.info('[KAMB PWA] App installed successfully.');
  deferredInstallPrompt = null;
});
