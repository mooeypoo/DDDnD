import { init, track, type PlausibleRequestPayload } from '@plausible-analytics/tracker'
import { approvedSource, PROPERTY, type Details } from '@/shared/counting/rules'
import { onMoment } from '@studio/state/moments'
import { countedAddress, isAllowed } from './events'

/** Listens from the outside: the address, and the state's moments. The screens don't know about it. */
export function startCounting(): void {
  let address: string | undefined

  init({
    domain: PROPERTY,
    autoCapturePageviews: false,
    bindToWindow: false,
    logging: false,
    // The last check: builds the message again from approved parts only. Engagement messages skip this step,
    // but they repeat the address of the last page view that passed it.
    transformRequest: ({ n, d, v, p }: PlausibleRequestPayload) => {
      const details = p as Details | undefined
      if (!address || (n === 'pageview' ? details : !isAllowed(n, details))) return null
      const clean = { n, u: address, d, v, r: approvedSource(document.referrer) } as PlausibleRequestPayload
      if (details) clean.p = details
      return clean
    },
  })

  function open(): void {
    const next = countedAddress(window.location.hash)
    if (next && next === address) return
    address = next
    // For a page that isn't counted this sends nothing, and stops the clock of the page before it.
    track('pageview', {})
  }
  window.addEventListener('hashchange', open)
  open()

  function count(name: string, props: Details): void {
    if (address && isAllowed(name, props)) track(name, { props })
  }
  onMoment((moment) => {
    if (moment.what === 'started') count('Pack Started', { kind: moment.kind, how: moment.how })
    else count('Pack Exported', { format: moment.format })
  })
}
