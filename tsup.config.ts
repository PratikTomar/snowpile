import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { defineConfig } from 'tsup';

export default defineConfig([
  {
    entry: {
      index: 'src/index.ts',
      react: 'src/react/index.tsx',
      ui: 'src/ui/index.ts',
      elements: 'src/ui/elements.ts',
    },
    format: ['esm', 'cjs'],
    dts: false,
    clean: true,
    treeshake: true,
    minify: true,
    sourcemap: false,
    target: 'es2020',
    external: ['react', 'react/jsx-runtime'],
    // ui.css is generated from the same style objects the JS injects.
    async onSuccess() {
      const mod = await import(`${pathToFileURL(resolve('dist/ui.js')).href}?t=${Date.now()}`);
      writeFileSync('dist/ui.css', `/* snowpile winter UI */\n${mod.cssText()}`);
    },
  },
  {
    // Own build so CommonJS `require('snowpile/tailwind')` returns the plugin itself.
    entry: { tailwind: 'src/ui/tailwind.ts' },
    format: ['esm', 'cjs'],
    cjsInterop: true,
    minify: true,
    target: 'es2020',
  },
  {
    entry: { 'snowpile.global': 'src/global.ts' },
    format: ['iife'],
    globalName: 'Snowpile',
    minify: true,
    target: 'es2019',
    outExtension: () => ({ js: '.js' }),
  },
  {
    entry: { 'snowpile-ui.global': 'src/ui/global.ts' },
    format: ['iife'],
    globalName: 'SnowpileUI',
    minify: true,
    target: 'es2019',
    outExtension: () => ({ js: '.js' }),
  },
  {
    entry: { cli: 'src/cli-entry.ts' },
    format: ['esm'],
    platform: 'node',
    target: 'node18',
    minify: false,
    banner: { js: '#!/usr/bin/env node' },
  },
]);
