import { useEffect, useState } from 'react'
import { Check, HeartPulse } from 'lucide-react'
import { publishFamilyEvent, subscribeFamilyEvents } from '../services/familySync'

const copy = {
  hy: { title: 'Հանգստության ռեժիմ', description: 'Եթե վախեցել կամ անհանգիստ ես, Տատիկը կօգնի կապ հաստատել ընտանիքի հետ։', start: 'Սկսել 20 վայրկյանի հետհաշվարկը', countdown: 'Ընտանիքին ծանուցելու համար մնացել է՝', cancel: 'Ես ապահով եմ․ չծանուցել', notice: 'Ընտանիքին կուղարկվի միայն օգնության ազդանշան։', waiting: 'Ազդանշանն ուղարկվեց։ Սպասիր ընտանիքի արձագանքին։', notShared: 'Ընտանիքի հետ կիսվելը անջատված է, ազդանշան չի ուղարկվել։', released: 'Ընտանիքը հաստատեց, որ օգնությունը ճանապարհին է։', close: 'Փակել' },
  ru: { title: 'Режим спокойствия', description: 'Если вам страшно или тревожно, Татик поможет связаться с семьёй.', start: 'Начать обратный отсчёт: 20 секунд', countdown: 'До уведомления семьи осталось:', cancel: 'Я в безопасности — не уведомлять', notice: 'Семья получит только сигнал о необходимости помощи.', waiting: 'Сигнал отправлен. Ожидайте ответа семьи.', notShared: 'Общий доступ для семьи выключен. Сигнал не отправлен.', released: 'Семья подтвердила, что помощь уже в пути.', close: 'Закрыть' },
}

const countdownSeconds = 20

export function isCalmTrigger(phrase: string, language: 'hy' | 'ru') {
  const text = phrase.toLocaleLowerCase().replace(/[!?.,՝։]/g, ' ').replace(/\s+/g, ' ').trim()
  const triggers = language === 'hy'
    ? ['վախենում եմ', 'վախեցա', 'անհանգիստ եմ', 'ինձ անհանգիստ է', 'խուճապի մեջ եմ']
    : ['мне страшно', 'я боюсь', 'мне тревожно', 'я в панике']
  return triggers.some(trigger => text.includes(trigger))
}

export function CalmMode({ language, sharing, onClose }: {
  language: 'hy' | 'ru'; sharing: boolean; onClose: () => void
}) {
  const labels = copy[language]
  const [seconds, setSeconds] = useState<number | null>(null)
  const [status, setStatus] = useState<'idle' | 'waiting' | 'alerted' | 'released'>('idle')
  const [startedAt, setStartedAt] = useState<number | null>(null)

  useEffect(() => {
    if (seconds === null) return
    if (seconds <= 0) {
      setSeconds(null)
      setStatus('alerted')
      void publishFamilyEvent('calm-mode', sharing)
      return
    }
    const timer = window.setTimeout(() => setSeconds(value => value === null ? null : value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [seconds, sharing])

  useEffect(() => subscribeFamilyEvents(event => {
    if (event.type === 'calm-release' && startedAt !== null && Date.parse(event.createdAt) >= startedAt) {
      setSeconds(null)
      setStatus('released')
    }
  }), [startedAt])

  function start() {
    setStartedAt(Date.now())
    setStatus('waiting')
    setSeconds(countdownSeconds)
  }

  function cancel() {
    setSeconds(null)
    setStatus('idle')
    setStartedAt(null)
  }

  return <section className="calm-mode" lang={language === 'hy' ? 'hy-AM' : 'ru-RU'} role="dialog" aria-modal="true" aria-labelledby="calm-title">
    <div className="calm-icon"><HeartPulse aria-hidden="true" size={42} /></div>
    <h1 id="calm-title">{labels.title}</h1>
    <p>{labels.description}</p>
    {status === 'idle' && <button className="calm-primary" type="button" onClick={start}>{labels.start}</button>}
    {status === 'waiting' && <>
      <p className="calm-countdown" role="status" aria-live="assertive">{labels.countdown} {seconds}</p>
      {sharing && <p>{labels.notice}</p>}
      <button className="calm-cancel" type="button" onClick={cancel}>{labels.cancel}</button>
    </>}
    {status === 'alerted' && <p role="status" className="calm-status">{sharing ? labels.waiting : labels.notShared}</p>}
    {status === 'released' && <p role="status" className="calm-status"><Check aria-hidden="true" /> {labels.released}</p>}
    {(status === 'idle' || (status === 'alerted' && !sharing) || status === 'released') && <button className="calm-close" type="button" onClick={onClose}>{labels.close}</button>}
  </section>
}
