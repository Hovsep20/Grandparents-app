import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Activity, AlertTriangle, Check, CheckCircle2, Droplet, History, Lightbulb, NotebookPen, Siren, Volume2 } from 'lucide-react'
import { yerevanClock } from '../../../../shared/care/reminders'
import { formatDate } from '../../../../shared/i18n/dates'
import {
  bpAdvice, bpLevel, diarySymptoms, readMeasures, sugarAdvice, sugarLevel, type DiaryEntry, type DiarySymptom, type Feeling,
} from '../../../../shared/health/health'
import { publishFamilyEvent } from '../../services/familySync'
import { Wellbeing } from '../Wellbeing'
import { medicineCopy } from './copy'
import { BackLink, EmergencyCard, medicineRoutes, useSpeaker, type MedicineProps } from './common'
import { recordCheckinDay, useHealth } from './store'

export type Advice = { text: string; tone: 'urgent' | 'warn' | 'good' }
export function MedicineDiary(props: MedicineProps & { onToggleSharing: () => void }) {
  const { language, sharing, onToggleSharing } = props
  const t = medicineCopy(language)
  const { diary, saveEntry } = useHealth()
  const day = yerevanClock().day
  const entry = diary.find(item => item.day === day)
  const { say, voiceNotice } = useSpeaker(props)
  const [feeling, setFeeling] = useState<Feeling | undefined>(entry?.feeling)
  const [sys, setSys] = useState(entry?.sys ? String(entry.sys) : '')
  const [dia, setDia] = useState(entry?.dia ? String(entry.dia) : '')
  const [pulse, setPulse] = useState(entry?.pulse ? String(entry.pulse) : '')
  const [sugar, setSugar] = useState(entry?.sugar !== undefined ? String(entry.sugar) : '')
  const [symptoms, setSymptoms] = useState<DiarySymptom[]>(entry?.symptoms ?? [])
  const [note, setNote] = useState(entry?.note ?? '')
  const [error, setError] = useState('')
  const [advice, setAdvice] = useState<Advice[] | null>(null)
  const [wellbeingKey, setWellbeingKey] = useState(0)
  const urgentChosen = symptoms.some(id => diarySymptoms.find(item => item.id === id)?.urgent)
  const location = useLocation()
  const navigate = useNavigate()

  // A voice reading ("my pressure is 150 over 90") is saved by the app; show it in the form with its advice.
  useEffect(() => {
    const voiceAdvice = (location.state as { voiceAdvice?: Advice } | null)?.voiceAdvice
    if (!voiceAdvice) return
    navigate(location.pathname, { replace: true, state: null })
    const saved = useHealth.getState().diary.find(item => item.day === day)
    setSys(saved?.sys ? String(saved.sys) : '')
    setDia(saved?.dia ? String(saved.dia) : '')
    setSugar(saved?.sugar !== undefined ? String(saved.sugar) : '')
    setAdvice([voiceAdvice])
  }, [location.state])

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const measures = readMeasures({ sys, dia, pulse, sugar })
    if ('error' in measures) { setError(t.badNumbers); return }
    if (!feeling && measures.sys === undefined && measures.pulse === undefined && measures.sugar === undefined && !symptoms.length && !note.trim()) { setError(t.nothingToSave); return }
    setError('')
    saveEntry(day, { feeling, ...measures, symptoms, note: note.trim().slice(0, 500) })
    if (feeling) {
      recordCheckinDay(day)
      setWellbeingKey(key => key + 1)
      void publishFamilyEvent('check-in', sharing)
    }
    const list: Advice[] = []
    if (measures.sys !== undefined && measures.dia !== undefined) {
      const result = bpAdvice(measures.sys, measures.dia, language)
      list.push({ text: result.text, tone: result.level === 'crisis' ? 'urgent' : result.level === 'normal' ? 'good' : 'warn' })
    }
    if (measures.sugar !== undefined) {
      const result = sugarAdvice(measures.sugar, language)
      list.push({ text: result.text, tone: result.level === 'low' ? 'urgent' : result.level === 'high' ? 'warn' : 'good' })
    }
    if (!list.length) list.push({ text: t.saved, tone: 'good' })
    setAdvice(list)
    void say(list.map(item => item.text).join(' '))
  }

  const history = [...diary].sort((a, b) => b.day.localeCompare(a.day)).slice(0, 7)
  const feelings: Feeling[] = ['good', 'ok', 'bad']

  return <section className="fam med">
    <BackLink language={language} />
    <h1>{t.diaryTitle}</h1>

    <form className="fam-section" onSubmit={save} aria-labelledby="med-today-entry">
      <h2 className="fam-heading" id="med-today-entry"><NotebookPen aria-hidden="true" />{t.todayEntry} · {formatDate(new Date(), language, { day: true })}</h2>
      <fieldset className="med-fieldset"><legend>{t.feelingQuestion}</legend>
        <div className="med-three">{feelings.map(item => <button key={item} type="button" aria-pressed={feeling === item}
          className={'fam-btn ' + (feeling === item ? 'fam-primary' : 'fam-secondary')} onClick={() => setFeeling(item)}>{t.feelings[item]}</button>)}</div>
      </fieldset>

      <fieldset className="fam-card med-fieldset"><legend><Activity aria-hidden="true" />{t.bp}</legend>
        <div className="med-measures">
          <label className="med-field">{t.upper}<input inputMode="numeric" value={sys} placeholder="130" onChange={event => setSys(event.target.value.slice(0, 3))} /></label>
          <label className="med-field">{t.lower}<input inputMode="numeric" value={dia} placeholder="85" onChange={event => setDia(event.target.value.slice(0, 3))} /></label>
          <label className="med-field">{t.pulse}<input inputMode="numeric" value={pulse} placeholder="72" onChange={event => setPulse(event.target.value.slice(0, 3))} /></label>
        </div>
      </fieldset>
      <label className="fam-card med-field"><span className="med-label"><Droplet aria-hidden="true" />{t.sugar}</span>
        <input inputMode="decimal" value={sugar} placeholder="6.5" onChange={event => setSugar(event.target.value.slice(0, 4))} /></label>

      <fieldset className="med-fieldset"><legend>{t.symptoms}</legend>
        <div className="med-chips">{diarySymptoms.map(item => {
          const on = symptoms.includes(item.id)
          return <button key={item.id} type="button" aria-pressed={on} className={'fam-btn fam-pill ' + (on ? (item.urgent ? 'sos-button' : 'fam-primary') : 'fam-secondary')}
            onClick={() => setSymptoms(list => on ? list.filter(id => id !== item.id) : [...list, item.id])}>{on && <Check aria-hidden="true" />}{item.name[language]}</button>
        })}</div>
      </fieldset>
      {urgentChosen && <EmergencyCard language={language} sharing={sharing} title={t.urgentSymptom} lines={[language === 'hy' ? 'Անմիջապես զանգեք 103։ Մի սպասեք։' : 'Сразу звоните 103. Не ждите.']} />}

      <label className="med-field">{t.note}<textarea rows={2} value={note} onChange={event => setNote(event.target.value)} /></label>
      {error && <p className="fam-card fam-attention fam-notice-text" role="alert"><AlertTriangle aria-hidden="true" />{error}</p>}
      <button type="submit" className="fam-btn fam-primary"><Check aria-hidden="true" />{t.save}</button>
    </form>

    {advice && <section className="fam-section" aria-live="polite">
      {advice.map(item => <p key={item.text} className={'fam-card fam-notice-text ' + (item.tone === 'urgent' ? 'med-urgent' : item.tone === 'warn' ? 'fam-attention' : 'fam-success')}>
        {item.tone === 'urgent' ? <Siren aria-hidden="true" /> : item.tone === 'warn' ? <AlertTriangle aria-hidden="true" /> : <CheckCircle2 aria-hidden="true" />}{item.text}</p>)}
      <div className="fam-actions">
        <button type="button" className="fam-btn fam-secondary" onClick={() => void say(advice.map(item => item.text).join(' '))}><Volume2 aria-hidden="true" />{t.listen}</button>
        <Link className="fam-btn fam-secondary" to={medicineRoutes.today}><Lightbulb aria-hidden="true" />{t.forYou}</Link>
      </div>
      {voiceNotice && <p className="fam-card fam-notice" role="status">{voiceNotice}</p>}
    </section>}

    <section className="fam-section" aria-labelledby="med-history">
      <h2 className="fam-heading" id="med-history"><History aria-hidden="true" />{t.last7}</h2>
      {history.length === 0 && <p className="fam-card">{t.noEntries}</p>}
      <ul className="fam-card med-history">{history.map(item => <HistoryRow key={item.day} item={item} language={language} />)}</ul>
    </section>

    <Wellbeing key={wellbeingKey} language={language} sharing={sharing} onToggleSharing={onToggleSharing} />
  </section>
}

function HistoryRow({ item, language }: { item: DiaryEntry; language: MedicineProps['language'] }) {
  const t = medicineCopy(language)
  const bp = item.sys && item.dia ? bpLevel(item.sys, item.dia) : undefined
  const sugar = item.sugar !== undefined ? sugarLevel(item.sugar) : undefined
  return <li>
    <strong className="med-history-day">{formatDate(`${item.day}T12:00:00Z`, language, { weekday: true, day: true })}{item.feeling && ` · ${t.feelings[item.feeling]}`}</strong>
    <span className="med-history-values">
      {bp && <span className={bp === 'normal' ? '' : 'med-value-warn'}>{t.bpShort} {item.sys}/{item.dia}</span>}
      {item.pulse && <span>{t.pulseShort} {item.pulse}</span>}
      {sugar && <span className={sugar === 'normal' ? '' : 'med-value-warn'}>{t.sugarShort} {item.sugar}</span>}
    </span>
    {item.symptoms.length > 0 && <span className="med-small">{item.symptoms.map(id => diarySymptoms.find(symptom => symptom.id === id)?.name[language]).join(', ')}</span>}
    {item.note && <span className="med-small">{item.note}</span>}
  </li>
}
