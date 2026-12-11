/** Device (browser) voices. Chrome loads them a moment after the page opens, so we wait for them. */

type VoiceLike = { lang: string; name: string; localService?: boolean }

/** Picks the best device voice for Armenian or Russian; prefers voices that work offline. */
export function pickDeviceVoice<T extends VoiceLike>(voices: T[], language: 'hy' | 'ru'): T | undefined {
  const matching = voices.filter(voice => voice.lang.toLowerCase().replace('_', '-').startsWith(language))
  return matching.find(voice => voice.localService) ?? matching[0]
}

export function loadDeviceVoices(timeoutMs = 1500): Promise<SpeechSynthesisVoice[]> {
  const synth = typeof window === 'undefined' ? undefined : window.speechSynthesis
  if (!synth) return Promise.resolve([])
  const now = synth.getVoices()
  if (now.length) return Promise.resolve(now)
  return new Promise(resolve => {
    const done = () => { synth.removeEventListener('voiceschanged', done); window.clearTimeout(timer); resolve(synth.getVoices()) }
    const timer = window.setTimeout(done, timeoutMs)
    synth.addEventListener('voiceschanged', done)
  })
}

export async function speakOnDevice(text: string, language: 'hy' | 'ru', speed: 'slow' | 'normal') {
  const voice = pickDeviceVoice(await loadDeviceVoices(), language)
  if (!voice || !text) return false
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.voice = voice
  utterance.lang = voice.lang
  utterance.rate = speed === 'slow' ? 0.85 : 1
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(utterance)
  return true
}
