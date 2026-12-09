import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // L'API Express tourne sur le port 5000 : /api est relayé vers elle.
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
});
