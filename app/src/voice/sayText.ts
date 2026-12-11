import { speakOnDevice } from './speech'

let current: HTMLAudioElement | undefined

/** Reads text aloud: server voice first (Azure, or the free offline Armenian voice), then a device voice. Returns false when nothing could speak. */
export async function sayText(text: string, language: 'hy' | 'ru', voice: 'female' | 'male', speed: 'slow' | 'normal') {
  if (!text) return false
  current?.pause()
  window.speechSynthesis?.cancel()
  try {
    const response = await fetch('/api/tts', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language, voice, speed }),
    })
    if (!response.ok) throw new Error('Speech service unavailable')
    const url = URL.createObjectURL(await response.blob())
    const audio = new Audio(url)
    current = audio
    audio.onended = () => URL.revokeObjectURL(url)
    await audio.play()
    return true
  } catch {
    return speakOnDevice(text, language, speed)
  }
}
