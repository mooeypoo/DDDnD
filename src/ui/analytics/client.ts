import { init, track, type PlausibleRequestPayload } from '@plausible-analytics/tracker'
import { nextTick, watch } from 'vue'
import type { Router } from 'vue-router'
import { BASE_PACK_ID } from '@/domains/content/validation/pack_policy'
import { firstPartyPackKey } from '@/domains/content/services/pack_identity'
import type { RunSetupOptions, useGameStore } from '@/ui/stores/game_store'
import { approvedSource, communityPack, countedAddress, isAllowed, milestones, PROPERTY, TUTORIAL_KEY, type Details, type RunProgress } from './events'
import { whenSeen } from './seen'

const BRAND_LINK = 'a[href^="https://moriel.tech"]'
/** Where links to moriel.tech are. */
const PLACES: Record<string, string> = { results: '.made-by', footer: '.site-footer', dungeon_master: '.dungeon-modal' }

/** Listens from the outside: the router's pages, and the store's actions. The game doesn't know about it. */
export function startCounting(router: Router, store: ReturnType<typeof useGameStore>): void {
  let address: string | undefined
  let stopWatching: Array<() => void> = []
  let hasPlayed = false
  const seen = new Set<string>()

  init({
    domain: PROPERTY,
    autoCapturePageviews: false,
    bindToWindow: false,
    logging: false,
    // The last check: builds the message again from approved parts only. Engagement messages skip this step,
    // but they repeat the address of the last page view that passed it.
    transformRequest: ({ n, d, v, p }: PlausibleRequestPayload) => {
      const details = p as Details | undefined
      // A pack's own table isn't counted, because its address says which pack it is. So its games count as started in the bazaar.
      const from = n === 'Community Game Started' ? countedAddress('community') : address
      if (!from || (n === 'pageview' ? details : !isAllowed(n, details))) return null
      const clean = { n, u: from, d, v, r: approvedSource(document.referrer) } as PlausibleRequestPayload
      if (details) clean.p = details
      if (n === 'Brand Link Visible') clean.i = false
      return clean
    },
  })

  function count(name: string, props: Details): void {
    if (address && isAllowed(name, props)) track(name, { props })
  }

  /** Only the places in front: a window covers the page behind it. */
  function watchBrandLinks(...places: string[]): void {
    stopWatching.forEach((stop) => stop())
    stopWatching = places.map((place) => whenSeen(document.querySelectorAll(`${PLACES[place]} ${BRAND_LINK}`), () => {
      if (!seen.has(place)) count('Brand Link Visible', { place })
      seen.add(place)
    }))
  }

  async function open(routeName: unknown): Promise<void> {
    const next = countedAddress(routeName)
    if (next && next === address) return
    address = next
    seen.clear()
    // For a page that isn't counted this sends nothing, and stops the clock of the page before it.
    track('pageview', {})
    await nextTick()
    watchBrandLinks('results', 'footer')
  }
  router.afterEach((to) => void open(to.name))
  void router.isReady().then(() => open(router.currentRoute.value.name))

  watch(() => store.isDungeonMasterModalOpen, async (isOpen) => {
    await nextTick()
    if (isOpen) watchBrandLinks('dungeon_master')
    else watchBrandLinks('results', 'footer')
  })

  function onClick(event: MouseEvent): void {
    if (event.button > 1 || !(event.target instanceof Element)) return
    const link = event.target.closest(BRAND_LINK)
    const place = Object.keys(PLACES).find((name) => link?.closest(PLACES[name]))
    if (place) count('Brand Link Clicked', { place })
  }
  document.addEventListener('click', onClick, true)
  document.addEventListener('auxclick', onClick, true)

  function progress(): RunProgress {
    const run = store.gameState
    return {
      packKey: run?.meta.content_pack?.key,
      scenario: run?.scenario_ref.id ?? '',
      turnsCompleted: run?.run_analytics.turns_completed ?? 0,
      maxTurns: run?.progress.max_turns ?? 0,
      complete: store.isRunComplete,
      ending: store.runOutcome?.archetype ?? undefined,
    }
  }
  store.$onAction(({ name, args, after }) => {
    if (name === 'start_new_run') {
      const options = args[0] as RunSetupOptions
      after(() => {
        if (options.pack_key === TUTORIAL_KEY) count('Tutorial Started', { tutorial: options.scenario_id })
        // A community pack can have tutorials too. Those aren't counted.
        if (options.is_tutorial) return
        const pack = communityPack(options.pack_key)
        if (pack) track('Community Game Started', { props: { pack } })
        if (options.pack_key !== firstPartyPackKey(BASE_PACK_ID)) return
        // "Again" is only known until the page closes. Nothing is stored.
        count('Game Started', { scenario: options.scenario_id, start: hasPlayed ? 'again' : 'new' })
        hasPlayed = true
      })
    }
    if (name === 'play_turn' || name === 'consult_archives') {
      const before = progress()
      after(() => milestones(before, progress()).forEach(([event, details]) => count(event, details)))
    }
  })
}
