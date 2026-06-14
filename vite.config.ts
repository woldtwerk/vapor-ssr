import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  build: {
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
  plugins: [
    vue({
      features: {
        customElement: true,
      },
    })
  ],
})
