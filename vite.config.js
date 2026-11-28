import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Rutes relatives: funciona a GitHub Pages (/coordinadora-plantilles/) i obrint-lo des de qualsevol subcarpeta.
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    target: 'es2022',
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, 'index.html'),
        riso: resolve(import.meta.dirname, 'prova-riso.html'),
        proves: resolve(import.meta.dirname, 'proves.html'),
        guia: resolve(import.meta.dirname, 'guia.html'),
      },
    },
  },
  worker: { format: 'es' },
  // onnxruntime-web (dins de @imgly/background-removal) porta els seus .wasm: no els pre-empaquetem
  optimizeDeps: { exclude: ['@imgly/background-removal', 'onnxruntime-web'] },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
});
