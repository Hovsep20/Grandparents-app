import type { SttProvider, SttOptions, SttResult } from './types'

type OpenAiSttOptions = { apiKey: string; model: string; fetcher?: typeof fetch }

export function createOpenAiSttProvider({ apiKey, model, fetcher = fetch }: OpenAiSttOptions): SttProvider {
  return {
    async transcribe(audio: Uint8Array, options: SttOptions): Promise<SttResult> {
      const form = new FormData()
      form.append('model', model)
      form.append('file', new Blob([Uint8Array.from(audio)], { type: 'audio/wav' }), 'tatik-utterance.wav')
      const languages = options.languageHints.map(hint => hint.startsWith('hy') ? 'Eastern Armenian' : hint.startsWith('ru') ? 'Russian' : hint).join(' or ')
      form.append('prompt', `Transcribe ${languages} speech by older adults. Speech may mix Armenian and Russian; keep the words in the language spoken. Names and service terms: ${options.phraseHints?.join(', ') || 'Aram, electricity, gas, pension'}.`)
      const response = await fetcher('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}` },
        body: form,
        signal: AbortSignal.timeout(25000),
      })
      const payload = await response.json() as { text?: string; language?: string; error?: { message?: string } }
      if (!response.ok) throw new Error(payload.error?.message || 'Transcription provider failed.')
      return { text: payload.text?.trim() || '', language: payload.language || options.languageHints[0] || 'hy-AM', confidence: null }
    },
  }
}
