import { describe, expect, it } from 'vitest'
import { presenterScenarioCount } from './PresenterView'

describe('presenter scenarios', () => {
  it('provides four walkthroughs in both supported UI languages', () => {
    expect(presenterScenarioCount('hy')).toBe(4)
    expect(presenterScenarioCount('ru')).toBe(4)
  })
})
