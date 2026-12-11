export type TtsLanguage = 'hy' | 'ru'
export type TtsVoice = 'female' | 'male'
export type TtsSpeed = 'slow' | 'normal'

export function buildSpeechSsml(text: string, language: TtsLanguage, voice: TtsVoice, speed: TtsSpeed) {
  const locale = language === 'ru' ? 'ru-RU' : 'hy-AM'
  const voiceName = language === 'ru'
    ? voice === 'male' ? 'ru-RU-DmitryNeural' : 'ru-RU-SvetlanaNeural'
    : voice === 'male' ? 'hy-AM-HaykNeural' : 'hy-AM-AnahitNeural'
  const rate = speed === 'normal' ? '0%' : '-15%'
  const safeText = text.replace(/[<>&"']/g, character => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;',
  })[character] || character)
  return `<speak version="1.0" xml:lang="${locale}"><voice name="${voiceName}"><prosody rate="${rate}">${safeText}</prosody></voice></speak>`
}
