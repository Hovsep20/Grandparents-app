import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, Mic, Square, Volume2, XCircle } from 'lucide-react'
import { pickDeviceVoice, loadDeviceVoices } from './speech'
import { browserRecognitionSupported, recognitionProblem, recognizeSpeech, type BrowserRecognizer } from './recognizer'
import { sayText } from './sayText'
import { startRecorder } from './recorder'
import { bestTranscript, transcribeOnServer } from './serverStt'

type Health = { speechRecognition?: string; ttsConfigured?: boolean; armenianVoice?: 'azure' | 'free' | 'free-downloading' | 'none'; sttConfigured?: boolean; assistantReachable?: boolean; localAssistant?: string }
type Row = { ok: boolean; title: string; detail: string }

function copy(language: 'hy' | 'ru') {
  return language === 'hy' ? {
    title: 'Ձայնի ստուգում', intro: 'Ստուգեք, թե ինչն է աշխատում այս համակարգչում։',
    hyVoice: 'Հայերեն ձայն', ruVoice: 'Ռուսերեն ձայն', recognition: 'Խոսքի ճանաչում', assistant: 'Տատիկի օգնական (Qwen)',
    azure: 'Azure ձայնը միացված է։', device: (name: string) => `Սարքի ձայն՝ ${name}`,
    free: 'Անվճար հայերեն ձայն՝ աշխատում է այս համակարգչում, առանց բանալիների։',
    freeLoading: 'Անվճար հայերեն ձայնը ներբեռնվում է (մոտ 63 ՄԲ, միայն մեկ անգամ)։ Մի քանի րոպեից սեղմեք «Փորձել ձայնը»։',
    noHy: 'Չկա։ Գործարկեք npm run dev ինտերնետով՝ անվճար հայերեն ձայնը կներբեռնվի ավտոմատ։',
    noRu: 'Չկա։ Ավելացրեք ռուսերեն ձայն համակարգի կարգավորումներում կամ Azure բանալի։',
    serverStt: 'Սերվերի ճանաչումը միացված է։', localStt: 'Անվճար հայերեն ճանաչում՝ աշխատում է այս համակարգչում, առանց բանալիների։',
    localSttLoading: 'Անվճար հայերեն ճանաչումը ներբեռնվում է (մոտ 410 ՄԲ, միայն մեկ անգամ)։ Մինչ այդ օգտագործվում է բրաուզերի ճանաչումը։',
    localSttFailed: 'Անվճար հայերեն ճանաչումը չներբեռնվեց։ Ստուգեք ինտերնետը և վերագործարկեք npm run dev։',
    checking: 'Ճանաչում եմ…', browserStt: 'Բրաուզերի ճանաչում (Google Chrome)։ Ինտերնետ է պետք։',
    noStt: 'Չկա։ Բացեք Google Chrome-ում կամ ավելացրեք OPENAI_API_KEY .env ֆայլում։',
    assistantOk: 'Աշխատում է։', assistantOff: (model: string) => `Չի աշխատում։ Միացրեք Ollama-ն և տեղադրեք ${model} մոդելը։ Առանց դրա աշխատում են միայն պարզ հրամանները։`,
    serverOff: 'Սերվերը չի պատասխանում։ Գործարկեք npm run dev։',
    testVoice: 'Փորձել ձայնը', testPhrase: 'Բարև, ես Տատիկն եմ։ Լսո՞ւմ եք ինձ։', spoke: 'Ձայնը միացավ։ Լսեցի՞ք։', silent: 'Ձայն չկա այս լեզվով։',
    testMic: 'Փորձել խոսափողը', stop: 'Կանգնեցնել', speakNow: 'Ասեք որևէ բան, օրինակ՝ «Գրիր Արամին բարև»',
    heard: 'Լսեցի՝', nothing: 'Ոչինչ չճանաչվեց։', tooQuiet: 'Խոսափողը շատ թույլ է լսում։ Խոսեք ավելի մոտ կամ բարձրացրեք ձայնը համակարգի կարգավորումներում։',
    level: 'Ձայնի ուժգնություն', micDenied: 'Խոսափողը հասանելի չէ։ Թույլատրեք այն բրաուզերում։',
  } : {
    title: 'Проверка голоса', intro: 'Проверьте, что работает на этом компьютере.',
    hyVoice: 'Армянский голос', ruVoice: 'Русский голос', recognition: 'Распознавание речи', assistant: 'Помощник Татик (Qwen)',
    azure: 'Голос Azure подключён.', device: (name: string) => `Голос устройства: ${name}`,
    free: 'Бесплатный армянский голос: работает на этом компьютере, без ключей.',
    freeLoading: 'Бесплатный армянский голос загружается (около 63 МБ, один раз). Через несколько минут нажмите «Проверить голос».',
    noHy: 'Нет. Запустите npm run dev с интернетом: бесплатный армянский голос загрузится автоматически.',
    noRu: 'Нет. Добавьте русский голос в настройках системы или ключ Azure.',
    serverStt: 'Серверное распознавание подключено.', localStt: 'Бесплатное распознавание армянской речи: работает на этом компьютере, без ключей. Русская речь распознаётся браузером.',
    localSttLoading: 'Бесплатное распознавание армянской речи загружается (около 410 МБ, один раз). Пока используется распознавание браузера.',
    localSttFailed: 'Бесплатное распознавание не загрузилось. Проверьте интернет и перезапустите npm run dev.',
    checking: 'Распознаю…', browserStt: 'Распознавание браузера (Google Chrome). Нужен интернет.',
    noStt: 'Нет. Откройте в Google Chrome или добавьте OPENAI_API_KEY в .env.',
    assistantOk: 'Работает.', assistantOff: (model: string) => `Не работает. Запустите Ollama и установите модель ${model}. Без неё работают только простые команды.`,
    serverOff: 'Сервер не отвечает. Запустите npm run dev.',
    testVoice: 'Проверить голос', testPhrase: 'Здравствуйте, я Татик. Вы меня слышите?', spoke: 'Голос включился. Слышно?', silent: 'Для этого языка голоса нет.',
    testMic: 'Проверить микрофон', stop: 'Остановить', speakNow: 'Скажите что-нибудь, например «Напиши Араму привет»',
    heard: 'Услышала:', nothing: 'Ничего не распознано.', tooQuiet: 'Микрофон слышит очень тихо. Говорите ближе или увеличьте громкость в настройках системы.',
    level: 'Громкость', micDenied: 'Микрофон недоступен. Разрешите его в браузере.',
  }
}

