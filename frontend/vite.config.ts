import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { openGraphPlugin } from './og-plugin.ts'

// The backend runs on :3000 (backend/.env PORT); the E2E suite points this at its own server.
const apiTarget = process.env.API_PROXY_TARGET ?? 'http://localhost:3000'
// `cloudflared tunnel` gives the demo a public URL on this domain.
const allowedHosts = ['.trycloudflare.com']

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), tailwindcss(), openGraphPlugin(apiTarget)],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    allowedHosts,
    // Proxying keeps dev same-origin, so no CORS setup.
    proxy: {
      '/api': apiTarget,
    },
  },
  // The proxy setting above also applies to `vite preview`.
  preview: { allowedHosts },
})
