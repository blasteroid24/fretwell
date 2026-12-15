import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Every {{shop.x}} in the HTML is filled from src/shop.json at build time.
const shop = () => ({
  name: 'shop-details',
  transformIndexHtml: {
    order: 'pre',
    handler(html) {
      const data = JSON.parse(readFileSync(resolve(import.meta.dirname, 'src/shop.json'), 'utf8'))
      return html.replace(/\{\{shop\.(\w+)\}\}/g, (m, k) => data[k] ?? m)
    },
  },
})

export default defineConfig({
  base: './',
  plugins: [shop()],
  build: {
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      input: {
        home: resolve(import.meta.dirname, 'index.html'),
        anatomy: resolve(import.meta.dirname, 'know-your-guitar.html'),
      },
    },
  },
})
