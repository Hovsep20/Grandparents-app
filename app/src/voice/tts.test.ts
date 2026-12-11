import { describe, expect, it } from 'vitest'
import { buildSpeechSsml } from '../../../server/src/voice/tts'

describe('Azure voice request formatting', () => {
  it('selects the Eastern Armenian neural voice and slow pace', () => {
    expect(buildSpeechSsml('Բարև', 'hy', 'female', 'slow'))
      .toContain('xml:lang="hy-AM"><voice name="hy-AM-AnahitNeural"><prosody rate="-15%">Բարև')
  })

  it('supports Russian and normal pace while escaping XML input', () => {
    const ssml = buildSpeechSsml('<code & password>', 'ru', 'male', 'normal')
    expect(ssml).toContain('xml:lang="ru-RU"><voice name="ru-RU-DmitryNeural"><prosody rate="0%">')
    expect(ssml).toContain('&lt;code &amp; password&gt;')
    expect(ssml).not.toContain('<code')
  })
})
