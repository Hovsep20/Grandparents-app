import { useEffect, useRef, useState } from 'react'
import { Camera, FileText, Keyboard, ScanText, X } from 'lucide-react'
import { summarizeDocument, type DocumentSummary } from '../../../shared/documents/summarize'

type TextDetectorResult = { rawValue: string }
type TextDetectorConstructor = new (options?: { langs?: string[] }) => {
  detect: (source: CanvasImageSource) => Promise<TextDetectorResult[]>
}

export const documentSamples = {
  hy: [
    'Դեղատոմս\nԴեղ՝ Ա օրինակ\nԸնդունել օրական 1 անգամ։',
    'Համայնքային վճարում\nԳումար՝ 3 200 դրամ\nՎճարման վերջնաժամկետ՝ 20 դեկտեմբերի։',
  ],
  ru: [
    'Рецепт\nПрепарат: пример А\nПринимать 1 раз в день.',
    'Счёт за коммунальные услуги\nСумма: 3 200 драмов\nОплатить до 20 декабря.',
  ],
  en: [
    'Appointment reminder\nClinic: Example Medical Center\nDate: 20 December, 10:30.',
    'Medicine label\nExample medicine\nTake one tablet once a day.',
  ],
} as const

export function getOcrLanguages(language: 'hy' | 'ru') {
  return language === 'hy' ? ['hy-AM', 'en-US'] : ['ru-RU', 'en-US']
}

const copy = {
  hy: { title: 'Կարդալ փաստաթուղթ', desc: 'Նկարիր փաստաթուղթը։ OCR-ը կարող է սխալվել․ կարևոր տեղեկությունը հաստատիր բնօրինակից։', camera: 'Միացնել տեսախցիկը', capture: 'Կարդալ կադրը', cameraOff: 'Տեսախցիկն անհասանելի է։ Կարող ես գրել տեքստը ձեռքով կամ փորձել demo նմուշները։', noOcr: 'Այս դիտարկիչում հայերեն OCR հասանելի չէ։ Կարող ես տեքստը մուտքագրել ձեռքով։', empty: 'Տեքստ չգտնվեց։ Փորձիր ավելի պարզ կադր կամ գրիր ձեռքով։', samples: 'Փորձնական նմուշներ', demo: 'DEMO նմուշ', manual: 'Ձեռքով մուտքագրել ճանաչված տեքստը', result: 'Կարդացված տեքստ', close: 'Փակել տեսախցիկը', summarize: 'Ամփոփել փաստաթուղթը', summaryTitle: 'Կարճ ամփոփում', type: { medicine: 'Դեղի փաստաթուղթ', appointment: 'Ժամադրության փաստաթուղթ', bill: 'Հաշիվ', other: 'Փաստաթուղթ' }, high: 'Հիմնական տողերը առանձնացվել են։ Միևնույն է՝ համեմատիր բնօրինակի հետ։', low: 'Տեքստը հստակ չէ․ ամփոփմանը մի վստահիր, ստուգիր բնօրինակը։', medicineNotice: 'Դեղի անունը և դեղաչափը ճշգրտորեն ստուգիր բնօրինակում։ Այս գործիքը դեղի խորհուրդ չի տալիս։', sampleTypes: ['Դեղատոմս (հայերեն)', 'Կոմունալ հաշիվ (հայերեն)', 'Դեղատոմս (ռուսերեն)', 'Կոմունալ հաշիվ (ռուսերեն)', 'Ժամադրության հիշեցում (անգլերեն)', 'Դեղի պիտակ (անգլերեն)'] },
  ru: { title: 'Прочитать документ', desc: 'Сфотографируйте документ. OCR может ошибаться — важные данные сверяйте с оригиналом.', camera: 'Включить камеру', capture: 'Распознать кадр', cameraOff: 'Камера недоступна. Можно ввести текст вручную или выбрать демонстрационный пример.', noOcr: 'В этом браузере OCR для этого языка недоступен. Введите текст вручную.', empty: 'Текст не найден. Попробуйте другой кадр или введите его вручную.', samples: 'Примеры для проверки', demo: 'DEMO пример', manual: 'Ввести распознанный текст вручную', result: 'Прочитанный текст', close: 'Выключить камеру', summarize: 'Кратко пересказать документ', summaryTitle: 'Краткое содержание', type: { medicine: 'Документ о лекарстве', appointment: 'Документ о приёме', bill: 'Счёт', other: 'Документ' }, high: 'Выделены основные строки. Всё равно сверьте их с оригиналом.', low: 'Текст распознан неуверенно — проверьте оригинал и не полагайтесь на краткий пересказ.', medicineNotice: 'Точное название лекарства и дозировку проверьте по оригиналу. Приложение не даёт медицинских советов.', sampleTypes: ['Рецепт (армянский)', 'Счёт (армянский)', 'Рецепт (русский)', 'Счёт (русский)', 'Напоминание о визите (английский)', 'Этикетка лекарства (английский)'] },
}

