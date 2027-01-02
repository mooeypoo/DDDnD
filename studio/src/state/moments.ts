/**
 * Two moments in an author's work that something else may want to know about.
 * The Studio's state tells them, and doesn't know who listens.
 */
import type { DraftKind } from '@/domains/authoring'

export type Moment =
  | { what: 'started'; kind: DraftKind; how: 'guided' | 'scenario' | 'scratch' | 'example' | 'import' }
  | { what: 'exported'; format: 'pack_file' | 'zip' }

const listeners = new Set<(moment: Moment) => void>()

export function onMoment(listener: (moment: Moment) => void): void {
  listeners.add(listener)
}

export function tell(moment: Moment): void {
  listeners.forEach((listener) => listener(moment))
}
