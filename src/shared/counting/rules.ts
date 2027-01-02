/**
 * What the game and the Studio share about counting visits: how a message is
 * checked before it's sent. Each app has its own list of events. See docs/analytics.md.
 */

/** Plausible's name for the game and the Studio together. To see one of them, filter by Hostname. */
export const PROPERTY = 'dddnd.app'

/** Every event, and the only values that each detail may have. */
export type EventList = Record<string, Record<string, readonly string[]>>
export type Details = Record<string, string>

export const has = (object: object, key: string): boolean => Object.prototype.hasOwnProperty.call(object, key)

/** True only for an event in the list, with exactly its details and only their listed values. */
export function allows(events: EventList, name: string, details: Details = {}): boolean {
  if (!has(events, name)) return false
  const allowed = events[name]
  const keys = Object.keys(details)
  return keys.length === Object.keys(allowed).length && keys.every((key) => has(allowed, key) && allowed[key].includes(details[key]))
}

// The sites that are worth telling apart. Like the list in moriel.tech's repo, analytics/events.ts.
const SOURCES = [
  'moriel.tech', 'blog.moriel.tech', 'rtl.wtf', 'ltr.wtf', 'github.com', 'youtube.com', 'linkedin.com', 'bsky.app', 'notacult.social',
  'mastodon.social', 'x.com', 't.co', 'facebook.com', 'instagram.com', 'reddit.com', 'news.ycombinator.com', 'lobste.rs', 'dev.to',
  'google.com', 'bing.com', 'duckduckgo.com', 'ecosia.org', 'kagi.com', 'chatgpt.com', 'claude.ai', 'perplexity.ai',
]

/** Where a visit came from: one of the well-known sites above, without the exact page. Anything else isn't reported. */
export function approvedSource(referrer: string): string | null {
  let host: string
  try {
    host = new URL(referrer).hostname.replace(/^(www|m|l|lm|out|old)\./, '')
  } catch {
    return null
  }
  if (/^google\.(com?\.)?[a-z]{2}$/.test(host)) host = 'google.com'
  return SOURCES.includes(host) ? `https://${host}/` : null
}
