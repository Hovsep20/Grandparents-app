import { createMockSttProvider } from './mock'
import { createOpenAiSttProvider } from './openai'
import { createLocalSttProvider } from './local'
import type { SttProvider } from './types'

export type SttProviderName = 'mock' | 'openai' | 'local'

/** Without an OpenAI key the free offline Armenian recognizer is used. */
export function defaultSttProviderName(env: Record<string, string | undefined>) {
  const chosen = env.STT_PROVIDER || 'openai'
  return chosen === 'openai' && !env.OPENAI_API_KEY ? 'local' : chosen
}

export function createSttProvider(name: string, config: { apiKey?: string; model?: string; mockText?: string }): SttProvider {
  switch (name) {
    case 'mock':
      return createMockSttProvider(config.mockText)
    case 'local':
      return createLocalSttProvider()
    case 'openai':
      if (!config.apiKey) throw new Error('OPENAI_API_KEY is required when STT_PROVIDER=openai.')
      return createOpenAiSttProvider({ apiKey: config.apiKey, model: config.model || 'gpt-4o-transcribe' })
    default:
      throw new Error(`Unsupported STT_PROVIDER: ${name}`)
  }
}
