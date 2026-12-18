import { defineConfig } from 'vite';
import { resolve } from 'node:path';
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/MYTHBOUND/' : '/',
  build: { rollupOptions: { input: {
    game: resolve(import.meta.dirname,'index.html'),
    pilot: resolve(import.meta.dirname,'artlab.html'),
    legacy: resolve(import.meta.dirname,'legacy.html')
  } } }
}));
