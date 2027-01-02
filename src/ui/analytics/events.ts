/**
 * Everything that may be counted, and how it's cleaned. Nothing else can leave
 * the page. See docs/analytics.md.
 *
 * Names of scenarios and endings are first-party constants. A community pack's
 * text never gets here. Only that a game with one started is counted, and which
 * pack only if it's one of our own examples.
 */
import { BASE_PACK_ID } from '@/domains/content/validation/pack_policy'
import { firstPartyPackKey, isFirstPartyPackKey } from '@/domains/content/services/pack_identity'
import { allows, has, type Details, type EventList } from '@/shared/counting/rules'

export { approvedSource, PROPERTY } from '@/shared/counting/rules'
export const HOST = 'dddnd.app'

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

/** The pack of the game's own tutorials. */
export const TUTORIAL_KEY = firstPartyPackKey('tutorial')

const SCENARIOS = ['monolith_of_mild_despair', 'microservice_sprawl', 'compliance_gauntlet', 'startup_hypergrowth', 'merger_of_minor_chaos']
const TUTORIALS = ['tutorial_basics', 'tutorial_systems_under_pressure']
const ENDINGS = [
  'boundary_builder', 'budget_hawk', 'burnout_machine', 'firefighter', 'runaway_refactorer',
  'stakeholder_whisperer', 'system_stabilizer', 'the_diplomat', 'the_pragmatist', 'the_visionary',
]

/** Our own example packs (src/ui/community/example_packs.ts), by where they're published, which another pack can't claim. */
const EXAMPLES: Record<string, string> = {
  'github:mooeypoo/dddnd-packs/packs/gilded_ledger': 'gilded_ledger',
  'github:mooeypoo/dddnd-packs/packs/sre_on_call': 'sre_on_call',
}

/** What may be said about a community pack: which of our examples it is, or only that it's another one. */
export function communityPack(packKey: string | undefined): string | undefined {
  if (!packKey || isFirstPartyPackKey(packKey)) return undefined
  return has(EXAMPLES, packKey) ? EXAMPLES[packKey] : 'other'
}

/** Every event, and the only values that each detail may have. */
export const EVENTS: EventList = {
  'Game Started': { scenario: SCENARIOS, start: ['new', 'again'] },
  'First Turn Completed': { scenario: SCENARIOS },
  'Midpoint Reached': { scenario: SCENARIOS },
  'Game Completed': { scenario: SCENARIOS, ending: ENDINGS },
  'Tutorial Started': { tutorial: TUTORIALS },
  'Tutorial Completed': { tutorial: TUTORIALS },
  'Community Game Started': { pack: [...Object.values(EXAMPLES), 'other'] },
  'Brand Link Visible': { place: ['results', 'footer', 'dungeon_master'] },
  'Brand Link Clicked': { place: ['results', 'footer', 'dungeon_master'] },
}
export type { Details }

/** True only for an event in the list, with exactly its details and only their listed values. */
export const isAllowed = (name: string, details: Details = {}): boolean => allows(EVENTS, name, details)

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
  const { scenario } = after
  const finished = after.complete && !before.complete
  if (after.packKey === TUTORIAL_KEY) return finished ? [['Tutorial Completed', { tutorial: scenario }]] : []
  if (after.packKey !== firstPartyPackKey(BASE_PACK_ID)) return []
  const reached = (turn: number) => before.turnsCompleted < turn && after.turnsCompleted >= turn
  const events: Array<[string, Details]> = []
  if (reached(1)) events.push(['First Turn Completed', { scenario }])
  if (reached(Math.ceil(after.maxTurns / 2))) events.push(['Midpoint Reached', { scenario }])
  if (finished) events.push(['Game Completed', { scenario, ending: after.ending ?? '' }])
  return events
}
