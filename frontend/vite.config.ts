import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Same layout as production (Vercel): /api and /admin go to the FastAPI backend.
// Locally this lets you open the panel at http://localhost:5173/admin too.
const backend = 'http://127.0.0.1:8000'

export default defineConfig({
  // Absolute paths so assets also load on the 404 page at any depth (e.g. /a/b/c).
  base: '/',
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      // 404.html: Vercel shows it (with status 404) for every address that does not exist.
      input: { main: 'index.html', notfound: '404.html' },
    },
  },
  server: { proxy: { '/api': backend, '/admin': backend } },
  preview: { proxy: { '/api': backend, '/admin': backend } },
})
