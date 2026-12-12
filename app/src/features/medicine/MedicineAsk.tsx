import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AlertTriangle, BookOpen, Bot, Info, MessageCircleQuestion, NotebookPen, Search, Volume2 } from 'lucide-react'
import { yerevanClock } from '../../../../shared/care/reminders'
import { diarySymptoms, displayName, healthContext, type DiarySymptom, type Profile, type DiaryEntry } from '../../../../shared/health/health'
import {
  allergies, conditions, medicinesInText, offlineAnswer, redFlagIn, symptomGuides, type Language, type SymptomId,
} from '../../../../shared/health/medicines'
import { medicineCopy } from './copy'
import { BackLink, EmergencyCard, medicineRoutes, useSpeaker, type MedicineProps } from './common'
import { useHealth } from './store'

/** Symptoms from the guide that have a matching diary chip. */
const diaryFor: Partial<Record<SymptomId, DiarySymptom>> = { headache: 'headache', dizziness: 'dizziness', pain: 'pain', cold: 'cough', sleep: 'bad-sleep' }

type Ai = { state: 'idle' | 'loading' | 'done' | 'off' | 'skipped'; text?: string }

/** What the local AI may know about the person: names only, nothing that identifies them. */
export function aiContext(profile: Profile, diary: DiaryEntry[], language: Language) {
  const last = [...diary].sort((a, b) => b.day.localeCompare(a.day))[0]
  const measures = last ? [last.sys && last.dia ? `BP ${last.sys}/${last.dia}` : '', last.sugar ? `sugar ${last.sugar} mmol/L` : '',
    last.symptoms.length ? 'symptoms: ' + last.symptoms.map(id => diarySymptoms.find(item => item.id === id)?.name[language]).join(', ') : ''].filter(Boolean).join('; ') : ''
  return {
    conditions: [...profile.conditions.map(id => conditions.find(item => item.id === id)!.name[language]), ...(profile.otherConditions ? [profile.otherConditions] : [])],
    allergies: [...profile.allergies.map(id => allergies.find(item => item.id === id)!.name[language]), ...(profile.otherAllergies ? [profile.otherAllergies] : [])],
    medicines: profile.medicines.map(item => `${displayName(item, language)} ${item.dose}`),
    recent: [measures, profile.problems].filter(Boolean).join('. ').slice(0, 200),
  }
}

/** Short spoken version: the first few sentences, then "the details are on the screen". */
export function shortSpoken(text: string, language: Language) {
  if (text.length <= 260) return text
  const cut = text.slice(0, 260)
  const end = Math.max(cut.lastIndexOf('։'), cut.lastIndexOf('.'))
  return (end > 80 ? cut.slice(0, end + 1) : cut) + ' ' + medicineCopy(language).moreOnScreen
}

