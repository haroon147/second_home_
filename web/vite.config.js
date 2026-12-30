import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, open: true },
  // Firebase (Firestore + Storage + Auth) is one lazy chunk loaded after the page paints.
  build: { chunkSizeWarningLimit: 800 },
});
