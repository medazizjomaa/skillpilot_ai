import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Flask AI service (port 5000): /api/ask, /api/rate, /api/linkedin
      '/api/ask': { target: 'http://localhost:5000', changeOrigin: true },
      '/api/rate': { target: 'http://localhost:5000', changeOrigin: true },
      '/api/linkedin': { target: 'http://localhost:5000', changeOrigin: true },
      '/api/quiz': { target: 'http://localhost:5000', changeOrigin: true },
      // Node.js backend (port 3000): everything else under /api
      '/api': { target: 'http://localhost:3000', changeOrigin: true },
    }
  }
})

