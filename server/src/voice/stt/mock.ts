import type { SttProvider } from './types'

export function createMockSttProvider(text = 'Ժամը քանի՞սն է'): SttProvider {
  return {
    async transcribe() {
      return { text, language: 'hy-AM', confidence: 1 }
    },
  }
}
