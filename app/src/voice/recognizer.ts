type RecognitionResult = { transcript: string }
type RecognitionEvent = { results: ArrayLike<ArrayLike<RecognitionResult>>; resultIndex: number }
type RecognitionInstance = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: RecognitionEvent) => void) | null
  onerror: ((event: { error?: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type SpeechWindow = Window & {
  SpeechRecognition?: new () => RecognitionInstance
  webkitSpeechRecognition?: new () => RecognitionInstance
}

export type BrowserRecognizer = {
  available: boolean
  /** Stops listening and waits (up to a moment) for the final words. */
  finish: () => Promise<string>
  stop: () => void
  error: () => string | undefined
}

export function chooseTranscript(cloud: string, browser: string) {
  return cloud.trim() || browser.trim()
}

export function browserRecognitionSupported() {
  const speechWindow = window as SpeechWindow
  return Boolean(speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition)
}

/** Message when the recording started but no voice was loud enough. Names the microphone because a Mac often uses an iPhone or headphones instead. */
export function quietProblem(language: 'hy' | 'ru', microphone: string) {
  if (language === 'hy') {
    return 'Ձայն չլսեցի։ Խոսեք ազդանշանից հետո՝ ավելի մոտ և բարձր։'
      + (microphone ? ` Օգտագործվում է «${microphone}» խոսափողը։` : '')
      + ' Եթե սա ճիշտ խոսափողը չէ՝ Mac-ում բացեք System Settings → Sound → Input և ընտրեք MacBook-ի խոսափողը։'
  }
  return 'Голос не услышан. Говорите после сигнала, ближе и громче.'
    + (microphone ? ` Используется микрофон «${microphone}».` : '')
    + ' Если это не тот микрофон, на Mac откройте System Settings → Sound → Input и выберите микрофон MacBook.'
}

/** Plain-language reason for a browser recognition failure, or undefined for harmless ones. */
export function recognitionProblem(code: string | undefined, language: 'hy' | 'ru', microphoneWorked = false) {
  const hy = language === 'hy'
  // The recording worked, so the microphone is allowed: the browser's recognition service refused instead.
  if (microphoneWorked && code === 'not-allowed') code = 'service-not-allowed'
  switch (code) {
    case 'service-not-allowed':
      return hy ? 'Խոսափողն աշխատում է, բայց այս բրաուզերի խոսքի ճանաչումը չի աշխատում։ Սպասեք, մինչև անվճար հայերեն ճանաչումը պատրաստ լինի (Կարգավորումներ → Ձայն → Ձայնի ստուգում), կամ գրեք հարցը։'
        : 'Микрофон работает, но распознавание речи в этом браузере недоступно. Откройте Google Chrome или напишите вопрос.'
    case 'not-allowed':
      return hy ? 'Բրաուզերը թույլ չի տալիս օգտագործել խոսափողը։ Թույլատրեք խոսափողը հասցեի տողի կողքի նշանից։'
        : 'Браузер не разрешает микрофон. Разрешите его значком рядом с адресной строкой.'
    case 'language-not-supported':
      return hy ? 'Այս բրաուզերը չի ճանաչում հայերեն խոսքը։ Օգտագործեք Google Chrome կամ գրեք հարցը։'
        : 'Этот браузер не распознаёт эту речь. Откройте Google Chrome или напишите вопрос.'
    case 'network':
      return hy ? 'Խոսքի ճանաչման համար ինտերնետ է պետք։ Ստուգեք կապը կամ գրեք հարցը։'
        : 'Для распознавания речи нужен интернет. Проверьте связь или напишите вопрос.'
    case 'audio-capture':
      return hy ? 'Խոսափողը չի գտնվել։ Ստուգեք, որ այն միացված է։' : 'Микрофон не найден. Проверьте подключение.'
    case 'unsupported':
      return hy ? 'Այս բրաուզերը խոսքի ճանաչում չունի։ Օգտագործեք Google Chrome կամ գրեք հարցը։'
        : 'В этом браузере нет распознавания речи. Откройте Google Chrome или напишите вопрос.'
    default:
      return undefined
  }
}

export function recognizeSpeech(language: string, onText: (text: string) => void): BrowserRecognizer {
  const speechWindow = window as SpeechWindow
  const Constructor = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition
  if (!Constructor) return { available: false, finish: async () => '', stop: () => undefined, error: () => 'unsupported' }
  const recognition = new Constructor()
  recognition.lang = language === 'hy' ? 'hy-AM' : 'ru-RU'
  recognition.continuous = true
  recognition.interimResults = true
  let text = ''
  let problem: string | undefined
  let ended = false
  const endWaiters: Array<() => void> = []
  recognition.onresult = event => {
    const results: string[] = []
    for (let index = 0; index < event.results.length; index++) {
      const transcript = event.results[index]?.[0]?.transcript
      if (transcript) results.push(transcript)
    }
    const transcript = results.join(' ').trim()
    if (transcript) { text = transcript; onText(transcript) }
  }
  recognition.onerror = event => { if (event?.error && event.error !== 'no-speech' && event.error !== 'aborted') problem = event.error }
  recognition.onend = () => { ended = true; endWaiters.splice(0).forEach(resolve => resolve()) }
  const finish = () => new Promise<string>(resolve => {
    if (ended) return resolve(text)
    const timer = window.setTimeout(() => resolve(text), 2500)
    endWaiters.push(() => { window.clearTimeout(timer); resolve(text) })
    try { recognition.stop() } catch { resolve(text) }
  })
  try {
    recognition.start()
    return { available: true, finish, stop: () => { try { recognition.abort() } catch { /* already stopped */ } }, error: () => problem }
  } catch {
    return { available: false, finish: async () => '', stop: () => undefined, error: () => 'unsupported' }
  }
}
