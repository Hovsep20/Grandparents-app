import { formatDate } from '../../../shared/i18n/dates'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CalendarClock, Clock3, RotateCcw } from 'lucide-react'

type Appointment = { kind: 'doctor' | 'ride'; datetime: string }
const appointmentKey = 'tatik-demo-appointment-v1'

function labels(language: 'hy' | 'ru') {
  return language === 'hy' ? {
    serviceTitle: 'Ծառայության պայմանավորվածություն', serviceDescription: 'Ստեղծիր demo պայմանավորվածություն բժշկի կամ ուղևորության համար։ Ոչ մի իրական պատվեր չի ուղարկվում։',
    doctor: 'Բժշկի այց', ride: 'Ուղևորություն դեպի կլինիկա', when: 'Ամսաթիվ և ժամ', schedule: 'Հաստատել պայմանավորվածությունը', current: 'Գրանցված demo պայմանավորվածություն', undo: 'Հետարկել (10 վրկ)', cancel: 'Չեղարկել պայմանավորվածությունը', scheduled: 'Պայմանավորվածությունը պահպանվեց այս սարքում։', undone: 'Փոփոխությունը հետարկվեց։',
  } : {
    serviceTitle: 'Запись на услугу', serviceDescription: 'Создайте демонстрационную запись к врачу или поездку. Реальный заказ не отправляется.',
    doctor: 'Приём у врача', ride: 'Поездка в клинику', when: 'Дата и время', schedule: 'Подтвердить запись', current: 'Действующая демонстрационная запись', undo: 'Отменить действие (10 сек.)', cancel: 'Отменить запись', scheduled: 'Запись сохранена на этом устройстве.', undone: 'Изменение отменено.',
  }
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
