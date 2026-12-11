type RecognitionResult = { transcript: string }
type RecognitionEvent = { results: ArrayLike<ArrayLike<RecognitionResult>>; resultIndex: number }
type RecognitionInstance = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: RecognitionEvent) => void) | null
  onerror: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type SpeechWindow = Window & {
  SpeechRecognition?: new () => RecognitionInstance
  webkitSpeechRecognition?: new () => RecognitionInstance
}

export function chooseTranscript(cloud: string, browser: string) {
  return cloud.trim() || browser.trim()
}

export function recognizeSpeech(language: string, onText: (text: string) => void) {
  const speechWindow = window as SpeechWindow
  const Constructor = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition
  if (!Constructor) return { available: false, stop: () => undefined }
  const recognition = new Constructor()
  recognition.lang = language === 'hy' ? 'hy-AM' : 'ru-RU'
  recognition.continuous = true
  recognition.interimResults = true
  recognition.onresult = event => {
    const results: string[] = []
    for (let index = 0; index < event.results.length; index++) {
      const transcript = event.results[index]?.[0]?.transcript
      if (transcript) results.push(transcript)
    }
    const transcript = results.join(' ').trim()
    if (transcript) onText(transcript)
  }
  recognition.onerror = () => undefined
  try {
    recognition.start()
    return { available: true, stop: () => recognition.stop() }
  } catch {
    return { available: false, stop: () => recognition.abort() }
  }
}

