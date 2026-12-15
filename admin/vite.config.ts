import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// The built panel is served by FastAPI at /admin/.
export default defineConfig({
  base: '/admin/',
  plugins: [react(), tailwindcss()],
  build: { outDir: '../backend/app/static/admin', emptyOutDir: true },
  server: { port: 5174, proxy: { '/api': 'http://127.0.0.1:8000' } },
})
