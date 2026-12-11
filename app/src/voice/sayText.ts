export async function sayText(text: string, language: 'hy' | 'ru', voice: 'female' | 'male', speed: 'slow' | 'normal') {
  try {
    const response = await fetch('/api/tts', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language, voice, speed }),
    })
    if (!response.ok) throw new Error('Speech service unavailable')
    const url = URL.createObjectURL(await response.blob())
    const audio = new Audio(url)
    audio.onended = () => URL.revokeObjectURL(url)
    await audio.play()
    return true
  } catch {
    const deviceVoice = window.speechSynthesis?.getVoices().find(item => item.lang.toLowerCase().startsWith(language))
    if (!deviceVoice || !text) return false
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.voice = deviceVoice
    utterance.rate = speed === 'slow' ? 0.85 : 1
    window.speechSynthesis.speak(utterance)
    return true
  }
}
