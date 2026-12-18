import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// base: './' permite publicar em qualquer subpasta (ex.: GitHub Pages).
// `npm run build:single` gera um único HTML que abre com duplo clique.
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  base: './',
  build: mode === 'single' ? { outDir: 'dist-single' } : {},
}))
