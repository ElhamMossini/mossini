import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Same layout as production (Vercel): /api and /admin go to the FastAPI backend.
// Locally this lets you open the panel at http://localhost:5173/admin too.
const backend = 'http://127.0.0.1:8000'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: { proxy: { '/api': backend, '/admin': backend } },
  preview: { proxy: { '/api': backend, '/admin': backend } },
})
