import type { BrowserRecognizer } from './recognizer'

type ServerResult = { text: string; local: boolean }

/** Sends a recording to this computer's server (free Armenian recognizer, or OpenAI when a key is set). */
export async function transcribeOnServer(wav: Blob, language: 'hy' | 'ru'): Promise<ServerResult> {
  try {
    const result = await fetch('/api/stt', { method: 'POST', headers: { 'Content-Type': 'audio/wav', 'X-Tatik-Language': language }, body: wav })
    if (!result.ok) return { text: '', local: false }
    const payload = await result.json() as { text?: string; provider?: string }
    return { text: payload.text?.trim() || '', local: payload.provider === 'local' }
  } catch {
    return { text: '', local: false }
  }
}

/**
 * Picks the words to use. OpenAI is the most accurate, so its text wins. The free local recognizer
 * is used when the browser's recognition heard nothing or is blocked (it is usually the less accurate of the two).
 */
export async function bestTranscript(server: ServerResult, browser: BrowserRecognizer | undefined, latestBrowserText = '') {
  if (server.text && !server.local) {
    browser?.stop()
    return server.text
  }
  const browserText = ((await browser?.finish()) ?? '').trim() || latestBrowserText.trim()
  return browserText || server.text
}
