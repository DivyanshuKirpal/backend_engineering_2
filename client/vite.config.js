// Vite: the client's dev server and its build. From the repository root:
//   npm run dev       Vite on http://localhost:5173 and the API on 4000, together
//   npm run build     the client into client/dist, which the server then serves
//
// In development, Vite serves the source as native ES modules and reloads what
// changed; the proxy passes /api, /health and the socket on to the API, so the
// browser sees one origin, as in production, and the rt cookie stays first-party.

import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const api = 'http://localhost:4000';

// Vite hot-updates only the files it processes, and the stylesheets stay in
// public/ under their old URLs. So in development this tells the page which
// one changed, and main.jsx swaps that <link> for a fresh copy, without a reload.
const publicStylesheets = () => ({
  name: 'orichal-public-stylesheets',
  apply: 'serve',
  configureServer(server) {
    const slashes = (p) => p.replace(/\\/g, '/');
    server.watcher.on('change', (file) => {
      const path = slashes(relative(server.config.publicDir, file));
      if (!path.endsWith('.css') || path.startsWith('..')) return;
      server.ws.send({ type: 'custom', event: 'orichal:stylesheet', data: { path: `/${path}` } });
    });
  },
});

export default defineConfig({
  // client/, wherever Vite is started from
  root: fileURLToPath(new URL('.', import.meta.url)),
  // Served as they are, at the same URLs: /assets/…, /styles/…
  publicDir: 'public',
  plugins: [react(), publicStylesheets()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // Hashed bundle files under /bundle/, which the server lets browsers keep for a year
    assetsDir: 'bundle',
    // The start-up awaits at the top level of a module
    target: 'es2022',
    // A .map beside each bundle file, so DevTools on the live site opens the
    // original source files. The repository is public: they show nothing new
    sourcemap: true,
    rolldownOptions: {
      output: {
        // The admin layout, its navigation, the admin pages, their components
        // and presenters in one chunk of their own (F11). The router loads it
        // only after the admin guard has let the visitor in, so only an
        // admin's browser ever downloads it. Nothing outside the admin pages
        // may import these modules, or the chunk would load for everyone;
        // models/api/admin.api.js stays out, since the navbar uses it. The
        // group holds only these modules: what they import from the rest of the
        // app (React, the shared components) stays in the chunks everyone loads,
        // or the main bundle would end up importing the admin chunk.
        codeSplitting: {
          groups: [{
            name: 'admin',
            includeDependenciesRecursively: false,
            test: /[\\/]client[\\/]src[\\/](views[\\/](pages[\\/]admin|components[\\/]admin|components[\\/]charts[\\/]VolumeBarChart|components[\\/]navigation[\\/]Admin|layouts[\\/]AdminLayout)|presenters[\\/]admin[\\/])/,
          }],
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': api,
      '/health': api,
      '/socket.io': { target: api, ws: true },
    },
  },
});
