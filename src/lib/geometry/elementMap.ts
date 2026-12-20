import type { Element } from '@/types'

export type ElementMap = ReadonlyMap<string, Element>

export const toMap = (elements: Element[]): ElementMap => new Map(elements.map((e) => [e.id, e]))
