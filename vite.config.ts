import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import filmInfo from './public/film/chapters.json' with { type: 'json' };

export default defineConfig({
  base: '/LATIN/',
  plugins: [react()],
  define: { __FILM_INFO__: JSON.stringify(filmInfo) },
  server: {
    host: '0.0.0.0',
    port: 3000,
  },
});
