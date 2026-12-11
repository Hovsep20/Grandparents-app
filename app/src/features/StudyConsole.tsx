import { useEffect, useState, type FormEvent } from 'react'
import { Check, ClipboardList, Pause, Play, Square } from 'lucide-react'
import { appendStudyEvent, beginStudySession, canStartStudySession, elapsedStudyMs, finishStudySession, pauseStudySession, readStudyHistory, readStudySession, resumeStudySession, studySessionKey, type StudySession } from '../services/studyLogger'
import { StudyInsights } from './StudyInsights'

const copy = {
  hy: { title: 'Օգտագործելիության ուսումնասիրություն', consentTitle: 'Համաձայնություն', consent: 'Մասնակցությունը կամավոր է։ Գրանցվում են միայն կոդը, սեանսի տևողությունը և հպում/ձայն/տեղաշարժ իրադարձությունների տեսակները։ Ձայնը, տեքստը, անունը և կոնտակտները չեն պահվում։ Տվյալները մնում են այս սարքում։ Կարող ես դադարեցնել ցանկացած պահի։', code: 'Մասնակցի կոդ (օր. P-2048)', consentCheck: 'Համաձայն եմ մասնակցել այս demo ուսումնասիրությանը', start: 'Սկսել սեանսը', invalid: 'Մուտքագրիր P-2048 ձևաչափով կոդ՝ P-ով, գծիկով և 2–14 տառ/թվով։', needConsent: 'Շարունակելու համար պետք է հաստատել համաձայնությունը։', running: 'Սեանսն ընթացքի մեջ է', paused: 'Սեանսը դադարեցված է', pause: 'Դադարեցնել ժամաչափը', resume: 'Շարունակել', stop: 'Ավարտել սեանսը', done: 'Սեանսն ավարտվեց։', counts: 'Գրանցված իրադարձություններ', touch: 'Հպումներ', voice: 'Ձայնային մուտքեր', navigation: 'Բաժինների անցումներ', newSession: 'Սկսել նոր սեանս',
  },
  ru: { title: 'Исследование удобства', consentTitle: 'Согласие', consent: 'Участие добровольное. Записываются только код, длительность сессии и типы событий: касание, голос, переход. Аудио, текст, имя и контакты не сохраняются. Данные остаются на этом устройстве. Вы можете остановиться в любой момент.', code: 'Код участника (например, P-2048)', consentCheck: 'Я согласен участвовать в демонстрационном исследовании', start: 'Начать сессию', invalid: 'Используйте формат P-2048: P, дефис и 2–14 букв/цифр.', needConsent: 'Для продолжения подтвердите согласие.', running: 'Сессия идёт', paused: 'Сессия приостановлена', pause: 'Приостановить таймер', resume: 'Продолжить', stop: 'Завершить сессию', done: 'Сессия завершена.', counts: 'Записанные события', touch: 'Касания', voice: 'Голосовой ввод', navigation: 'Переходы', newSession: 'Начать новую сессию',
  },
}

function persist(session: StudySession) {
  try { localStorage.setItem(studySessionKey, JSON.stringify(session)) } catch { /* Consent-based metrics remain local and optional. */ }
}

export function StudyConsole({ language }: { language: 'hy' | 'ru' }) {
  const t = copy[language]
  const [session, setSession] = useState<StudySession | null>(readStudySession)
  const [history, setHistory] = useState<StudySession[]>(readStudyHistory)
  const [code, setCode] = useState('')
  const [consent, setConsent] = useState(false)
  const [error, setError] = useState('')
  const [now, setNow] = useState(Date.now())
  const active = Boolean(session && session.endedAt === null)
  const isRunning = Boolean(active && session?.runningSince !== null)
  const elapsed = session ? elapsedStudyMs(session, now) : 0
  const seconds = Math.floor(elapsed / 1000)
  const time = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`

  useEffect(() => {
    const timer = window.setInterval(() => {
      const tick = Date.now()
      setNow(tick)
      setSession(readStudySession())
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => { setHistory(readStudyHistory()) }, [session])

  useEffect(() => {
    const onPageHide = () => setSession(current => {
      if (!current || current.runningSince === null) return current
      const next = pauseStudySession(current)
      persist(next)
      return next
    })
    window.addEventListener('pagehide', onPageHide)
    return () => window.removeEventListener('pagehide', onPageHide)
  }, [])

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!consent) { setError(t.needConsent); return }
    if (!canStartStudySession(code, consent)) { setError(t.invalid); return }
    setSession(beginStudySession(code))
    setError('')
  }

  function update(transform: (current: StudySession) => StudySession) {
    setSession(current => {
      if (!current) return current
      const next = transform(current)
      persist(next)
      return next
    })
  }

  const counts = { touch: 0, voice: 0, navigation: 0, ...(session?.events.reduce((result, event) => ({ ...result, [event.type]: result[event.type] + 1 }), { touch: 0, voice: 0, navigation: 0 }) || {}) }
  return <section className="study-console">
    <h1><ClipboardList aria-hidden="true" />{t.title}</h1>
    {!active && <form className="study-consent" onSubmit={start}>
      <h2>{t.consentTitle}</h2><p>{t.consent}</p>
      <label>{t.code}<input value={code} onChange={event => setCode(event.target.value)} autoComplete="off" /></label>
      <label className="study-consent-check"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} />{t.consentCheck}</label>
      {error && <p className="study-error" role="alert">{error}</p>}
      <button className="yes-button" type="submit"><Check aria-hidden="true" />{t.start}</button>
    </form>}
    {session && <section className="study-session-card">
      <p className="prototype-badge">{session.endedAt ? t.done : isRunning ? t.running : t.paused}</p>
      <p>{t.code}: <strong>{session.code}</strong></p><p className="study-timer" aria-live="off">{time}</p>
      {active && <div className="wellbeing-actions">
        {isRunning ? <button type="button" onClick={() => update(current => pauseStudySession(current))}><Pause aria-hidden="true" />{t.pause}</button> : <button type="button" onClick={() => update(current => resumeStudySession(current))}><Play aria-hidden="true" />{t.resume}</button>}
        <button className="no-button" type="button" onClick={() => update(current => finishStudySession(current))}><Square aria-hidden="true" />{t.stop}</button>
      </div>}
      <h2>{t.counts}</h2><ul><li>{t.touch}: {counts.touch}</li><li>{t.voice}: {counts.voice}</li><li>{t.navigation}: {counts.navigation}</li></ul>
      {session.endedAt && <button type="button" onClick={() => { localStorage.removeItem(studySessionKey); setSession(null); setConsent(false); setCode('') }}>{t.newSession}</button>}
    </section>}
    <StudyInsights sessions={history} language={language} />
  </section>
}

export function recordStudyTouch() { return appendCurrent('touch') }
export function recordStudyVoice() { return appendCurrent('voice') }
export function recordStudyNavigation() { return appendCurrent('navigation') }
function appendCurrent(type: 'touch' | 'voice' | 'navigation') {
  const current = readStudySession()
  if (!current) return
  const next = appendStudyEvent(current, type)
  persist(next)
}
