import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import nearFiles from './vite.nearFiles';
import { fileURLToPath, URL } from 'node:url';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), nearFiles()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2020',
    // Split the heavy 3D stack into its own chunk so the initial JS stays lean
    // (§21: initial JS < 300KB gz, 3D lazy after the overture).
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          r3f: ['@react-three/fiber', '@react-three/drei', '@react-three/postprocessing', 'postprocessing'],
        },
      },
    },
  },
});
