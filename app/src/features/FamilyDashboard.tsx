import { useEffect, useState } from 'react'
import { Bell, HeartPulse, Pill, ShieldCheck } from 'lucide-react'
import { isFamilyEventType, type FamilyEvent, type FamilyEventType } from '../../../shared/data/family-events'
import { publishFamilyEvent, subscribeFamilyEvents } from '../services/familySync'
import { familyResetBoundaryKey } from '../../../shared/demo/reset'

type Labels = {
  dashboard: string; familyStatus: string; familyCheckin: string; familyPills: string; familyLastCall: string; familyYesterday: string;
  familyFeed: string; familyNoEvents: string; familyPrivacy: string; familySharedInfo: string;
  sharingOn: string; sharingOff: string; sharingConsent: string; familyRelease: string; familyEvents: Record<FamilyEventType, string>;
}

export function FamilyDashboard({ labels, language, sharing }: { labels: Labels; language: 'hy' | 'ru'; sharing: boolean }) {
  const [events, setEvents] = useState<FamilyEvent[]>([])
  const [familySharing, setFamilySharing] = useState(sharing)
  useEffect(() => setFamilySharing(sharing), [sharing])
  useEffect(() => {
    const receive = (event: FamilyEvent) => {
      if (!isFamilyEventType(event.type)) return
      const boundary = localStorage.getItem(familyResetBoundaryKey)
      if (boundary && Date.parse(event.createdAt) < Date.parse(boundary)) return
      setEvents(current => [event, ...current.filter(item => item.id !== event.id)].slice(0, 30))
      if (event.type === 'sharing-started') setFamilySharing(true)
      if (event.type === 'sharing-paused') setFamilySharing(false)
    }
    const clearDemoFeed = () => setEvents([])
    const clearOnStorageReset = (event: StorageEvent) => { if (event.key === familyResetBoundaryKey) setEvents([]) }
    window.addEventListener('tatik-demo-reset', clearDemoFeed)
    window.addEventListener('storage', clearOnStorageReset)
    const unsubscribe = subscribeFamilyEvents(receive)
    return () => { window.removeEventListener('tatik-demo-reset', clearDemoFeed); window.removeEventListener('storage', clearOnStorageReset); unsubscribe() }
  }, [])
  const timestamp = (value: string) => new Intl.DateTimeFormat(language === 'hy' ? 'hy-AM' : 'ru-RU', {
    timeZone: 'Asia/Yerevan', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short',
  }).format(new Date(value))
  const latestCalmEvent = events.find(event => event.type === 'calm-mode' || event.type === 'calm-release')
  const calmNeedsRelease = familySharing && latestCalmEvent?.type === 'calm-mode'

  return <section className="family-dashboard">
    <header className="family-dashboard-heading"><h1>{labels.dashboard}</h1><span className="prototype-badge">DEMO</span></header>
    <section className="family-status-card">
      <HeartPulse aria-hidden="true" /><div><h2>{labels.familyStatus}</h2>
        <p>{labels.familyCheckin}: 09:12 · {labels.familyPills}: 2/3 · {labels.familyLastCall}: {labels.familyYesterday}</p></div>
    </section>
    <section className="family-feed">
      <h2><Bell aria-hidden="true" />{labels.familyFeed}</h2>
      {events.length === 0 ? <p>{labels.familyNoEvents}</p> : <ul>
        {events.map(event => <li key={event.id}><span>{labels.familyEvents[event.type]}</span><time>{timestamp(event.createdAt)}</time></li>)}
      </ul>}
      {calmNeedsRelease && <button className="family-release" type="button" onClick={() => void publishFamilyEvent('calm-release', familySharing)}>{labels.familyRelease}</button>}
    </section>
    <section className="family-privacy-card">
      <h2><ShieldCheck aria-hidden="true" />{labels.familyPrivacy}</h2>
      <p>{familySharing ? labels.sharingOn : labels.sharingOff}</p>
      <p>{labels.familySharedInfo}</p>
      <p><Pill aria-hidden="true" /> {labels.sharingConsent}</p>
    </section>
  </section>
}
