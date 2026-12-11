import { formatDate } from '../../../shared/i18n/dates'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CalendarClock, Check, Clock3, Pill, RotateCcw } from 'lucide-react'
import { reminderStatus, yerevanClock } from '../../../shared/care/reminders'
import { publishFamilyEvent } from '../services/familySync'
import { Wellbeing } from './Wellbeing'

type MedicineEntry = { id: string; time: string; takenDay: string | null; missedDay: string | null }
type Appointment = { kind: 'doctor' | 'ride'; datetime: string }
const medicineKey = 'tatik-medicine-reminders-v1'
const appointmentKey = 'tatik-demo-appointment-v1'
const seed: MedicineEntry[] = [
  { id: 'morning', time: '09:00', takenDay: null, missedDay: null },
  { id: 'afternoon', time: '14:00', takenDay: null, missedDay: null },
  { id: 'evening', time: '20:00', takenDay: null, missedDay: null },
]

function loadMedicine(): MedicineEntry[] {
  try {
    const saved = localStorage.getItem(medicineKey)
    if (!saved) return seed
    const parsed = JSON.parse(saved) as MedicineEntry[]
    return Array.isArray(parsed) ? parsed : seed
  } catch { return seed }
}

function labels(language: 'hy' | 'ru') {
  return language === 'hy' ? {
    medTitle: 'Դեղերի հիշեցումներ', medDescription: 'Հիշեցումները աշխատում են, երբ այս էջը բաց է։ Սա demo է, ոչ բժշկական սարք։',
    morning: 'Առավոտյան հիշեցում', afternoon: 'Ցերեկային հիշեցում', evening: 'Երեկոյան հիշեցում', taken: 'Նշել՝ ընդունել եմ', done: 'Նշված է որպես ընդունված', due: 'Ժամանակն է', upcoming: 'Առաջիկա հիշեցում', missed: 'Հիշեցումը բաց է թողնվել',
    serviceTitle: 'Ծառայության պայմանավորվածություն', serviceDescription: 'Ստեղծիր demo պայմանավորվածություն բժշկի կամ ուղևորության համար։ Ոչ մի իրական պատվեր չի ուղարկվում։',
    doctor: 'Բժշկի այց', ride: 'Ուղևորություն դեպի կլինիկա', when: 'Ամսաթիվ և ժամ', schedule: 'Հաստատել պայմանավորվածությունը', current: 'Գրանցված demo պայմանավորվածություն', undo: 'Հետարկել (10 վրկ)', cancel: 'Չեղարկել պայմանավորվածությունը', scheduled: 'Պայմանավորվածությունը պահպանվեց այս սարքում։', undone: 'Փոփոխությունը հետարկվեց։',
  } : {
    medTitle: 'Напоминания о лекарствах', medDescription: 'Напоминания работают, пока эта страница открыта. Это демонстрация, не медицинское устройство.',
    morning: 'Утреннее напоминание', afternoon: 'Дневное напоминание', evening: 'Вечернее напоминание', taken: 'Отметить как принятое', done: 'Отмечено как принятое', due: 'Пора принять', upcoming: 'Следующее напоминание', missed: 'Напоминание пропущено',
    serviceTitle: 'Запись на услугу', serviceDescription: 'Создайте демонстрационную запись к врачу или поездку. Реальный заказ не отправляется.',
    doctor: 'Приём у врача', ride: 'Поездка в клинику', when: 'Дата и время', schedule: 'Подтвердить запись', current: 'Действующая демонстрационная запись', undo: 'Отменить действие (10 сек.)', cancel: 'Отменить запись', scheduled: 'Запись сохранена на этом устройстве.', undone: 'Изменение отменено.',
  }
}

