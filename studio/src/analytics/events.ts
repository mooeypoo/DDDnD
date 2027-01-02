/**
 * Everything that may be counted in the Studio. Nothing else can leave the
 * page. See docs/analytics.md. Never anything from a draft except its kind,
 * and no draft's id: names of packs and their content belong to the author.
 */
import { allows, type Details, type EventList } from '@/shared/counting/rules'
import EXAMPLES from '../../examples/examples.json'

export const HOST = 'studio.dddnd.app'

/** The Studio's pages are after the # (App.vue). These are the ones that are counted, and the address that's sent instead. */
const PAGES: Record<string, string> = {
  '': '/',
  '#/': '/',
  '#/packs': '/packs',
  '#/new': '/new',
  '#/new-topic': '/new',
  '#/guided': '/new',
  '#/new-from-example': '/new',
}

export function countedAddress(hash: string): string | undefined {
  const page = new Map(Object.entries(PAGES)).get(hash)
    // Which draft it is stays here.
    ?? hash.match(/^#(\/draft|\/guided)\/[\w-]+$/)?.[1]
    ?? EXAMPLES.map(({ folder }) => `/example/${folder}`).find((example) => hash === `#${example}`)
  return page && `https://${HOST}${page}`
}

export const EVENTS: EventList = {
  'Pack Started': { kind: ['retelling', 'new_topic'], how: ['guided', 'scenario', 'scratch', 'example', 'import'] },
  'Pack Exported': { format: ['pack_file', 'zip'] },
}

export const isAllowed = (name: string, details: Details = {}): boolean => allows(EVENTS, name, details)
