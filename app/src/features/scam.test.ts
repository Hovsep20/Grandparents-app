import { describe, expect, it } from 'vitest'
import { assessScam } from '../../../shared/scam/rules'
import { getScamSamples } from '../../../shared/scam/samples'

describe('Scam Shield sample messages', () => {
  it.each((['hy', 'ru'] as const).flatMap(language => getScamSamples(language).map(sample => [`${language}:${sample.id}`, sample] as const)))('classifies localized sample %s correctly', (_id, sample) => {
    expect(assessScam(sample).suspicious).toBe(sample.scam)
  })

  it('raises the warning threshold for a secret-code request', () => {
    const result = assessScam({ text: 'Ասեք SMS կոդը հիմա։' })
    expect(result.suspicious).toBe(true)
    expect(result.signals).toContain('secret-code')
  })
})
