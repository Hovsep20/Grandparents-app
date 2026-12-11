import { useState } from 'react'
import { AlertTriangle, ChevronLeft, ChevronRight, Phone, ShieldCheck, ShieldX } from 'lucide-react'
import { assessScam } from '../../../shared/scam/rules'
import { getScamSamples, type ScamSample } from '../../../shared/scam/samples'
import { sayText } from '../voice/sayText'
import { publishFamilyEvent } from '../services/familySync'

type Labels = {
  help: string; scamTitle: string; scamDescription: string; scamWarn: string; scamSafe: string;
  scamCallFamily: string; scamBlock: string; scamBlocked: string; scamFamilyAlert: string; scamSafeNote: string; scamBack: string;
  scamIncoming: string; scamDemo: string; previous: string; next: string; scamCallStarted: string; scamContactName: string; scamMessages: Record<string, { sender: string; text: string }>;
}

const pageSize = 4

export function ScamShield({ labels, language, voice, speed, sharing }: {
  labels: Labels; language: 'hy' | 'ru'; voice: 'female' | 'male'; speed: 'slow' | 'normal'; sharing: boolean
}) {
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<ScamSample>()
  const [result, setResult] = useState<'call' | 'blocked'>()
  const scamSamples = getScamSamples(language)
  const pageCount = Math.ceil(scamSamples.length / pageSize)
  const visible = scamSamples.slice(page * pageSize, (page + 1) * pageSize)

  function review(sample: ScamSample) {
    setSelected(sample)
    setResult(undefined)
    if (assessScam(sample).suspicious) {
      void sayText(labels.scamWarn, language, voice, speed)
      void publishFamilyEvent('scam-alert', sharing)
    }
  }

  if (selected) {
    const assessment = assessScam(selected)
    if (!assessment.suspicious) return <section className="scam-safe-result">
      <div className="scam-safe-icon"><ShieldCheck aria-hidden="true" size={38} /></div>
      <h1>{labels.scamSafe}</h1><p className="scam-message">{selected.text}</p>
      <button className="no-button" type="button" onClick={() => setSelected(undefined)}>{labels.scamBack}</button>
    </section>
    if (assessment.suspicious) return <section className="scam-warning" role="alert">
      <div className="scam-warning-icon"><AlertTriangle aria-hidden="true" size={38} /></div>
      <h1>{labels.scamWarn}</h1>
      <p className="scam-message">{selected.text}</p>
      {sharing && <p className="scam-family-alert">{labels.scamFamilyAlert}</p>}
      {result === 'call' ? <p className="scam-result" role="status">{labels.scamCallStarted}</p>
        : result === 'blocked' ? <p className="scam-result" role="status">{labels.scamBlocked}</p> : <div className="scam-actions">
          <button className="scam-call" type="button" onClick={() => { setResult('call'); void publishFamilyEvent('call', sharing) }}>
            <Phone aria-hidden="true" />{labels.scamCallFamily} · {labels.scamContactName}
          </button>
          <button className="no-button" type="button" onClick={() => setResult('blocked')}><ShieldX aria-hidden="true" />{labels.scamBlock}</button>
        </div>}
      <button className="scam-back" type="button" onClick={() => setSelected(undefined)}>{labels.help}</button>
    </section>
  }

  return <section className="scam-list">
    <h1>{labels.scamTitle}</h1><p>{labels.scamDescription}</p>
    <div className="scam-samples" aria-label={labels.scamIncoming}>
      {visible.map(sample => <button className="scam-sample" type="button" key={sample.id} onClick={() => review(sample)}>
        <span><strong>{sample.sender}</strong><small>{sample.text}</small></span><ShieldCheck aria-hidden="true" />
      </button>)}
    </div>
    <div className="scam-pagination">
      <button type="button" aria-label={labels.previous} disabled={page === 0} onClick={() => setPage(value => Math.max(0, value - 1))}><ChevronLeft aria-hidden="true" /></button>
      <span>{page + 1} / {pageCount} · {labels.scamDemo}</span>
      <button type="button" aria-label={labels.next} disabled={page >= pageCount - 1} onClick={() => setPage(value => Math.min(pageCount - 1, value + 1))}><ChevronRight aria-hidden="true" /></button>
    </div>
    <p className="scam-safe-note"><ShieldCheck aria-hidden="true" />{labels.scamSafeNote}</p>
  </section>
}
