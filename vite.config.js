import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: '/',
  plugins: [vue()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    port: 3003, // in the API's local CORS list (back/config/cors.js)
    proxy: { '/api': { target: 'http://127.0.0.1:3001', changeOrigin: true } },
  },
})
