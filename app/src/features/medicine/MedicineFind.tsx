import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, Clock3, Footprints, House, LocateFixed, MapPin, PackageCheck, Pill, Search, Send, ShieldCheck, ShoppingBag, Truck, Volume2 } from 'lucide-react'
import { familyGroupId, type ChatMessage } from '../../../../shared/chat/chat'
import { daysLeft, healthContext, type Profile } from '../../../../shared/health/health'
import { checkMedicine, medicineById, searchMedicines, type Language, type Medicine } from '../../../../shared/health/medicines'
import {
  cheapest, deliveryFeeAmd, demoHome, distanceKm, findMedicine, hoursText, reservationCode, type PharmacyResult,
} from '../../../../shared/health/pharmacies'
import { useChat } from '../FamilyChat'
import { medicineCopy } from './copy'
import { amd, BackLink, medicineRoutes, packPills, undoSeconds, useNow, useSpeaker, type MedicineProps } from './common'
import { useHealth, type Reservation } from './store'

type Place = { lat: number; lng: number; here: boolean }
const firstShown = 3

/** Spoken answer for "where can I find metformin": the nearest open pharmacy that has it. */
export function findSentence(medicineId: string, language: Language, at = new Date()) {
  const t = medicineCopy(language)
  const medicine = medicineById(medicineId)!
  const best = findMedicine(medicineId, demoHome, at).find(item => item.inStock)
  if (!best) return t.findNoneSpeech(medicine.name[language])
  const km = best.km.toFixed(1).replace('.', language === 'hy' ? '.' : ',')
  return t.findSpeech(medicine.name[language], best.pharmacy.name[language], km, best.walk, String(best.priceAmd))
}

const own = (profile: Profile, medicineId: string) => profile.medicines.find(item => item.medicineId === medicineId)