export function VoiceCheck({ language, voice, speed }: { language: 'hy' | 'ru'; voice: 'female' | 'male'; speed: 'slow' | 'normal' }) {
  const t = copy(language)
  const [rows, setRows] = useState<Row[]>()
  const [voiceResult, setVoiceResult] = useState('')
  const [micState, setMicState] = useState<'idle' | 'listening' | 'done'>('idle')
  const [level, setLevel] = useState(0)
  const [micResult, setMicResult] = useState('')
  const peak = useRef(0)
  const stopMic = useRef<() => void>()
  const cancelMic = useRef<() => void>()

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const [health, voices] = await Promise.all([
        fetch('/api/health').then(response => response.ok ? response.json() as Promise<Health> : undefined).catch(() => undefined),
        loadDeviceVoices(),
      ])
      if (cancelled) return
      const hy = pickDeviceVoice(voices, 'hy')
      const ru = pickDeviceVoice(voices, 'ru')
      setRows([
        { ok: Boolean(health?.ttsConfigured || health?.armenianVoice === 'free' || hy), title: t.hyVoice,
          detail: health?.ttsConfigured ? t.azure : health?.armenianVoice === 'free' ? t.free
            : health?.armenianVoice === 'free-downloading' ? t.freeLoading : hy ? t.device(hy.name) : t.noHy },
        { ok: Boolean(health?.ttsConfigured || ru), title: t.ruVoice, detail: health?.ttsConfigured ? t.azure : ru ? t.device(ru.name) : t.noRu },
        { ok: Boolean(health?.sttConfigured || browserRecognitionSupported()), title: t.recognition,
          detail: health?.speechRecognition === 'local' ? t.localStt
            : health?.speechRecognition === 'local-downloading' || health?.speechRecognition === 'local-loading' ? t.localSttLoading + (browserRecognitionSupported() ? '' : ' ' + t.noStt)
            : health?.speechRecognition === 'local-failed' ? t.localSttFailed
            : health?.sttConfigured ? t.serverStt : browserRecognitionSupported() ? t.browserStt : t.noStt },
        { ok: Boolean(health?.assistantReachable), title: t.assistant,
          detail: !health ? t.serverOff : health.assistantReachable ? t.assistantOk : t.assistantOff(health.localAssistant || 'qwen3.5:4b') },
      ])
    })()
    return () => { cancelled = true }
  }, [language])

  async function testVoice() {
    setVoiceResult('')
    setVoiceResult(await sayText(t.testPhrase, language, voice, speed) ? t.spoke : t.silent)
  }

  async function testMic() {
    setMicResult('')
    peak.current = 0
    const abort = new AbortController()
    let browser: BrowserRecognizer | undefined
    const done = async (wav: Blob | null) => {
      window.clearTimeout(limit)
      stopMic.current = undefined
      setLevel(0)
      if (!wav) {
        browser?.stop()
        setMicState('done')
        setMicResult(recognitionProblem(browser?.error(), language) ?? (peak.current < 0.1 ? t.tooQuiet : t.nothing))
        return
      }
      setMicState('done')
      setMicResult(t.checking)
      const text = await bestTranscript(await transcribeOnServer(wav, language), browser)
      setMicResult(text ? `${t.heard} ${text}` : recognitionProblem(browser?.error(), language, true) ?? t.nothing)
    }
    let limit = 0
    try {
      const stop = await startRecorder(value => { peak.current = Math.max(peak.current, value); setLevel(value) }, wav => void done(wav), abort.signal)
      browser = recognizeSpeech(language, () => undefined)
      setMicState('listening')
      limit = window.setTimeout(stop, 7000)
      stopMic.current = stop
      cancelMic.current = () => { browser?.stop(); abort.abort() }
    } catch {
      abort.abort()
      setMicState('done')
      setMicResult(t.micDenied)
    }
  }

  useEffect(() => () => cancelMic.current?.(), [])

  return <section className="voice-check fam-section" aria-labelledby="voice-check-title">
    <h2 className="fam-heading" id="voice-check-title"><Volume2 aria-hidden="true" />{t.title}</h2>
    <p>{t.intro}</p>
    <ul className="voice-check-list">
      {(rows ?? []).map(row => <li key={row.title} className={'fam-card ' + (row.ok ? 'fam-success' : 'fam-attention')}>
        <p className="fam-notice-text">{row.ok ? <CheckCircle2 aria-hidden="true" /> : <XCircle aria-hidden="true" />}<span><strong>{row.title}</strong><br />{row.detail}</span></p>
      </li>)}
    </ul>
    <button type="button" className="fam-btn fam-secondary" onClick={() => void testVoice()}><Volume2 aria-hidden="true" />{t.testVoice}</button>
    {voiceResult && <p className="fam-card" role="status">{voiceResult}</p>}
    {micState === 'listening'
      ? <button type="button" className="fam-btn fam-primary" onClick={() => stopMic.current?.()}><Square aria-hidden="true" />{t.stop}</button>
      : <button type="button" className="fam-btn fam-secondary" onClick={() => void testMic()}><Mic aria-hidden="true" />{t.testMic}</button>}
    {micState === 'listening' && <div className="fam-card"><p>{t.speakNow}</p><meter min={0} max={1} value={level} aria-label={t.level} /></div>}
    {micResult && <p className="fam-card" role="status">{micResult}</p>}
  </section>
}
