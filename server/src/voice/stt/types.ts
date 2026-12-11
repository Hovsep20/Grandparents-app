export type SttOptions = { languageHints: string[]; phraseHints?: string[] }
export type SttResult = { text: string; language: string; confidence: number | null }

export interface SttProvider {
  transcribe(audio: Uint8Array, options: SttOptions): Promise<SttResult>
}
