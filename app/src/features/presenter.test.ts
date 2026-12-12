import { describe, expect, it } from 'vitest'
import { presenterScenarioCount } from './PresenterView'

describe('presenter scenarios', () => {
  it('provides five walkthroughs (care, medicine, scam, document, payment) in both supported UI languages', () => {
    expect(presenterScenarioCount('hy')).toBe(5)
    expect(presenterScenarioCount('ru')).toBe(5)
  })
})
