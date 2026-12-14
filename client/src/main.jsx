// The client's entry, which index.html loads and Vite bundles (F4, F5).
// It restores the session (the refresh cookie, then the user), waits for the
// first page's module, and only then renders: index.html's loading screen
// stays until React replaces it with the whole page. No <StrictMode>: a
// presenter starts loading and subscribing when it's made, and StrictMode's
// double render and double effects would make each one twice in development.

import { createRoot } from 'react-dom/client';
import { restoreSession } from './presenters/shared/session.presenter.js';
import { App } from './app/App.jsx';
import { router } from './app/router.jsx';

addEventListener('unhandledrejection', (e) => console.error('[orichal]', e.reason));

/** Resolves once the router has loaded what the first address needs. */
function routerReady() {
  return new Promise((resolve) => {
    if (router.state.initialized) return resolve();
    const stop = router.subscribe((state) => {
      if (!state.initialized) return;
      stop();
      resolve();
    });
  });
}

await Promise.all([restoreSession(), routerReady()]);
createRoot(document.getElementById('app')).render(<App />);

// Development only (the build leaves it out): when a stylesheet in public/
// changes, vite.config.js names it, and its <link> gets a fresh copy beside it;
// the old one goes once the new one has loaded, so the edit shows without a
// reload and without a moment unstyled.
if (import.meta.hot) {
  import.meta.hot.on('orichal:stylesheet', ({ path }) => {
    for (const link of document.querySelectorAll('link[rel="stylesheet"]')) {
      if (new URL(link.href).pathname !== path) continue;
      const fresh = link.cloneNode();
      fresh.href = `${path}?t=${Date.now()}`;
      fresh.addEventListener('load', () => link.remove(), { once: true });
      link.after(fresh);
    }
  });
}