export function MedicineAsk(props: MedicineProps) {
  const { language, sharing } = props
  const t = medicineCopy(language)
  const { profile, diary, saveEntry } = useHealth()
  const location = useLocation()
  const navigate = useNavigate()
  const { say, voiceNotice } = useSpeaker(props)
  const [draft, setDraft] = useState('')
  const [asked, setAsked] = useState('')
  const [ai, setAi] = useState<Ai>({ state: 'idle' })
  const [marked, setMarked] = useState<DiarySymptom[]>([])
  const request = useRef(0)
  const context = useMemo(() => healthContext(profile), [profile])
  const answer = useMemo(() => asked ? offlineAnswer(asked, context, language) : null, [asked, context, language])
  const mentioned = asked ? medicinesInText(asked).slice(0, 2) : []
  const guides = asked ? symptomGuides.filter(item => item.words.test(asked) && diaryFor[item.id]) : []

  useEffect(() => {
    const question = (location.state as { question?: string } | null)?.question
    if (!question) return
    navigate(location.pathname, { replace: true, state: null })
    void ask(question)
  }, [location.state])

  async function ask(question: string) {
    const value = question.trim()
    if (!value) return
    setDraft(value)
    setAsked(value)
    setMarked([])
    const id = ++request.current
    if (redFlagIn(value)) { setAi({ state: 'skipped' }); return }
    setAi({ state: 'loading' })
    try {
      const response = await fetch('/api/medicine-ask', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: value.slice(0, 500), language, context: aiContext(profile, diary, language) }),
      })
      const payload = await response.json() as { text?: string }
      if (id !== request.current) return
      setAi(response.ok && payload.text ? { state: 'done', text: payload.text } : { state: 'off' })
    } catch {
      if (id === request.current) setAi({ state: 'off' })
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void ask(draft)
  }

  function markInDiary(symptom: DiarySymptom) {
    const day = yerevanClock().day
    const current = diary.find(item => item.day === day)?.symptoms ?? []
    saveEntry(day, { symptoms: current.includes(symptom) ? current : [...current, symptom] })
    setMarked(list => [...list, symptom])
  }

  const urgent = answer?.cards.filter(card => card.tone === 'urgent') ?? []
  const other = answer?.cards.filter(card => card.tone !== 'urgent') ?? []

  return <section className="fam med">
    <BackLink language={language} />
    <h1>{t.askTitle}</h1>
    <p className="fam-card fam-notice-text med-disclaimer"><Info aria-hidden="true" />{t.notDoctor}</p>

    <form className="fam-card med-search" onSubmit={submit}>
      <label htmlFor="med-question">{t.question}</label>
      <textarea id="med-question" rows={2} value={draft} placeholder={t.questionPlaceholder} onChange={event => setDraft(event.target.value)} />
      <button type="submit" className="fam-btn fam-primary"><MessageCircleQuestion aria-hidden="true" />{t.ask}</button>
    </form>

    {!asked && <section className="fam-section" aria-labelledby="med-examples">
      <h2 className="fam-heading" id="med-examples"><MessageCircleQuestion aria-hidden="true" />{t.examples}</h2>
      <div className="med-chips">{t.exampleList.map(example => <button key={example} type="button" className="fam-btn fam-secondary fam-pill" onClick={() => void ask(example)}>{example}</button>)}</div>
      <p className="med-small">{t.usesProfile}</p>
    </section>}

    {answer && <>
      {urgent.map(card => <EmergencyCard key={card.title} language={language} sharing={sharing} title={card.title} lines={card.lines} />)}

      <section className="fam-section" aria-labelledby="med-guide">
        <div className="fam-heading-row">
          <h2 className="fam-heading" id="med-guide"><BookOpen aria-hidden="true" />{t.guide}</h2>
          <button type="button" className="fam-btn fam-secondary fam-small" onClick={() => void say(answer.spoken + (ai.state === 'done' ? ' ' + ai.text : ''))}><Volume2 aria-hidden="true" />{t.listen}</button>
        </div>
        {other.map(card => <article key={card.title} className={'fam-card ' + (card.tone === 'warn' ? 'fam-attention' : '')}>
          <h3 className="med-card-title">{card.tone === 'warn' && <AlertTriangle aria-hidden="true" />}{card.title}</h3>
          <ul className="med-lines">{card.lines.map(line => <li key={line} className={line.startsWith('⚠') ? 'med-line-high' : ''}>{line.replace(/^⚠ /, '')}</li>)}</ul>
        </article>)}
        {voiceNotice && <p className="fam-card fam-notice" role="status">{voiceNotice}</p>}
      </section>

      <section className="fam-section" aria-labelledby="med-ai">
        <h2 className="fam-heading" id="med-ai"><Bot aria-hidden="true" />{t.aiTitle}</h2>
        {ai.state === 'loading' && <p className="fam-card" role="status" aria-busy="true">{t.aiThinking}</p>}
        {ai.state === 'done' && <article className="fam-card med-ai-answer"><p>{ai.text}</p><p className="med-small"><Info aria-hidden="true" />{t.aiCheck}</p></article>}
        {ai.state === 'off' && <p className="fam-card med-small" role="status">{t.aiOff}</p>}
        {ai.state === 'skipped' && <p className="fam-card med-small" role="status">{t.aiSkipped}</p>}
      </section>

      {(mentioned.length > 0 || guides.length > 0) && <div className="fam-section">
        {mentioned.map(item => <button key={item.id} type="button" className="fam-btn fam-secondary" onClick={() => navigate(medicineRoutes.find, { state: { medicineId: item.id } })}>
          <Search aria-hidden="true" />{t.findIt(item.name[language])}</button>)}
        {guides.map(guide => {
          const symptom = diaryFor[guide.id]!
          const name = diarySymptoms.find(item => item.id === symptom)!.name[language]
          return marked.includes(symptom)
            ? <p key={guide.id} className="fam-card fam-success" role="status">{t.inDiary}</p>
            : <button key={guide.id} type="button" className="fam-btn fam-secondary" onClick={() => markInDiary(symptom)}><NotebookPen aria-hidden="true" />{t.toDiary(name)}</button>
        })}
      </div>}
    </>}
  </section>
}