export function DocumentReader({ language, onClose }: { language: 'hy' | 'ru'; onClose?: () => void }) {
  const t = copy[language]
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [cameraError, setCameraError] = useState(false)
  const [status, setStatus] = useState('')
  const [text, setText] = useState('')
  const [summary, setSummary] = useState<DocumentSummary | null>(null)

  useEffect(() => () => streamRef.current?.getTracks().forEach(track => track.stop()), [])

  async function startCamera() {
    setCameraError(false)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      streamRef.current = stream
      if (videoRef.current) videoRef.current.srcObject = stream
      setCameraOpen(true)
      setStatus('')
    } catch {
      setCameraError(true)
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach(track => track.stop())
    streamRef.current = null
    setCameraOpen(false)
  }

  async function scanFrame() {
    const Detector = (window as Window & { TextDetector?: TextDetectorConstructor }).TextDetector
    const video = videoRef.current
    if (!Detector) { setStatus(t.noOcr); return }
    if (!video || !video.videoWidth) { setStatus(t.empty); return }
    try {
      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const context = canvas.getContext('2d')
      if (!context) { setStatus(t.empty); return }
      context.drawImage(video, 0, 0, canvas.width, canvas.height)
      const blocks = await new Detector({ langs: getOcrLanguages(language) }).detect(canvas)
      const detected = blocks.map(block => block.rawValue.trim()).filter(Boolean).join('\n')
      if (detected) { setText(detected); setSummary(null); setStatus('') } else setStatus(t.empty)
    } catch {
      setStatus(t.noOcr)
    }
  }

  function selectSample(index: number) {
    const languageKey = index < 2 ? 'hy' : index < 4 ? 'ru' : 'en'
    const sampleIndex = index % 2
    setText(documentSamples[languageKey][sampleIndex])
    setSummary(null)
    setStatus(t.demo)
  }

  return <section className="document-reader">
    <div className="document-heading"><div><h1>{t.title}</h1><p>{t.desc}</p></div>{onClose && <button type="button" aria-label={t.close} onClick={onClose}><X aria-hidden="true" /></button>}</div>
    {!cameraOpen ? <button className="document-camera-button" type="button" onClick={() => void startCamera()}><Camera aria-hidden="true" />{t.camera}</button> : <>
      <video className="document-camera" ref={videoRef} autoPlay playsInline muted />
      <div className="document-actions"><button type="button" onClick={() => void scanFrame()}><ScanText aria-hidden="true" />{t.capture}</button><button type="button" onClick={stopCamera}><X aria-hidden="true" />{t.close}</button></div>
    </>}
    {cameraError && <p role="status" className="document-status">{t.cameraOff}</p>}
    {status && <p role="status" className="document-status">{status}</p>}
    <label className="document-manual"><span><Keyboard aria-hidden="true" />{t.manual}</span><textarea value={text} onChange={event => { setText(event.target.value); setSummary(null); setStatus('') }} rows={5} /></label>
    <section className="document-samples"><h2><FileText aria-hidden="true" />{t.samples}</h2>{t.sampleTypes.map((sample, index) => <button type="button" key={sample} onClick={() => selectSample(index)}>{sample}</button>)}</section>
    {text && <section className="document-result"><h2>{t.result}</h2><p>{text}</p><button type="button" onClick={() => setSummary(summarizeDocument(text))}>{t.summarize}</button></section>}
    {summary && <section className="document-summary" aria-live="polite"><h2>{t.summaryTitle} · {t.type[summary.kind]}</h2>
      <p>{summary.confidence === 'high' ? t.high : t.low}</p><ul>{summary.keyLines.map((line, index) => <li key={`${index}-${line}`}>{line}</li>)}</ul>
      {summary.medicationNotice && <p className="medicine-notice">{t.medicineNotice}</p>}
    </section>}
  </section>
}
