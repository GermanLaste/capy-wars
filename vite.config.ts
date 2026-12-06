import { defineConfig } from 'vite'
export default defineConfig({
  publicDir: 'assets/generated',
  build: { rollupOptions: { input: { overlay: 'overlay/index.html', admin: 'admin/index.html' } } }
})
