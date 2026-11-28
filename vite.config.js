import { defineConfig } from 'vite';

// Rutes relatives: funciona a GitHub Pages (/coordinadora-plantilles/) i obrint-lo des de qualsevol subcarpeta.
export default defineConfig({
  base: './',
  build: { outDir: 'dist', target: 'es2020' },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
});
