import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { BellRing, BookHeart, HeartHandshake, ShieldCheck } from 'lucide-react'
import { publishFamilyEvent } from '../services/familySync'
import { yerevanClock } from '../../../shared/care/reminders'
import { isNoonCheckinDue, shouldSendMemoryCategory, weeklyCheckinCount } from '../../../shared/care/wellbeing'

type Memory = { id: string; createdAt: string; text: string }
const checkinKey = 'tatik-checkin-days-v1'
const memoryKey = 'tatik-private-memory-log-v1'

function text(language: 'hy' | 'ru') {
  return language === 'hy' ? {
    title: 'Իմ ինքնազգացողությունը', checkin: 'Այսօրվա ստուգում', okay: 'Լավ եմ', help: 'Օգնության կարիք ունեմ',
    noon: 'Կեսօրվա ստուգում․ ինչպե՞ս ես քեզ զգում։', progress: 'Վերջին 7 օրվա ստուգումներ', saved: 'Գրանցվեց։', sos: 'Demo SOS ազդանշանը գրանցվեց։ Իրական զանգ չի կատարվել։',
    logTitle: 'Հիշողությունների օրագիր', note: 'Գրի՛ր հիշողություն', save: 'Պահել', private: 'Պահել միայն այս սարքում', share: 'Ընտանիքին հայտնել միայն, որ նոր գրառում կա', privateHint: 'Գրառման տեքստը երբեք չի ուղարկվում ընտանիքին։ Ընտանիքի հետ կիսվելը անջատված է, եթե չմիացնես վերևի ընտրանքը և ընդհանուր կիսումը։', empty: 'Գրառումներ դեռ չկան։',
  } : {
    title: 'Как вы себя чувствуете', checkin: 'Сегодняшняя отметка', okay: 'Я в порядке', help: 'Мне нужна помощь',
    noon: 'Дневная проверка: как вы себя чувствуете?', progress: 'Отметки за последние 7 дней', saved: 'Сохранено.', sos: 'Демонстрационный сигнал SOS записан. Реальный звонок не выполнялся.',
    logTitle: 'Журнал воспоминаний', note: 'Запишите воспоминание', save: 'Сохранить', private: 'Хранить только на этом устройстве', share: 'Сообщить семье только о новой записи', privateHint: 'Текст записи никогда не отправляется семье. Обмен выключен, если вы не включите оба параметра.', empty: 'Записей пока нет.',
  }
}

function loadDays(): string[] {
  try { const value = JSON.parse(localStorage.getItem(checkinKey) || '[]'); return Array.isArray(value) ? value.filter(item => typeof item === 'string') : [] } catch { return [] }
}
function loadMemories(): Memory[] {
  try { const value = JSON.parse(localStorage.getItem(memoryKey) || '[]'); return Array.isArray(value) ? value : [] } catch { return [] }
}

export function Wellbeing({ language, sharing, onToggleSharing }: { language: 'hy' | 'ru'; sharing: boolean; onToggleSharing: () => void }) {
  const t = text(language)
  const shareText = language === 'hy'
    ? { on: 'Ընտանիքի հետ կիսվելը միացված է', off: 'Ընտանիքի հետ կիսվելը դադարեցված է', pause: 'Դադարեցնել կիսվելը', resume: 'Միացնել կիսվելը' }
    : { on: 'Обмен с семьёй включён', off: 'Обмен с семьёй приостановлен', pause: 'Приостановить обмен', resume: 'Возобновить обмен' }
  const [now, setNow] = useState(new Date())
  const today = yerevanClock(now)
  const [days, setDays] = useState<string[]>(loadDays)
  const [memories, setMemories] = useState<Memory[]>(loadMemories)
  const [draft, setDraft] = useState('')
  const [shareNotice, setShareNotice] = useState(false)
  const [notice, setNotice] = useState('')
  const checkedIn = days.includes(today.day)
  const lastSevenDays = useMemo(() => {
    const keys = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(`${today.day}T12:00:00Z`)
      date.setUTCDate(date.getUTCDate() - index)
      return date.toISOString().slice(0, 10)
    })
    return weeklyCheckinCount(days, keys)
  }, [days, today.day])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000)
    return () => window.clearInterval(timer)
  }, [])
  useEffect(() => localStorage.setItem(checkinKey, JSON.stringify(days)), [days])
  useEffect(() => localStorage.setItem(memoryKey, JSON.stringify(memories)), [memories])

  function checkIn() {
    setDays(current => current.includes(today.day) ? current : [today.day, ...current].slice(0, 90))
    setNotice(t.saved)
    void publishFamilyEvent('check-in', sharing)
  }

  function requestHelp() {
    setNotice(t.sos)
    void publishFamilyEvent('sos', sharing)
  }

  function saveMemory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = draft.trim()
    if (!value) return
    setMemories(current => [{ id: globalThis.crypto?.randomUUID?.() || `${Date.now()}`, createdAt: new Date().toISOString(), text: value }, ...current].slice(0, 30))
    setDraft('')
    setNotice(t.saved)
    if (shouldSendMemoryCategory(shareNotice, sharing)) void publishFamilyEvent('memory-log', sharing)
  }

  return <section className="wellbeing-panel">
    <h1><HeartHandshake aria-hidden="true" />{t.title}</h1>
    <div className="wellbeing-sharing"><p><ShieldCheck aria-hidden="true" />{sharing ? shareText.on : shareText.off}</p><button type="button" aria-pressed={sharing} onClick={onToggleSharing}>{sharing ? shareText.pause : shareText.resume}</button></div>
    {isNoonCheckinDue(today.minutes, checkedIn) && <section className="noon-checkin" role="status"><BellRing aria-hidden="true" /><p>{t.noon}</p><button type="button" onClick={checkIn}>{t.okay}</button></section>}
    <section className="checkin-card"><h2>{t.checkin}</h2><p>{t.progress}: <strong>{lastSevenDays}/7</strong></p>
      <div className="progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={7} aria-valuenow={lastSevenDays}><span style={{ width: `${(lastSevenDays / 7) * 100}%` }} /></div>
      <div className="wellbeing-actions"><button type="button" className="yes-button" disabled={checkedIn} onClick={checkIn}>{checkedIn ? t.saved : t.okay}</button><button type="button" className="sos-button" onClick={requestHelp}>{t.help}</button></div>
    </section>
    <section className="memory-card"><h2><BookHeart aria-hidden="true" />{t.logTitle}</h2>
      <form onSubmit={saveMemory}><label htmlFor="memory-draft">{t.note}</label><textarea id="memory-draft" rows={3} value={draft} onChange={event => setDraft(event.target.value)} /><label className="memory-choice"><input type="checkbox" checked={!shareNotice || !sharing} onChange={event => setShareNotice(sharing && !event.target.checked)} />{t.private}</label><label className="memory-choice"><input type="checkbox" checked={shareNotice && sharing} disabled={!sharing} onChange={event => setShareNotice(event.target.checked)} />{t.share}</label><p><ShieldCheck aria-hidden="true" />{t.privateHint}</p><button type="submit">{t.save}</button></form>
      {memories.length ? <ul>{memories.map(memory => <li key={memory.id}><time>{new Intl.DateTimeFormat(language === 'hy' ? 'hy-AM' : 'ru-RU', { timeZone: 'Asia/Yerevan', dateStyle: 'short', timeStyle: 'short' }).format(new Date(memory.createdAt))}</time><p>{memory.text}</p></li>)}</ul> : <p>{t.empty}</p>}
    </section>
    {notice && <p className="care-notice" role="status">{notice}</p>}
  </section>
}
