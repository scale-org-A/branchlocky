import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'public',
    emptyOutDir: false,
  },
  server: {
    proxy: {
      '/upload': 'http://localhost:3000',
      '/obfuscate': 'http://localhost:3000',
      '/download': 'http://localhost:3000',
    },
  },
})
