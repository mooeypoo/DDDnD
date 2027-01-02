import { describe, expect, it, vi } from 'vitest'
import { EXAMPLE_PACKS } from '@studio/content/example_packs'
import { countedAddress, isAllowed } from '@studio/analytics/events'
import { onMoment, tell } from '@studio/state/moments'

const SECRET = 'canary-7f3a'

describe('what may be counted in the Studio (docs/analytics.md)', () => {
  it('counts pages without saying which draft is open', () => {
    expect(countedAddress('')).toBe('https://studio.dddnd.app/')
    expect(countedAddress('#/packs')).toBe('https://studio.dddnd.app/packs')
    expect(countedAddress('#/new-topic')).toBe('https://studio.dddnd.app/new')
    expect(countedAddress(`#/draft/${SECRET}`)).toBe('https://studio.dddnd.app/draft')
    expect(countedAddress(`#/guided/${SECRET}`)).toBe('https://studio.dddnd.app/guided')
  })

  it('counts the Studio\'s own examples, and nothing else', () => {
    for (const { folder } of EXAMPLE_PACKS) expect(countedAddress(`#/example/${folder}`)).toBe(`https://studio.dddnd.app/example/${folder}`)
    for (const hash of [`#/example/${SECRET}`, '#/privacy', `#${SECRET}`, 'constructor', '#/draft/a/b']) expect(countedAddress(hash)).toBeUndefined()
  })

  it('allows only listed events, with exactly their listed details', () => {
    expect(isAllowed('Pack Started', { kind: 'retelling', how: 'guided' })).toBe(true)
    expect(isAllowed('Pack Exported', { format: 'zip' })).toBe(true)
    for (const [name, details] of [['Pack Started', {}], ['Pack Started', { kind: 'retelling', how: SECRET }], ['Pack Exported', { format: 'zip', name: SECRET }], ['Game Started', {}], ['toString', {}]] as const) {
      expect(isAllowed(name, details)).toBe(false)
    }
  })

  it('hears about a moment once', () => {
    const listener = vi.fn()
    onMoment(listener)
    tell({ what: 'exported', format: 'zip' })
    expect(listener.mock.calls).toEqual([[{ what: 'exported', format: 'zip' }]])
  })
})
