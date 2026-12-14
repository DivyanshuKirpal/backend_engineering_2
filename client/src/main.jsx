// The client's entry, which index.html loads and Vite bundles. Until React
// renders the shell here (F5), it starts the static phase's app unchanged.
import './app/main.js';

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
