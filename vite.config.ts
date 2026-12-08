import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/api/ocpi': {
        target: 'https://api.vdyut.in/ocpi/2.2.1',
        changeOrigin: true,
        rewrite: (reqPath) => reqPath.replace(/^\/api\/ocpi/, ''),
      },
    },
  },
})
