/**
 * DDDnD Pack Studio ("The Forge") entry point (ADR 0005, docs/PACK_STUDIO.md).
 */

import { createApp } from 'vue'

import { countingEnabled } from '@/shared/counting/enabled'
import App from '@studio/App.vue'
import '@studio/styles/studio.css'

createApp(App).mount('#app')

// Only on the live Studio. Otherwise the rest isn't even downloaded, and the Studio never waits for it (docs/analytics.md).
if (countingEnabled && window.location.hostname === 'studio.dddnd.app') {
  import('@studio/analytics/client').then(({ startCounting }) => startCounting()).catch(() => undefined)
}
