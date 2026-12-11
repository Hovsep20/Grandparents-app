import { describe, expect, it, vi } from 'vitest'
import { cleanTranscript, trimSilence, wavToSamples } from '../../../server/src/voice/stt/local'
import { defaultSttProviderName } from '../../../server/src/voice/stt'
import { recognitionProblem, type BrowserRecognizer } from './recognizer'
import { bestTranscript } from './serverStt'

function wav(samples: number[], rate: number) {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)
  const write = (offset: number, text: string) => [...text].forEach((char, index) => view.setUint8(offset + index, char.charCodeAt(0)))
  write(0, 'RIFF'); view.setUint32(4, 36 + samples.length * 2, true); write(8, 'WAVE'); write(12, 'fmt ')
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); write(36, 'data'); view.setUint32(40, samples.length * 2, true)
  samples.forEach((sample, index) => view.setInt16(44 + index * 2, sample, true))
  return new Uint8Array(buffer)
}

const browser = (text: string): BrowserRecognizer => ({ available: true, finish: async () => text, stop: vi.fn(), error: () => undefined })

describe('free local speech recognition', () => {
  it('reads 16 kHz WAV as-is and resamples other rates to 16 kHz', () => {
    expect(Array.from(wavToSamples(wav([16384, -16384], 16000)))).toEqual([0.5, -0.5])
    expect(wavToSamples(wav(new Array(320).fill(0), 32000)).length).toBe(160)
  })

  it('refuses files that are not WAV', () => {
    expect(() => wavToSamples(new Uint8Array(60))).toThrow()
  })

  it('cuts long silence around the speech', () => {
    const samples = new Float32Array(16000 * 4)
    samples.fill(0.2, 16000 * 2, 16000 * 2 + 3200)
    const trimmed = trimSilence(samples)
    expect(trimmed.length).toBeLessThan(16000)
    expect(trimmed.length).toBeGreaterThanOrEqual(3200)
  })

  it('removes marks inside words, ellipses and leading dashes', () => {
    expect(cleanTranscript('- Գրի՛ր Արամին…')).toBe('Գրիր Արամին')
  })

  it('uses the free recognizer when there is no OpenAI key', () => {
    expect(defaultSttProviderName({})).toBe('local')
    expect(defaultSttProviderName({ STT_PROVIDER: 'openai', OPENAI_API_KEY: '' })).toBe('local')
    expect(defaultSttProviderName({ OPENAI_API_KEY: 'key' })).toBe('openai')
    expect(defaultSttProviderName({ STT_PROVIDER: 'mock' })).toBe('mock')
  })
})

describe('choosing the recognised words', () => {
  it('trusts OpenAI over the browser', async () => {
    const recognizer = browser('browser words')
    expect(await bestTranscript({ text: 'cloud words', local: false }, recognizer)).toBe('cloud words')
    expect(recognizer.stop).toHaveBeenCalled()
  })

  it('prefers the browser over the free recognizer when the browser heard something', async () => {
    expect(await bestTranscript({ text: 'local words', local: true }, browser('browser words'))).toBe('browser words')
  })

  it('uses the free recognizer when the browser recognition fails', async () => {
    expect(await bestTranscript({ text: 'local words', local: true }, browser(''))).toBe('local words')
  })
})

describe('microphone messages', () => {
  it('does not blame the microphone when the recording worked', () => {
    expect(recognitionProblem('not-allowed', 'hy', true)).toContain('Խոսափողն աշխատում է')
    expect(recognitionProblem('not-allowed', 'hy')).toContain('Թույլատրեք')
  })
})

describe('quiet voice message', () => {
  it('names the microphone in use instead of blaming browser permission', async () => {
    const { quietProblem } = await import('./recognizer')
    const message = quietProblem('hy', 'iPhone Microphone')
    expect(message).toContain('iPhone Microphone')
    expect(message).not.toContain('Թույլատրեք')
  })
})
