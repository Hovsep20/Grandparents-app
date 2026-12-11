import { describe, expect, it } from 'vitest'
import { createMockSttProvider } from '../../../server/src/voice/stt/mock'
import { createOpenAiSttProvider } from '../../../server/src/voice/stt/openai'
import { chooseTranscript } from './recognizer'
import { fixedPhraseId, fixedVoicePhrases } from '../../../shared/strings/voice-phrases'
import { characterErrorCount, wordErrorCount } from '../../../server/src/voice/stt/metrics'

describe('STT provider adapters', () => {
  it('returns a deterministic Armenian transcript from the mock adapter', async () => {
    const provider = createMockSttProvider('Օգնություն')
    await expect(provider.transcribe(new Uint8Array([1, 2]), { languageHints: ['hy-AM', 'ru-RU'] }))
      .resolves.toEqual({ text: 'Օգնություն', language: 'hy-AM', confidence: 1 })
  })

  it('calculates WER by words and CER by Armenian characters', () => {
    expect(wordErrorCount('Կարդա նամակս', 'Կարդա նամակս')).toEqual({ errors: 0, words: 2 })
    expect(wordErrorCount('Կարդա նամակս', 'Կարդա թուղթը')).toEqual({ errors: 1, words: 2 })
    expect(characterErrorCount('բարև', 'բարև')).toEqual({ errors: 0, characters: 4 })
  })

  it('uses cloud transcription first and browser speech as the fallback', () => {
    expect(chooseTranscript('  Զանգիր Արամին ', 'Call Aram')).toBe('Զանգիր Արամին')
    expect(chooseTranscript('', ' Позвони Араму ')).toBe('Позвони Араму')
    expect(chooseTranscript('', '')).toBe('')
  })

  it('maps fixed safety phrases for offline pre-generation', () => {
    expect(fixedPhraseId('hy', fixedVoicePhrases.hy.scamCode)).toBe('scamCode')
    expect(fixedPhraseId('ru', fixedVoicePhrases.ru.calmMode)).toBe('calmMode')
    expect(fixedPhraseId('hy', 'dynamic Qwen reply')).toBeUndefined()
  })

  it('sends Armenian and Russian hints through the server-side adapter without forcing one language', async () => {
    let request: RequestInit | undefined
    const provider = createOpenAiSttProvider({
      apiKey: 'test-key', model: 'gpt-4o-transcribe',
      fetcher: async (_input, init) => {
        request = init
        return new Response(JSON.stringify({ text: 'Զանգիր Արամին', language: 'hy' }), {
          status: 200, headers: { 'Content-Type': 'application/json' },
        })
      },
    })
    const result = await provider.transcribe(new Uint8Array([1, 2, 3]), {
      languageHints: ['hy-AM', 'ru-RU'], phraseHints: ['Արամ', 'թոշակ'],
    })
    expect(result).toEqual({ text: 'Զանգիր Արամին', language: 'hy', confidence: null })
    expect((request?.headers as Record<string, string>).Authorization).toBe('Bearer test-key')
    const prompt = String((request?.body as FormData).get('prompt'))
    expect((request?.body as FormData).get('language')).toBeNull()
    expect(prompt).toContain('Eastern Armenian or Russian')
    expect(prompt).toContain('Արամ, թոշակ')
  })
})
