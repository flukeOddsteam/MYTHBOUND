import { defineConfig } from 'vite';
import { resolve } from 'node:path';
export default defineConfig({
  build: { rollupOptions: { input: {
    pilot: resolve(import.meta.dirname,'index.html'),
    legacy: resolve(import.meta.dirname,'legacy.html')
  } } }
});
