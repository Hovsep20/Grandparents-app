import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle, CheckCircle2, ClipboardList, Lightbulb, MessageCircleQuestion, Moon, NotebookPen, PackageCheck, Pill, Search, Siren, Sun, Sunrise, Volume2,
} from 'lucide-react'
import { yerevanClock } from '../../../../shared/care/reminders'
import { familyGroupId } from '../../../../shared/chat/chat'
import {
  displayName, medicinesAt, slotNames, slotStatus, slotTimes, slots, suggestions,
  type Feeling, type Slot, type Suggestion, type SuggestionAction,
} from '../../../../shared/health/health'
import { medicineById } from '../../../../shared/health/medicines'
import { pharmacies } from '../../../../shared/health/pharmacies'
import { publishFamilyEvent } from '../../services/familySync'
import { medicineCopy } from './copy'
import { medicineRoutes, undoSeconds, useNow, useSpeaker, type MedicineProps } from './common'
import { recordCheckinDay, useHealth } from './store'

const slotIcons: Record<Slot, typeof Sun> = { morning: Sunrise, afternoon: Sun, evening: Moon }
const levelClass: Record<Suggestion['level'], string> = { urgent: 'med-urgent', attention: 'fam-attention', tip: '', good: 'fam-success' }
const levelIcon: Record<Suggestion['level'], typeof Sun> = { urgent: Siren, attention: AlertTriangle, tip: Lightbulb, good: CheckCircle2 }
const shownFirst = 3

