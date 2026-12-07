import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

const allowedHosts = process.env.ODE_PREVIEW_HOST ? [process.env.ODE_PREVIEW_HOST] : []

export default defineConfig({
  plugins: [react(), tailwind()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          math: ['katex'],
          'problem-data': ['./src/data/scalar.json', './src/data/systems.json'],
        },
      },
    },
  },
  server: { port: 3000, strictPort: true, allowedHosts },
  preview: { port: 3000, strictPort: true, allowedHosts },
})
