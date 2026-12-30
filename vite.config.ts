import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Rutas relativas: funciona igual en GitHub Pages (/closet-naye/) y en Firebase Hosting (/).
  base: './',
  plugins: [react()],
})
