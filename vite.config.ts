import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  build: {
    outDir: process.env.SSR_BUILD ? 'dist/ssr' : 'dist/client',
    rolldownOptions: {
      input: [
        'src/main.ts',
      ],
      output: {
        assetFileNames: '[name][extname]',
        entryFileNames: '[name].js',
      },
    },
  },
  ssr: process.env.SSR_BUILD ? { target: 'node', noExternal: true } : undefined,
  plugins: [
    vue({
      features: {
        customElement: true,
      },
    })
  ],
})
