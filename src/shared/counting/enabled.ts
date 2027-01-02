/** Written by vite.config.ts and studio/vite.config.ts. Off unless the owner turns it on in Netlify (docs/analytics.md), and always off in tests. */
declare const __COUNT_VISITS__: boolean | undefined

export const countingEnabled: boolean = typeof __COUNT_VISITS__ !== 'undefined' && __COUNT_VISITS__ === true
