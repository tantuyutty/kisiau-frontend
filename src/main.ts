import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ui from '@nuxt/ui/vue-plugin'

import App from './App.vue'
import router from './router'

import './styles/globals.css'

// Migrate the old dashboard preference before Nuxt UI reads its global preference.
try {
  const storage = window.localStorage
  const previousTheme = storage.getItem('kisiau-dashboard-theme')

  if (previousTheme !== null) {
    const themeKey = 'vueuse-color-scheme'
    if (
      (previousTheme === 'auto' || previousTheme === 'light' || previousTheme === 'dark') &&
      storage.getItem(themeKey) === null
    ) {
      storage.setItem(themeKey, previousTheme)
    }
    storage.removeItem('kisiau-dashboard-theme')
  }
} catch (error) {
  if (!(error instanceof DOMException)) throw error
  // Storage may be unavailable; the theme can still follow the system.
}

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(ui)

app.mount('#app')
