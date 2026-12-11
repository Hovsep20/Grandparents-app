import { createMockSttProvider } from './mock'
import { createOpenAiSttProvider } from './openai'
import type { SttProvider } from './types'

export type SttProviderName = 'mock' | 'openai'

export function createSttProvider(name: string, config: { apiKey?: string; model?: string; mockText?: string }): SttProvider {
  switch (name) {
    case 'mock':
      return createMockSttProvider(config.mockText)
    case 'openai':
      if (!config.apiKey) throw new Error('OPENAI_API_KEY is required when STT_PROVIDER=openai.')
      return createOpenAiSttProvider({ apiKey: config.apiKey, model: config.model || 'gpt-4o-transcribe' })
    default:
      throw new Error(`Unsupported STT_PROVIDER: ${name}`)
  }
}
