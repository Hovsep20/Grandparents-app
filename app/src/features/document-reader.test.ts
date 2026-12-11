import { describe, expect, it } from 'vitest'
import { documentSamples, getOcrLanguages } from './DocumentReader'

describe('document reader OCR setup', () => {
  it('ships two review samples for Armenian, Russian, and English', () => {
    expect(Object.values(documentSamples).map(items => items.length)).toEqual([2, 2, 2])
  })

  it('requests the selected script plus English', () => {
    expect(getOcrLanguages('hy')).toEqual(['hy-AM', 'en-US'])
    expect(getOcrLanguages('ru')).toEqual(['ru-RU', 'en-US'])
  })
})