export function MedicineFind(props: MedicineProps) {
  const { language } = props
  const t = medicineCopy(language)
  const { profile, reserve, cancelReservation, updateProfile } = useHealth()
  const sendToChat = useChat(state => state.send)
  const location = useLocation()
  const navigate = useNavigate()
  const now = useNow(1000)
  const { say, voiceNotice } = useSpeaker(props)
  const [query, setQuery] = useState('')
  const [searched, setSearched] = useState('')
  const [selected, setSelected] = useState<string | null>(() => (location.state as { medicineId?: string } | null)?.medicineId ?? null)
  const [from, setFrom] = useState<Place>({ ...demoHome, here: false })
  const [locating, setLocating] = useState<'' | 'busy' | 'far' | 'failed'>('')
  const [showAll, setShowAll] = useState(false)
  const [done, setDone] = useState<Reservation | null>(null)
  const [notice, setNotice] = useState('')
  const [sent, setSent] = useState(false)
  const [restocked, setRestocked] = useState(false)

  // Voice ("Where can I find metformin?") and suggestions open this page with a medicine already chosen.
  useEffect(() => {
    const requested = (location.state as { medicineId?: string } | null)?.medicineId
    if (!requested) return
    navigate(location.pathname, { replace: true, state: null })
    choose(requested)
  }, [location.state])

  const medicine = selected ? medicineById(selected) : undefined
  const results = useMemo(() => medicine ? findMedicine(medicine.id, from, now) : [], [medicine, from, Math.floor(now.getTime() / 60000)])
  const matches = searched ? searchMedicines(searched).slice(0, 5) : []
  const runningLow = profile.medicines.filter(item => item.medicineId && daysLeft(item) <= 5)
  const mine = profile.medicines.filter(item => item.medicineId && daysLeft(item) > 5)

  function choose(id: string) {
    setSelected(id)
    setQuery('')
    setSearched('')
    setShowAll(false)
    setDone(null)
    setNotice('')
    setSent(false)
    setRestocked(false)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = query.trim()
    setSearched(value)
    setSelected(null)
    const found = searchMedicines(value)
    if (found.length === 1) choose(found[0]!.id)
  }

  function locate() {
    if (!('geolocation' in navigator)) { setLocating('failed'); return }
    setLocating('busy')
    navigator.geolocation.getCurrentPosition(position => {
      const here = { lat: position.coords.latitude, lng: position.coords.longitude }
      if (distanceKm(here, demoHome) > 30) { setFrom({ ...demoHome, here: false }); setLocating('far'); return }
      setFrom({ ...here, here: true })
      setLocating('')
    }, () => { setFrom({ ...demoHome, here: false }); setLocating('failed') }, { timeout: 10000, maximumAge: 300000 })
  }

  function book(result: PharmacyResult, kind: Reservation['kind']) {
    const at = new Date()
    const reservation: Reservation = {
      id: `${result.pharmacy.id}-${result.priceAmd}-${at.getTime()}`, pharmacyId: result.pharmacy.id, medicineId: medicine!.id,
      code: reservationCode(result.pharmacy.id, medicine!.id, at), kind, createdAt: at.toISOString(),
    }
    reserve(reservation)
    setDone(reservation)
    setSent(false)
    void say(t.reservedSpeech(medicine!.name[language], result.pharmacy.name[language], reservation.code.split('').join(' ')))
  }

  function askFamily(best: PharmacyResult | undefined) {
    const place = best ? `${best.pharmacy.name[language]}, ${best.pharmacy.address[language]}` : '—'
    const message: ChatMessage = { id: `buy-${medicine!.id}-${Date.now()}`, from: 'me', kind: 'text', text: t.familyBuy(medicine!.name[language], medicine!.pack[language], place), createdAt: new Date().toISOString() }
    sendToChat(familyGroupId, message)
    setNotice(t.askedFamily)
  }

  function restock(item: Medicine) {
    const count = packPills(item)
    if (!count) return
    updateProfile(profile => ({ ...profile, medicines: profile.medicines.map(entry => entry.medicineId === item.id ? { ...entry, pillsLeft: entry.pillsLeft + count } : entry) }))
    setRestocked(true)
  }

  if (done && medicine) {
    const result = results.find(item => item.pharmacy.id === done.pharmacyId)!
    const secondsLeft = Math.max(0, undoSeconds - Math.floor((now.getTime() - new Date(done.createdAt).getTime()) / 1000))
    const count = packPills(medicine)
    const total = result.priceAmd + (done.kind === 'delivery' ? deliveryFeeAmd : 0)
    return <section className="fam med">
      <h1>{done.kind === 'pickup' ? t.reservedTitle : t.deliveryTitle}</h1>
      <div className="fam-card fam-success" role="status">
        <p className="fam-notice-text"><CheckCircle2 aria-hidden="true" />{medicine.name[language]} · {medicine.pack[language]}</p>
        {done.kind === 'pickup' && <p className="med-code"><small>{t.code}</small><strong>{done.code}</strong></p>}
        <dl className="pay-details">
          <div><dt>{result.pharmacy.name[language]}</dt><dd>{result.pharmacy.address[language]}</dd></div>
          <div><dt>{t.hours}</dt><dd>{hoursText(result.pharmacy, language)}</dd></div>
          <div><dt>{t.total}</dt><dd><strong>{amd(total, language)}</strong></dd></div>
        </dl>
        <p className="med-small">{done.kind === 'pickup' ? t.showCode : t.deliveryNote}</p>
      </div>
      {voiceNotice && <p className="fam-card fam-notice" role="status">{voiceNotice}</p>}
      {sent && <p className="fam-card fam-success" role="status">{t.sentFamily}</p>}
      {restocked && count && <p className="fam-card fam-success" role="status">{t.boughtDone(count)}</p>}
      <div className="fam-section">
        {secondsLeft > 0 && <>
          <button type="button" className="fam-btn fam-secondary" onClick={() => { cancelReservation(done.id); setDone(null) }}>{t.undo}</button>
          <p className="pay-undo">{t.undoLeft(secondsLeft)}</p>
        </>}
        <button type="button" className="fam-btn fam-primary" onClick={() => navigate(medicineRoutes.today)}>{t.done}</button>
        <div className="fam-actions">
          <button type="button" className="fam-btn fam-secondary" disabled={sent} onClick={() => {
            sendToChat(familyGroupId, { id: `reserved-${done.id}`, from: 'me', kind: 'text', text: t.familyReserved(medicine.name[language], result.pharmacy.name[language], done.code), createdAt: new Date().toISOString() })
            setSent(true)
          }}><Send aria-hidden="true" />{t.sendFamily}</button>
          <button type="button" className="fam-btn fam-secondary" onClick={() => void say(t.reservedSpeech(medicine.name[language], result.pharmacy.name[language], done.code.split('').join(' ')))}><Volume2 aria-hidden="true" />{t.listen}</button>
        </div>
        {own(profile, medicine.id) && count && !restocked && <button type="button" className="fam-btn fam-secondary" onClick={() => restock(medicine)}><PackageCheck aria-hidden="true" />{t.bought(count)}</button>}
      </div>
      <p className="pay-demo">{t.demo}</p>
    </section>
  }

  const inStock = results.filter(item => item.inStock)
  const outOfStock = results.filter(item => !item.inStock)
  const shown = showAll ? inStock : inStock.slice(0, firstShown)
  const best = inStock.find(item => item.open) ?? inStock[0]
  const cheap = cheapest(results)
  const mineEntry = medicine ? own(profile, medicine.id) : undefined
  const context = healthContext(profile)
  const warnings = medicine && !mineEntry ? checkMedicine(medicine, context) : []

  return <section className="fam med">
    <BackLink language={language} />
    <h1>{t.findTitle}</h1>

    <form className="fam-card med-search" onSubmit={submit} role="search">
      <label htmlFor="med-find-query">{t.searchLabel}</label>
      <input id="med-find-query" value={query} placeholder={t.searchPlaceholder} autoComplete="off" onChange={event => setQuery(event.target.value)} />
      <button type="submit" className="fam-btn fam-primary"><Search aria-hidden="true" />{t.search}</button>
    </form>

    {searched && !medicine && <section className="fam-section" aria-labelledby="med-matches">
      <h2 className="fam-heading" id="med-matches"><Pill aria-hidden="true" />{t.choose}</h2>
      {matches.length === 0 && <p className="fam-card fam-attention">{t.nothing}</p>}
      <ul className="fam-list med-plain-list">{matches.map(item => <li key={item.id}>
        <button type="button" className="fam-btn fam-secondary med-option" onClick={() => choose(item.id)}>
          <span><strong>{item.name[language]}</strong><small>{item.pack[language]} · {item.use[language]}</small></span>
        </button>
      </li>)}</ul>
    </section>}

    {!searched && !medicine && <>
      {runningLow.length > 0 && <section className="fam-section" aria-labelledby="med-low">
        <h2 className="fam-heading" id="med-low"><AlertTriangle aria-hidden="true" />{t.running}</h2>
        <ul className="fam-list med-plain-list">{runningLow.map(item => <li key={item.id}>
          <button type="button" className="fam-btn fam-primary med-option" onClick={() => choose(item.medicineId!)}>
            <span><strong>{medicineById(item.medicineId!)?.name[language] ?? item.name}</strong><small>{t.pillsLeft(item.pillsLeft)}</small></span>
          </button>
        </li>)}</ul>
      </section>}
      {mine.length > 0 && <section className="fam-section" aria-labelledby="med-mine">
        <h2 className="fam-heading" id="med-mine"><Pill aria-hidden="true" />{t.mine}</h2>
        <div className="med-chips">{mine.map(item => <button key={item.id} type="button" className="fam-btn fam-secondary fam-pill" onClick={() => choose(item.medicineId!)}>
          {medicineById(item.medicineId!)?.name[language] ?? item.name}</button>)}</div>
      </section>}
    </>}

    {medicine && <>
      <article className="fam-card med-info">
        <h2>{medicine.name[language]}</h2>
        <p className="med-small">{medicine.pack[language]}</p>
        <p>{medicine.use[language]}</p>
        {medicine.prescription && <p className="pay-warning"><AlertTriangle aria-hidden="true" />{t.prescription}</p>}
        {mineEntry && <p className="pay-approved"><CheckCircle2 aria-hidden="true" />{t.yourMedicine(mineEntry.pillsLeft)}</p>}
      </article>

      {!mineEntry && <div className={'fam-card ' + (warnings.length ? 'fam-attention' : 'fam-success')}>
        <p className="fam-notice-text">{warnings.length ? <AlertTriangle aria-hidden="true" /> : <ShieldCheck aria-hidden="true" />}{warnings.length ? t.forYouWarnings : t.noWarnings}</p>
        {warnings.length > 0 && <ul className="med-lines">{warnings.map(item => <li key={item.text.hy} className={item.level === 'high' ? 'med-line-high' : ''}>{item.text[language]}</li>)}</ul>}
      </div>}

      <section className="fam-section" aria-labelledby="med-where">
        <h2 className="fam-heading" id="med-where"><MapPin aria-hidden="true" />{t.pharmacies}</h2>
        <div className="fam-card med-from-card">
          <p className="med-from">{from.here ? <LocateFixed aria-hidden="true" /> : <House aria-hidden="true" />}{t.from}: <strong>{from.here ? t.hereNow : demoHome.name[language]}</strong></p>
          {!from.here && <button type="button" className="fam-btn fam-secondary fam-small" onClick={locate} disabled={locating === 'busy'}><LocateFixed aria-hidden="true" />{locating === 'busy' ? t.locating : t.useLocation}</button>}
        </div>
        {(locating === 'far' || locating === 'failed') && <p className="fam-card fam-notice" role="status">{locating === 'far' ? t.locationFar : t.locationFailed}</p>}
        {inStock.length > 0 && !inStock.some(item => item.open) && <p className="fam-card fam-attention" role="status">{t.noneOpen}</p>}
        <ul className="fam-list med-plain-list">{shown.map(result => {
          const tags = [result === best && (result.open ? t.nearestOpen : t.nearest), result === cheap && t.cheapest].filter(Boolean) as string[]
          return <li key={result.pharmacy.id} className={'fam-card med-pharmacy' + (result === best ? ' med-best' : '')}>
            <div className="pay-bill-head">
              <span className="pay-icon"><ShoppingBag aria-hidden="true" /></span>
              <span className="pay-bill-text"><strong>{result.pharmacy.name[language]}</strong><span>{result.pharmacy.address[language]}</span></span>
              <strong className="pay-amount">{amd(result.priceAmd, language)}</strong>
            </div>
            {tags.length > 0 && <p className="med-tags">{tags.map(tag => <span key={tag} className="med-tag">{tag}</span>)}</p>}
            <p className="pay-due"><Footprints aria-hidden="true" />{result.km.toFixed(1)} {t.km} · {t.walk(result.walk)}</p>
            <p className={'pay-due ' + (result.open ? 'med-open' : 'pay-due-soon')}><Clock3 aria-hidden="true" />{result.open ? t.open : t.closed} · {hoursText(result.pharmacy, language)}</p>
            <div className="fam-section">
              <button type="button" className="fam-btn fam-primary" onClick={() => book(result, 'pickup')}><PackageCheck aria-hidden="true" />{t.reserve}</button>
              {result.pharmacy.delivery && <button type="button" className="fam-btn fam-secondary" onClick={() => book(result, 'delivery')}><Truck aria-hidden="true" />{t.deliver(amd(deliveryFeeAmd, language))}</button>}
            </div>
          </li>
        })}</ul>
        {inStock.length > firstShown && !showAll && <button type="button" className="fam-btn fam-secondary fam-small med-more" onClick={() => setShowAll(true)}>{t.more(inStock.length - firstShown)}</button>}
        {outOfStock.length > 0 && <p className="med-small">{t.noStock(outOfStock.length)}: {outOfStock.map(item => item.pharmacy.name[language]).join(', ')}</p>}
      </section>

      <div className="fam-section">
        <button type="button" className="fam-btn fam-secondary" onClick={() => void say(findSentence(medicine.id, language, now))}><Volume2 aria-hidden="true" />{t.listen}</button>
        <button type="button" className="fam-btn fam-secondary" onClick={() => askFamily(best)}><Send aria-hidden="true" />{t.askFamily}</button>
        {notice && <p className="fam-card fam-success" role="status">{notice}</p>}
        {voiceNotice && <p className="fam-card fam-notice" role="status">{voiceNotice}</p>}
      </div>
    </>}
    <p className="pay-demo">{t.demo}</p>
  </section>
}
