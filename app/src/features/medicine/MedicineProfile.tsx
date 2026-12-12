import { useState, type FormEvent } from 'react'
import { AlertTriangle, Check, HeartPulse, Minus, NotebookPen, Pill, Plus, ShieldAlert, ShieldCheck, Stethoscope, Trash2 } from 'lucide-react'
import {
  daysLeft, displayName, healthContext, slotNames, slotTimes, slots, type MyMedicine, type Slot,
} from '../../../../shared/health/health'
import { allergies, checkMedicine, conditions, medicineById, searchMedicines } from '../../../../shared/health/medicines'
import { medicineCopy } from './copy'
import { BackLink, packPills, undoSeconds, useNow, type MedicineProps } from './common'
import { useHealth } from './store'

type Draft = { medicineId?: string; name: string; dose: string; slots: Slot[]; pillsLeft: number }

function SlotToggles({ value, onChange, language, label }: { value: Slot[]; onChange: (slots: Slot[]) => void; language: MedicineProps['language']; label: string }) {
  return <fieldset className="med-fieldset"><legend>{label}</legend><div className="med-three">{slots.map(slot => {
    const on = value.includes(slot)
    return <button key={slot} type="button" aria-pressed={on} className={'fam-btn med-toggle ' + (on ? 'fam-primary' : 'fam-secondary')}
      onClick={() => onChange(on ? value.filter(item => item !== slot) : slots.filter(item => item === slot || value.includes(item)))}>
      {on && <Check aria-hidden="true" />}<span>{slotNames[slot][language]}<small>{slotTimes[slot]}</small></span>
    </button>
  })}</div></fieldset>
}

function PillStepper({ value, onChange, label, id }: { value: number; onChange: (value: number) => void; label: string; id: string }) {
  return <div className="med-stepper">
    <label htmlFor={id}>{label}</label>
    <div>
      <button type="button" className="fam-btn fam-secondary" aria-label="−1" onClick={() => onChange(Math.max(0, value - 1))}><Minus aria-hidden="true" /></button>
      <input id={id} inputMode="numeric" value={value} onChange={event => onChange(Math.min(999, Number(event.target.value.replace(/\D/g, '')) || 0))} />
      <button type="button" className="fam-btn fam-secondary" aria-label="+1" onClick={() => onChange(Math.min(999, value + 1))}><Plus aria-hidden="true" /></button>
    </div>
  </div>
}

