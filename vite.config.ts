import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Konfigurasi sengaja dibuat minimal: tanpa plugin tambahan supaya build cepat
// dan bundle kecil (kriteria kinerja web).
export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    sourcemap: false,
  },
});
