import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './app/router'
import { countingEnabled } from './shared/counting/enabled'
import { useGameStore } from './ui/stores/game_store'
import { isPreviewSession } from './ui/preview/preview_session'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')

// Only on the live game. Otherwise the rest isn't even downloaded, and the game never waits for it.
if (countingEnabled && window.location.hostname === 'dddnd.app' && !isPreviewSession()) {
  import('./ui/analytics/client').then(({ startCounting }) => startCounting(router, useGameStore())).catch(() => undefined)
}