export function MedicineToday(props: MedicineProps) {
  const { language, sharing } = props
  const t = medicineCopy(language)
  const { profile, diary, doses, reservations, markTaken, undoTaken, markMissed, skip, saveEntry } = useHealth()
  const now = useNow(1000)
  const { day, minutes } = yerevanClock(now)
  const navigate = useNavigate()
  const { say, voiceNotice } = useSpeaker(props)
  const [expanded, setExpanded] = useState(false)
  const [notice, setNotice] = useState('')
  const [recent, setRecent] = useState<{ slot: Slot; at: number; wasMissed: boolean } | null>(null)
  const list = suggestions({ profile, diary, doses, today: day, minutes })
  const visible = expanded ? list : list.slice(0, shownFirst)
  const entry = diary.find(item => item.day === day)
  const activeReservations = reservations.filter(item => now.getTime() - new Date(item.createdAt).getTime() < 2 * 86_400_000)

  // A dose not marked within 15 minutes becomes "missed" once, and the family is told (if sharing is on).
  useEffect(() => {
    for (const slot of slots) {
      if (!medicinesAt(profile, slot).length || doses[`${day}|${slot}`]) continue
      if (slotStatus(slot, doses, day, minutes) === 'missed') {
        markMissed(day, slot)
        void publishFamilyEvent('missed-medicine', sharing)
      }
    }
  }, [day, minutes, doses, profile, sharing, markMissed])

  function act(action: SuggestionAction) {
    if (action.kind === 'help') { setNotice(t.sosDone); void publishFamilyEvent('sos', sharing) }
    else if (action.kind === 'doctor') setNotice(t.doctorCall(profile.doctor.name, profile.doctor.phone))
    else if (action.kind === 'family') navigate('/elder/family/chat/' + familyGroupId, { state: { voiceDraft: t.familyDraft } })
    else if (action.kind === 'diary') navigate(medicineRoutes.diary)
    else if (action.kind === 'profile') navigate(medicineRoutes.profile)
    else if (action.kind === 'find') navigate(medicineRoutes.find, { state: { medicineId: action.medicineId } })
    else navigate(medicineRoutes.ask, { state: { question: action.question } })
  }

  function take(slot: Slot, wasMissed: boolean) {
    markTaken(day, slot)
    setRecent({ slot, at: Date.now(), wasMissed })
  }

  function skipSlot(slot: Slot) {
    skip(day, slot)
    setRecent({ slot, at: Date.now(), wasMissed: true })
  }

  function setFeeling(feeling: Feeling) {
    saveEntry(day, { feeling })
    recordCheckinDay(day)
    void publishFamilyEvent('check-in', sharing)
    setNotice(t.feelingSaved(t.feelings[feeling]))
  }

  function readAloud() {
    const due = slots.filter(slot => medicinesAt(profile, slot).length && ['due', 'missed'].includes(slotStatus(slot, doses, day, minutes)))
    const meds = due.map(slot => `${slotNames[slot][language]}: ${medicinesAt(profile, slot).map(item => displayName(item, language)).join(', ')}. ${t.status[slotStatus(slot, doses, day, minutes)]}`)
    void say([...meds, ...list.slice(0, shownFirst).map(item => item.text[language])].join(' '))
  }

  const secondsLeft = recent ? Math.max(0, undoSeconds - Math.floor((now.getTime() - recent.at) / 1000)) : 0
  const daySlots = slots.filter(slot => medicinesAt(profile, slot).length)

  return <section className="fam med">
    <h1>{t.title}</h1>

    <section className="fam-section" aria-labelledby="med-for-you">
      <div className="fam-heading-row">
        <h2 className="fam-heading" id="med-for-you"><Lightbulb aria-hidden="true" />{t.forYou}</h2>
        <button type="button" className="fam-btn fam-secondary fam-small" onClick={readAloud}><Volume2 aria-hidden="true" />{t.listen}</button>
      </div>
      <ul className="fam-list med-plain-list">{visible.map(item => {
        const Icon = levelIcon[item.level]
        return <li key={item.id} className={'fam-card med-suggestion ' + levelClass[item.level]}>
          <p className="fam-notice-text"><Icon aria-hidden="true" />{item.text[language]}</p>
          {item.action && <button type="button" className={'fam-btn ' + (item.level === 'urgent' && item.action.kind === 'help' ? 'sos-button' : item.level === 'urgent' || item.level === 'attention' ? 'fam-primary' : 'fam-secondary')}
            onClick={() => act(item.action!)}>{t.act[item.action.kind]}</button>}
        </li>
      })}</ul>
      {list.length > shownFirst && <button type="button" className="fam-btn fam-secondary fam-small med-more" onClick={() => setExpanded(value => !value)}>
        {expanded ? t.showLess : t.showAll(list.length - shownFirst)}</button>}
      {notice && <p className="fam-card fam-notice" role="status">{notice}</p>}
      {voiceNotice && <p className="fam-card fam-notice" role="status">{voiceNotice}</p>}
    </section>

    <section className="fam-section" aria-labelledby="med-today">
      <h2 className="fam-heading" id="med-today"><Pill aria-hidden="true" />{t.todayMeds}</h2>
      {daySlots.length === 0 && <p className="fam-card">{t.noMeds}</p>}
      <ul className="fam-list med-plain-list">{daySlots.map(slot => {
        const status = slotStatus(slot, doses, day, minutes)
        const Icon = slotIcons[slot]
        const showUndo = recent?.slot === slot && secondsLeft > 0 && (status === 'taken' || status === 'skipped')
        const tone = status === 'taken' ? ' fam-success' : status === 'due' || status === 'missed' ? ' fam-attention' : ''
        return <li key={slot} className={'fam-card med-slot' + tone}>
          <div className="pay-bill-head">
            <span className={'pay-icon' + (status === 'taken' ? ' pay-icon-done' : '')}><Icon aria-hidden="true" /></span>
            <span className="pay-bill-text"><strong>{slotNames[slot][language]}</strong><span>{t.status[status]}</span></span>
            <strong className="pay-amount">{slotTimes[slot]}</strong>
          </div>
          <ul className="med-slot-meds">{medicinesAt(profile, slot).map(item => <li key={item.id}>
            <strong>{displayName(item, language)}</strong><span>{item.dose} · {t.pillsLeft(item.pillsLeft)}</span>
          </li>)}</ul>
          {status === 'upcoming' && <button type="button" className="fam-btn fam-secondary" onClick={() => take(slot, false)}><CheckCircle2 aria-hidden="true" />{t.took}</button>}
          {status === 'due' && <button type="button" className="fam-btn fam-primary" onClick={() => take(slot, false)}><CheckCircle2 aria-hidden="true" />{t.took}</button>}
          {status === 'missed' && <div className="fam-actions">
            <button type="button" className="fam-btn fam-primary" onClick={() => take(slot, true)}>{t.tookLate}</button>
            <button type="button" className="fam-btn fam-secondary" onClick={() => skipSlot(slot)}>{t.skip}</button>
          </div>}
          {showUndo && <>
            <button type="button" className="fam-btn fam-secondary" onClick={() => { undoTaken(day, slot, recent!.wasMissed); setRecent(null) }}>{t.undo}</button>
            <p className="pay-undo">{t.undoLeft(secondsLeft)}</p>
          </>}
        </li>
      })}</ul>
    </section>

    <section className="fam-section" aria-labelledby="med-feeling">
      <h2 className="fam-heading" id="med-feeling"><NotebookPen aria-hidden="true" />{t.feelingQuestion}</h2>
      <div className="med-three">{(['good', 'ok', 'bad'] as Feeling[]).map(feeling =>
        <button type="button" key={feeling} className={'fam-btn ' + (entry?.feeling === feeling ? 'fam-primary' : 'fam-secondary')} aria-pressed={entry?.feeling === feeling} onClick={() => setFeeling(feeling)}>{t.feelings[feeling]}</button>)}
      </div>
      {entry?.feeling && <Link className="fam-btn fam-secondary" to={medicineRoutes.diary}>{t.addMeasure}</Link>}
    </section>

    {activeReservations.length > 0 && <section className="fam-section" aria-labelledby="med-reserved">
      <h2 className="fam-heading" id="med-reserved"><PackageCheck aria-hidden="true" />{t.reserved}</h2>
      <ul className="fam-list med-plain-list">{activeReservations.map(item => {
        const pharmacy = pharmacies.find(place => place.id === item.pharmacyId)
        return <li key={item.id} className="fam-card fam-success">
          <p className="fam-notice-text"><PackageCheck aria-hidden="true" />{medicineById(item.medicineId)?.name[language]} · {item.kind === 'pickup' ? t.pickup : t.delivery}</p>
          <p className="med-small">{pharmacy?.name[language]}, {pharmacy?.address[language]} · {t.code}: <strong>{item.code}</strong></p>
        </li>
      })}</ul>
    </section>}

    <section className="fam-section" aria-labelledby="med-tools">
      <h2 className="fam-heading" id="med-tools"><ClipboardList aria-hidden="true" />{t.tools}</h2>
      <nav className="med-tools" aria-labelledby="med-tools">
        <Link className="fam-btn fam-big fam-secondary" to={medicineRoutes.find}><Search aria-hidden="true" /><span><strong>{t.findTile}</strong><small>{t.findHint}</small></span></Link>
        <Link className="fam-btn fam-big fam-secondary" to={medicineRoutes.ask}><MessageCircleQuestion aria-hidden="true" /><span><strong>{t.askTile}</strong><small>{t.askHint}</small></span></Link>
        <Link className="fam-btn fam-big fam-secondary" to={medicineRoutes.profile}><ClipboardList aria-hidden="true" /><span><strong>{t.profileTile}</strong><small>{t.profileHint}</small></span></Link>
        <Link className="fam-btn fam-big fam-secondary" to={medicineRoutes.diary}><NotebookPen aria-hidden="true" /><span><strong>{t.diaryTile}</strong><small>{t.diaryHint}</small></span></Link>
      </nav>
    </section>
    <p className="pay-demo">{t.notDoctor}</p>
  </section>
}
