import type { ThreadSide } from './calculate'

export function isInternalClass(threadClass: string): boolean {
  return /^[123]B$/.test(threadClass) || threadClass === '6H' || threadClass === '5H' || threadClass === '4H' || threadClass === '6G'
}

export function isMoldCoreGrind(side: ThreadSide, shrinkOn: boolean, threadClass: string): boolean {
  return side === 'internal' && shrinkOn && isInternalClass(threadClass)
}

export function inspectionCallout(options: {
  side: ThreadSide
  threadClass: string
  shrinkOn: boolean
}): { kind: 'mow' | 'optical' | 'mold-core'; text: string } {
  if (isMoldCoreGrind(options.side, options.shrinkOn, options.threadClass)) {
    return {
      kind: 'mold-core',
      text: 'Molded thread core — 3-wire MOW active',
    }
  }
  if (options.side === 'internal' && isInternalClass(options.threadClass) && !options.shrinkOn) {
    return {
      kind: 'optical',
      text: 'INSPECTION: OPTICAL COMPARATOR / THREAD PLUG GAGE',
    }
  }
  return { kind: 'mow', text: '3-wire measurement over wires' }
}

export function profileMode(side: ThreadSide, shrinkOn: boolean, threadClass: string): 'external' | 'internal' | 'mold-core' {
  if (isMoldCoreGrind(side, shrinkOn, threadClass)) return 'mold-core'
  return side
}
