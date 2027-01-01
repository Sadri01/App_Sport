import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Chemins relatifs : l'application marche aussi bien sur GitHub Pages (/App_Sport/) qu'à la racine d'un domaine.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react()],
  build: mode === 'demo' ? { outDir: 'dist-demo', assetsInlineLimit: 10_000_000 } : {},
  test: { include: ['tests/**/*.test.ts'] },
}));
