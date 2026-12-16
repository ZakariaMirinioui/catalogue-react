import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Configuration de Vite + configuration de Vitest (tests)
export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    environmentOptions: {
      jsdom: {
        url: 'http://localhost/',
      },
    },
    setupFiles: './src/setupTests.js',
    // Les tests de l'API (Jest) ne doivent pas être ramassés par Vitest.
    include: ['src/**/*.{test,spec}.{js,jsx,ts,tsx}'],
  },
})
