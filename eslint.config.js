// ESLint's flat config: the recommended rules over every .js and .mjs file,
// with the globals of the place each file runs. `npm run lint` runs it.

import js from '@eslint/js';
import globals from 'globals';

export default [
  {
    // Not our source: other people's code, and files that tools write
    ignores: [
      'node_modules/',
      'client/assets/vendor/', // the vendored Socket.IO client and QR encoder
      'client/dist/', // the client's build, from F4
      '.screenshots/',
      '.boards/',
      'test-results/',
      'study/', // the viva study guide and its local working files
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.js', '**/*.mjs'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    rules: {
      // `const { symbol, ...rest } = t` drops a field on purpose: the names beside a rest element may go unused
      'no-unused-vars': ['error', { ignoreRestSiblings: true }],
    },
  },
  {
    // The client runs in the browser
    files: ['client/**/*.js'],
    languageOptions: { globals: globals.browser },
  },
  {
    // The server, the tooling and this file run in Node
    files: ['server/**/*.js', 'scripts/**/*.mjs', 'eslint.config.js'],
    languageOptions: { globals: globals.node },
  },
  {
    // Run by mongosh inside the mongo container (F3), which provides these as a plain script
    files: ['infra/mongo/**/*.js'],
    languageOptions: { sourceType: 'script', globals: { rs: 'readonly', db: 'readonly', print: 'readonly', quit: 'readonly' } },
  },
  {
    // These drive a browser with Playwright: the functions they pass to
    // page.evaluate() and page.waitForFunction() run in the page
    files: ['scripts/checks/**/*.mjs', 'scripts/screenshots.mjs', 'scripts/compare.mjs', 'scripts/markup.mjs'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
];
