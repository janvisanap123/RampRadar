import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite configuration for RampRadar frontend.
// All backend API requests will use VITE_API_BASE_URL (no AI keys ever live here).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: false,
  },
});
