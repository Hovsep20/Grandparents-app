import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Siren } from 'lucide-react'
import type { Language, Medicine } from '../../../../shared/health/medicines'
import { sayText } from '../../voice/sayText'
import { publishFamilyEvent } from '../../services/familySync'
import { medicineCopy } from './copy'

export type MedicineProps = { language: Language; voice: 'female' | 'male'; speed: 'slow' | 'normal'; sharing: boolean }

export const undoSeconds = 10
export const medicineRoutes = {
  today: '/elder/medicine', find: '/elder/medicine/find', ask: '/elder/medicine/ask',
  profile: '/elder/medicine/profile', diary: '/elder/medicine/diary',
} as const

export function BackLink({ language }: { language: Language }) {
  return <Link className="fam-btn fam-secondary fam-small med-back" to={medicineRoutes.today}><ArrowLeft aria-hidden="true" />{medicineCopy(language).back}</Link>
}

/** Speaks text with the app's voice; shows a short notice if no voice could be played. */
export function useSpeaker({ language, voice, speed }: MedicineProps) {
  const [notice, setNotice] = useState('')
  const say = async (text: string) => setNotice(await sayText(text, language, voice, speed) ? '' : medicineCopy(language).noVoice)
  return { say, voiceNotice: notice }
}

/** Ticks so statuses ("due", "missed") and undo countdowns stay current. */
export function useNow(intervalMs: number) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), intervalMs)
    return () => window.clearInterval(timer)
  }, [intervalMs])
  return now
}

/** Number of pills in one pack ("850 մգ, 60 հաբ" → 60), or undefined for gels, drops and powders. */
export function packPills(medicine: Medicine) {
  const match = /(\d+)\s*(հաբ|պատիճ)/u.exec(medicine.pack.hy)
  return match ? Number(match[1]) : undefined
}

export const amd = (value: number, language: Language) => `${new Intl.NumberFormat('ru-RU').format(value)} ${medicineCopy(language).amd}`.replace(/[\s ]/g, ' ')

/** The demo emergency button: records an SOS for the family; never dials a real number. */
export function EmergencyCard({ language, sharing, lines, title }: { language: Language; sharing: boolean; lines: string[]; title: string }) {
  const t = medicineCopy(language)
  const [sent, setSent] = useState(false)
  return <div className="fam-card med-urgent" role="alert">
    <p className="fam-notice-text"><Siren aria-hidden="true" />{title}</p>
    <ul className="med-lines">{lines.map(line => <li key={line}>{line}</li>)}</ul>
    <button type="button" className="fam-btn sos-button" onClick={() => { setSent(true); void publishFamilyEvent('sos', sharing) }}>{t.act.help}</button>
    {sent && <p role="status" className="med-small">{t.sosDone}</p>}
  </div>
}
