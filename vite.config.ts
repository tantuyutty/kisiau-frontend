import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'
import ui from '@nuxt/ui/vite'
import { fieldTheme } from './src/styles/field.ts'
import { SelectUi } from './src/styles/select.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    tailwindcss(),
    ui({
      ui: {
        colors: {
          neutral: 'neutral',
        },
        button: {
          compoundVariants: [
            { class: { base: 'rounded-lg' } },
            {
              color: 'neutral',
              variant: ['outline', 'subtle'],
              class: { base: 'ring-default focus-visible:ring-default' },
            },
          ],
        },
        input: fieldTheme,
        inputTime: fieldTheme,
        textarea: fieldTheme,
        select: { compoundVariants: [{ class: SelectUi }] },
      },
    }),
  ],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/sanctum': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
