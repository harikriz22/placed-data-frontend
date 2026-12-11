import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The proxy sends API and photo requests to Django, so no CORS setup is needed.
// changeOrigin: false keeps Host = localhost:5173 so Django's CSRF origin check passes for logins.
const django = { target: 'http://127.0.0.1:8000', changeOrigin: false }

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': django,
      '/media': django,
    },
  },
})
