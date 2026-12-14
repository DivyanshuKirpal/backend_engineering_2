// Copies the self-hosted fonts out of node_modules into client/public/assets/fonts.
// The copies are committed, and Vite serves public/ as it is, at the same URLs
// (/assets/fonts/…). Run this again only to update them. The QR encoder and the
// Socket.IO client used to be copied here too; since F4 the client imports them
// from their npm packages and Vite bundles them.
//
// Usage: npm run vendor

import { copyFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const modules = join(root, 'node_modules');
const fontsDir = join(root, 'client', 'public', 'assets', 'fonts');

const fonts = [
  ['@fontsource/barlow-semi-condensed', 'barlow-semi-condensed', [400, 500, 600, 700]],
  ['@fontsource/azeret-mono', 'azeret-mono', [400, 500, 600]],
];

mkdirSync(fontsDir, { recursive: true });
for (const [pkg, family, weights] of fonts) {
  for (const weight of weights) {
    const file = `${family}-latin-${weight}-normal.woff2`;
    copyFileSync(join(modules, pkg, 'files', file), join(fontsDir, file));
    console.log(`fonts/${file}`);
  }
}
