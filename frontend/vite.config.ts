/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    // Split stable libraries into their own files so a code change does not invalidate their cache.
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return undefined
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react-vendor'
          if (/node_modules\/(react-router|react-router-dom|@remix-run)\//.test(id)) return 'router'
          if (/node_modules\/(@tanstack)\//.test(id)) return 'query'
          if (/node_modules\/(react-hook-form|@hookform|zod)\//.test(id)) return 'forms'
          if (/node_modules\/(date-fns)\//.test(id)) return 'date'
          if (/node_modules\/(recharts|d3-|victory-vendor|recharts-scale|decimal\.js-light)/.test(id)) return 'charts'
          return undefined
        },
      },
    },
  },
  test: { environment: 'jsdom', globals: true, setupFiles: './src/test/setup.ts', css: false, testTimeout: 15000 },
})
