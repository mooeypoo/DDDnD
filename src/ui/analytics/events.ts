/**
 * Everything that may be counted, and how it's cleaned. Nothing else can leave
 * the page. See docs/analytics.md.
 *
 * Names of scenarios and endings are first-party constants. A community pack's
 * text never gets here: its runs aren't counted at all.
 */
import { BASE_PACK_ID } from '@/domains/content/validation/pack_policy'
import { firstPartyPackKey } from '@/domains/content/services/pack_identity'

export const PROPERTY = 'dddnd.app'
export const HOST = 'dddnd.app'

const has = (object: object, key: string): boolean => Object.prototype.hasOwnProperty.call(object, key)

/** Routes that are counted, by name. Never the shared results, whose address holds a player's name, or a pack's table. */
const COUNTED_ROUTES: Record<string, string> = {
  welcome: '/',
  play: '/play',
  community: '/community',
  game: '/game',
  end: '/end',
}

export const countedAddress = (routeName: unknown): string | undefined =>
  typeof routeName === 'string' && has(COUNTED_ROUTES, routeName) ? `https://${HOST}${COUNTED_ROUTES[routeName]}` : undefined

const SCENARIOS = ['monolith_of_mild_despair', 'microservice_sprawl', 'compliance_gauntlet', 'startup_hypergrowth', 'merger_of_minor_chaos']
const ENDINGS = [
  'boundary_builder', 'budget_hawk', 'burnout_machine', 'firefighter', 'runaway_refactorer',
  'stakeholder_whisperer', 'system_stabilizer', 'the_diplomat', 'the_pragmatist', 'the_visionary',
]

/** Every event, and the only values that each detail may have. */
export const EVENTS: Record<string, Record<string, readonly string[]>> = {
  'Game Started': { scenario: SCENARIOS, start: ['new', 'again'] },
  'First Turn Completed': { scenario: SCENARIOS },
  'Midpoint Reached': { scenario: SCENARIOS },
  'Game Completed': { scenario: SCENARIOS, ending: ENDINGS },
  'Brand Link Visible': { place: ['footer', 'dungeon_master'] },
  'Brand Link Clicked': { place: ['footer', 'dungeon_master'] },
}
export type Details = Record<string, string>

/** True only for an event in the list, with exactly its details and only their listed values. */
export function isAllowed(name: string, details: Details = {}): boolean {
  if (!has(EVENTS, name)) return false
  const allowed = EVENTS[name]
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

/** What counting needs to know about a run. A small copy, so the run itself is never passed around. */
export interface RunProgress {
  packKey: string | undefined
  scenario: string
  turnsCompleted: number
  maxTurns: number
  complete: boolean
  ending: string | undefined
}

/**
 * What a player's turn reached. Compares before and after, so a reload in the
 * middle of a run never counts the same step twice.
 */
export function milestones(before: RunProgress, after: RunProgress): Array<[string, Details]> {
  if (after.packKey !== firstPartyPackKey(BASE_PACK_ID)) return []
  const { scenario } = after
  const reached = (turn: number) => before.turnsCompleted < turn && after.turnsCompleted >= turn
  const events: Array<[string, Details]> = []
  if (reached(1)) events.push(['First Turn Completed', { scenario }])
  if (reached(Math.ceil(after.maxTurns / 2))) events.push(['Midpoint Reached', { scenario }])
  if (after.complete && !before.complete) events.push(['Game Completed', { scenario, ending: after.ending ?? '' }])
  return events
}