export function MedicineReminders({ language, sharing, onToggleSharing }: { language: 'hy' | 'ru'; sharing: boolean; onToggleSharing: () => void }) {
  const t = labels(language)
  const [items, setItems] = useState<MedicineEntry[]>(loadMedicine)
  const [now, setNow] = useState(new Date())
  const today = yerevanClock(now)

  useEffect(() => {
    localStorage.setItem(medicineKey, JSON.stringify(items))
  }, [items])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const newlyMissed = items.some(item => reminderStatus(item.time, item.takenDay, item.missedDay, today.day, today.minutes) === 'missed' && item.missedDay !== today.day)
    if (!newlyMissed) return
    const next = items.map(item => reminderStatus(item.time, item.takenDay, item.missedDay, today.day, today.minutes) === 'missed' && item.missedDay !== today.day ? { ...item, missedDay: today.day } : item)
    setItems(next)
    if (sharing) void publishFamilyEvent('missed-medicine', sharing)
  }, [items, sharing, today.day, today.minutes])

  function markTaken(id: string) {
    setItems(current => current.map(item => item.id === id ? { ...item, takenDay: today.day, missedDay: null } : item))
  }

  const names = [t.morning, t.afternoon, t.evening]
  return <section className="care-panel">
    <h1><Pill aria-hidden="true" />{t.medTitle}</h1><p>{t.medDescription}</p>
    <div className="medicine-list">{items.map((item, index) => {
      const status = reminderStatus(item.time, item.takenDay, item.missedDay, today.day, today.minutes)
      const statusText = status === 'taken' ? t.done : status === 'missed' ? t.missed : status === 'due' ? t.due : t.upcoming
      return <article className={`medicine-card medicine-${status}`} key={item.id}>
        <div className="medicine-info"><h2>{names[index] ?? t.medTitle}</h2><time>{item.time}</time><p role="status">{statusText}</p></div>
        {status === 'taken' ? <Check aria-hidden="true" /> : <button type="button" onClick={() => markTaken(item.id)}>{t.taken}</button>}
      </article>
    })}</div>
    <Wellbeing language={language} sharing={sharing} onToggleSharing={onToggleSharing} />
  </section>
}

export function ServicePlanner({ language }: { language: 'hy' | 'ru' }) {
  const t = labels(language)
  const [appointment, setAppointment] = useState<Appointment | null>(() => {
    try { return JSON.parse(localStorage.getItem(appointmentKey) || 'null') as Appointment | null } catch { return null }
  })
  const [previous, setPrevious] = useState<Appointment | null>(null)
  const [undoVisible, setUndoVisible] = useState(false)
  const [notice, setNotice] = useState('')
  const [kind, setKind] = useState<Appointment['kind']>('doctor')
  const [datetime, setDatetime] = useState('')
  const undoTimer = useRef<number | null>(null)

  useEffect(() => () => { if (undoTimer.current !== null) window.clearTimeout(undoTimer.current) }, [])

  function beginUndoWindow() {
    setUndoVisible(true)
    if (undoTimer.current !== null) window.clearTimeout(undoTimer.current)
    undoTimer.current = window.setTimeout(() => { setUndoVisible(false); undoTimer.current = null }, 10000)
  }

  function persist(value: Appointment | null) {
    setAppointment(value)
    if (value) localStorage.setItem(appointmentKey, JSON.stringify(value))
    else localStorage.removeItem(appointmentKey)
  }

  function schedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!datetime) return
    setPrevious(appointment)
    persist({ kind, datetime })
    setNotice(t.scheduled)
    beginUndoWindow()
  }

  function cancelAppointment() {
    setPrevious(appointment)
    persist(null)
    setNotice(t.undone)
    beginUndoWindow()
  }

  function undo() {
    if (undoTimer.current !== null) window.clearTimeout(undoTimer.current)
    undoTimer.current = null
    persist(previous)
    setPrevious(null)
    setUndoVisible(false)
    setNotice(t.undone)
  }

  return <section className="care-panel">
    <h1><CalendarClock aria-hidden="true" />{t.serviceTitle}</h1><p>{t.serviceDescription}</p>
    <form className="service-form" onSubmit={schedule}>
      <label>{t.serviceTitle}<select value={kind} onChange={event => setKind(event.target.value as Appointment['kind'])}><option value="doctor">{t.doctor}</option><option value="ride">{t.ride}</option></select></label>
      <label>{t.when}<input type="datetime-local" required value={datetime} onChange={event => setDatetime(event.target.value)} /></label>
      <button className="service-submit" type="submit">{t.schedule}</button>
    </form>
    {appointment && <article className="appointment-card"><h2>{t.current}</h2><p>{appointment.kind === 'doctor' ? t.doctor : t.ride}</p><time><Clock3 aria-hidden="true" />{formatDate(appointment.datetime, language, { weekday: true, day: true, time: true })}</time><button type="button" className="no-button" onClick={cancelAppointment}>{t.cancel}</button></article>}
    {notice && <p className="care-notice" role="status">{notice}</p>}
    {undoVisible && <button className="service-undo" type="button" onClick={undo}><RotateCcw aria-hidden="true" />{t.undo}</button>}
  </section>
}