export function MedicineProfile(props: MedicineProps) {
  const { language } = props
  const t = medicineCopy(language)
  const { profile, updateProfile } = useHealth()
  const now = useNow(1000)
  const [saved, setSaved] = useState(false)
  const [removed, setRemoved] = useState<{ item: MyMedicine; index: number; at: number } | null>(null)
  const [adding, setAdding] = useState(false)
  const [search, setSearch] = useState('')
  const [draft, setDraft] = useState<Draft | null>(null)

  const change = (update: Parameters<typeof updateProfile>[0]) => { updateProfile(update); setSaved(true) }
  const toggle = <T,>(list: T[], value: T) => list.includes(value) ? list.filter(item => item !== value) : [...list, value]
  const editMedicine = (id: string, patch: Partial<MyMedicine>) => change(current => ({ ...current, medicines: current.medicines.map(item => item.id === id ? { ...item, ...patch } : item) }))
  const removeSecondsLeft = removed ? Math.max(0, undoSeconds - Math.floor((now.getTime() - removed.at) / 1000)) : 0

  function remove(item: MyMedicine) {
    const index = profile.medicines.findIndex(entry => entry.id === item.id)
    change(current => ({ ...current, medicines: current.medicines.filter(entry => entry.id !== item.id) }))
    setRemoved({ item, index, at: Date.now() })
  }

  function undoRemove() {
    if (!removed) return
    change(current => {
      const medicines = [...current.medicines]
      medicines.splice(removed.index, 0, removed.item)
      return { ...current, medicines }
    })
    setRemoved(null)
  }

  function startDraft(medicineId: string | undefined, name: string) {
    const known = medicineId ? medicineById(medicineId) : undefined
    setDraft({ medicineId, name: known?.name.hy ?? name, dose: t.defaultDose, slots: ['morning'], pillsLeft: known ? packPills(known) ?? 30 : 30 })
    setSearch('')
  }

  function addDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft || !draft.slots.length) return
    const base = draft.medicineId ?? draft.name.toLowerCase().replace(/\s+/g, '-')
    const id = profile.medicines.some(item => item.id === base) ? `${base}-${Date.now()}` : base
    change(current => ({ ...current, medicines: [...current.medicines, { id, ...draft }] }))
    setDraft(null)
    setAdding(false)
  }

  const matches = search.trim().length >= 2 ? searchMedicines(search).slice(0, 4) : []
  const draftMedicine = draft?.medicineId ? medicineById(draft.medicineId) : undefined
  const draftWarnings = draftMedicine ? checkMedicine(draftMedicine, healthContext(profile)) : []

  return <section className="fam med">
    <BackLink language={language} />
    <h1>{t.profileTitle}</h1>
    <p className="fam-card fam-notice-text med-disclaimer"><ShieldCheck aria-hidden="true" />{t.profilePrivacy}</p>
    {saved && <p className="med-saved" role="status"><Check aria-hidden="true" />{t.saved}</p>}

    <section className="fam-section" aria-labelledby="med-ill">
      <h2 className="fam-heading" id="med-ill"><HeartPulse aria-hidden="true" />{t.illnesses}</h2>
      <div className="med-chips">{conditions.map(item => {
        const on = profile.conditions.includes(item.id)
        return <button key={item.id} type="button" aria-pressed={on} className={'fam-btn fam-pill ' + (on ? 'fam-primary' : 'fam-secondary')}
          onClick={() => change(current => ({ ...current, conditions: toggle(current.conditions, item.id) }))}>{on && <Check aria-hidden="true" />}{item.name[language]}</button>
      })}</div>
      <label className="med-field">{t.otherIllnesses}<input value={profile.otherConditions} onChange={event => change(current => ({ ...current, otherConditions: event.target.value.slice(0, 200) }))} /></label>
    </section>

    <section className="fam-section" aria-labelledby="med-allergy">
      <h2 className="fam-heading" id="med-allergy"><ShieldAlert aria-hidden="true" />{t.allergiesTitle}</h2>
      <div className="med-chips">{allergies.map(item => {
        const on = profile.allergies.includes(item.id)
        return <button key={item.id} type="button" aria-pressed={on} className={'fam-btn fam-pill ' + (on ? 'fam-primary' : 'fam-secondary')}
          onClick={() => change(current => ({ ...current, allergies: toggle(current.allergies, item.id) }))}>{on && <Check aria-hidden="true" />}{item.name[language]}</button>
      })}</div>
      <label className="med-field">{t.otherAllergies}<input value={profile.otherAllergies} onChange={event => change(current => ({ ...current, otherAllergies: event.target.value.slice(0, 200) }))} /></label>
    </section>

    <section className="fam-section" aria-labelledby="med-my">
      <h2 className="fam-heading" id="med-my"><Pill aria-hidden="true" />{t.myMeds}</h2>
      {removed && removeSecondsLeft > 0 && <div className="fam-card fam-notice">
        <p className="fam-notice-text">{t.removed(displayName(removed.item, language))}</p>
        <button type="button" className="fam-btn fam-secondary" onClick={undoRemove}>{t.undo}</button>
        <p className="pay-undo">{t.undoLeft(removeSecondsLeft)}</p>
      </div>}
      <ul className="fam-list med-plain-list">{profile.medicines.map(item => {
        const left = daysLeft(item)
        return <li key={item.id} className={'fam-card med-mine' + (left <= 5 ? ' fam-attention' : '')}>
          <div className="med-mine-head">
            <span className="pay-icon"><Pill aria-hidden="true" /></span>
            <strong>{displayName(item, language)}</strong>
          </div>
          <label className="med-field">{t.dose}<input value={item.dose} onChange={event => editMedicine(item.id, { dose: event.target.value.slice(0, 60) })} /></label>
          <SlotToggles language={language} label={t.when} value={item.slots} onChange={value => editMedicine(item.id, { slots: value })} />
          <PillStepper id={`pills-${item.id}`} label={t.pills} value={item.pillsLeft} onChange={value => editMedicine(item.id, { pillsLeft: value })} />
          {Number.isFinite(left) && <p className={left <= 5 ? 'pay-warning' : 'med-small'}>{left <= 5 && <AlertTriangle aria-hidden="true" />}{t.lasts(left)}</p>}
          <button type="button" className="fam-btn fam-secondary fam-small med-remove" onClick={() => remove(item)}><Trash2 aria-hidden="true" />{t.remove}: {displayName(item, language)}</button>
        </li>
      })}</ul>

      {!adding && <button type="button" className="fam-btn fam-primary" onClick={() => setAdding(true)}><Plus aria-hidden="true" />{t.addMed}</button>}
      {adding && !draft && <div className="fam-card med-search">
        <label htmlFor="med-add-search">{t.addSearch}</label>
        <input id="med-add-search" value={search} autoComplete="off" onChange={event => setSearch(event.target.value)} />
        {matches.map(item => <button key={item.id} type="button" className="fam-btn fam-secondary med-option" onClick={() => startDraft(item.id, item.name.hy)}>
          <span><strong>{item.name[language]}</strong><small>{item.pack[language]}</small></span></button>)}
        {search.trim().length >= 2 && <button type="button" className="fam-btn fam-secondary" onClick={() => startDraft(undefined, search.trim().slice(0, 60))}>{t.addFree(search.trim().slice(0, 60))}</button>}
        <button type="button" className="fam-btn fam-secondary" onClick={() => { setAdding(false); setSearch('') }}>{t.cancel}</button>
      </div>}
      {draft && <form className="fam-card med-mine" onSubmit={addDraft}>
        <p className="med-card-title"><Pill aria-hidden="true" />{draftMedicine?.name[language] ?? draft.name}</p>
        {draftMedicine && draftWarnings.length > 0 && <div className="fam-card fam-attention">
          <p className="fam-notice-text"><AlertTriangle aria-hidden="true" />{t.beforeAdd}</p>
          <ul className="med-lines">{draftWarnings.map(item => <li key={item.text.hy} className={item.level === 'high' ? 'med-line-high' : ''}>{item.text[language]}</li>)}</ul>
        </div>}
        <label className="med-field">{t.dose}<input value={draft.dose} onChange={event => setDraft({ ...draft, dose: event.target.value.slice(0, 60) })} /></label>
        <SlotToggles language={language} label={t.when} value={draft.slots} onChange={value => setDraft({ ...draft, slots: value })} />
        <PillStepper id="pills-new" label={t.pills} value={draft.pillsLeft} onChange={value => setDraft({ ...draft, pillsLeft: value })} />
        <div className="fam-actions">
          <button type="submit" className="fam-btn fam-primary" disabled={!draft.slots.length}><Plus aria-hidden="true" />{t.add}</button>
          <button type="button" className="fam-btn fam-secondary" onClick={() => { setDraft(null); setAdding(false) }}>{t.cancel}</button>
        </div>
      </form>}
    </section>

    <section className="fam-section" aria-labelledby="med-doctor">
      <h2 className="fam-heading" id="med-doctor"><Stethoscope aria-hidden="true" />{t.doctorTitle}</h2>
      <div className="fam-card">
        <label className="med-field">{t.doctorName}<input value={profile.doctor.name} onChange={event => change(current => ({ ...current, doctor: { ...current.doctor, name: event.target.value.slice(0, 80) } }))} /></label>
        <label className="med-field">{t.doctorPhone}<input type="tel" value={profile.doctor.phone} onChange={event => change(current => ({ ...current, doctor: { ...current.doctor, phone: event.target.value.slice(0, 30) } }))} /></label>
      </div>
    </section>

    <section className="fam-section" aria-labelledby="med-problems">
      <h2 className="fam-heading" id="med-problems"><NotebookPen aria-hidden="true" />{t.problemsTitle}</h2>
      <label className="med-field"><span className="med-small">{t.problemsHint}</span>
        <textarea rows={4} value={profile.problems} onChange={event => change(current => ({ ...current, problems: event.target.value.slice(0, 1000) }))} /></label>
    </section>
  </section>
}
