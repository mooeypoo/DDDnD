import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { EXAMPLE_PACKS, examplePackKey } from '@/ui/community/example_packs'
import { approvedSource, communityPack, countedAddress, EVENTS, isAllowed, milestones, type RunProgress } from '@/ui/analytics/events'

const SECRET = 'canary-7f3a'
const run = (changes: Partial<RunProgress>): RunProgress => ({
  packKey: 'dddnd:base', scenario: 'microservice_sprawl', turnsCompleted: 0, maxTurns: 9, complete: false, ending: undefined, ...changes,
})

describe('what may be counted (docs/analytics.md)', () => {
  it('knows every scenario and ending that ships with the game', () => {
    const manifest = JSON.parse(readFileSync('content/manifest.json', 'utf8')) as { scenarios: { id: string }[] }
    expect([...EVENTS['Game Started'].scenario].sort()).toEqual(manifest.scenarios.map(({ id }) => id).sort())
    const endings = new Set(readdirSync('content/outcome-archetypes').filter((file) => file.endsWith('.json')).map((file) => file.replace(/-v\d+\.json$/, '')))
    expect([...EVENTS['Game Completed'].ending].sort()).toEqual([...endings].sort())
  })

  it('knows every tutorial that ships with the game', () => {
    const manifest = JSON.parse(readFileSync('content/tutorial/manifest.json', 'utf8')) as { tutorials: { id: string }[] }
    for (const name of ['Tutorial Started', 'Tutorial Completed']) expect([...EVENTS[name].tutorial].sort()).toEqual(manifest.tutorials.map(({ id }) => id).sort())
  })

  it('allows only listed events, with exactly their listed details', () => {
    expect(isAllowed('Game Started', { scenario: 'microservice_sprawl', start: 'new' })).toBe(true)
    expect(isAllowed('Game Started', { scenario: SECRET, start: 'new' })).toBe(false)
    expect(isAllowed('Game Started', { scenario: 'microservice_sprawl', start: 'new', name: SECRET })).toBe(false)
    expect(isAllowed('Game Started', { scenario: 'microservice_sprawl' })).toBe(false)
    expect(isAllowed(SECRET)).toBe(false)
    expect(isAllowed('toString')).toBe(false)
  })

  it('never counts shared results, pack tables, previews or the privacy page', () => {
    expect(countedAddress('welcome')).toBe('https://dddnd.app/')
    for (const name of ['share', 'community-pack', 'preview', 'privacy', 'constructor', undefined]) expect(countedAddress(name)).toBeUndefined()
  })

  it('reports well-known sources without the page, and no others', () => {
    expect(approvedSource(`https://rtl.wtf/play/?x=${SECRET}`)).toBe('https://rtl.wtf/')
    for (const odd of ['', `https://${SECRET}.example/`, 'https://rtl.wtf.evil.example/', 'https://dddnd.app/share?d=x']) expect(approvedSource(odd)).toBeNull()
  })

  it('counts each step of a run once', () => {
    const names = (before: Partial<RunProgress>, after: Partial<RunProgress>) => milestones(run(before), run(after)).map(([name]) => name)
    expect(names({}, { turnsCompleted: 1 })).toEqual(['First Turn Completed'])
    expect(names({ turnsCompleted: 1 }, { turnsCompleted: 2 })).toEqual([])
    expect(names({ turnsCompleted: 4 }, { turnsCompleted: 5 })).toEqual(['Midpoint Reached'])
    expect(names({ turnsCompleted: 8 }, { turnsCompleted: 9, complete: true, ending: 'firefighter' })).toEqual(['Game Completed'])
  })

  it('names a community pack only if it\'s one of our own examples', () => {
    for (const example of EXAMPLE_PACKS) {
      const pack = communityPack(examplePackKey(example)!)!
      expect(example.manifestUrl).toContain(`/packs/${pack}/`)
      expect(isAllowed('Community Game Started', { pack })).toBe(true)
    }
    for (const key of [`github:${SECRET}/dddnd-packs/packs/gilded_ledger`, 'file:sha256:gilded_ledger', 'constructor']) expect(communityPack(key)).toBe('other')
    for (const key of ['dddnd:base', 'dddnd:tutorial', undefined]) expect(communityPack(key)).toBeUndefined()
    expect(isAllowed('Community Game Started', { pack: SECRET })).toBe(false)
  })

  it('counts the end of a tutorial, and not its steps', () => {
    const tutorial = { packKey: 'dddnd:tutorial', scenario: 'tutorial_basics', maxTurns: 3 }
    expect(milestones(run(tutorial), run({ ...tutorial, turnsCompleted: 2 }))).toEqual([])
    expect(milestones(run({ ...tutorial, turnsCompleted: 2 }), run({ ...tutorial, turnsCompleted: 3, complete: true }))).toEqual([['Tutorial Completed', { tutorial: 'tutorial_basics' }]])
  })

  it('counts no steps of a game in a community pack', () => {
    for (const packKey of ['github:someone/packs/pack', undefined]) {
      expect(milestones(run({ packKey }), run({ packKey, turnsCompleted: 9, complete: true }))).toEqual([])
    }
  })
})
