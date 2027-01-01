import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, open: true },
  // The staff panels load later and use react-dom directly; bundling it up front stops the dev server
  // reloading the page the first time a panel opens.
  optimizeDeps: { include: ['react-dom'] },
  // Firebase (Firestore + Auth) is one lazy chunk loaded after the page paints.
  build: { chunkSizeWarningLimit: 800 },
});
