import { useMemo, useState, type FormEvent } from 'react'
import { Download, Gauge } from 'lucide-react'
import { aggregateStudySessions, calculateSusScore, studyCsv, type SusResult } from '../../../shared/study/metrics'
import type { StudySession } from '../../../shared/study/types'

const resultKey = 'tatik-study-sus-results-v1'
function loadResults(): SusResult[] {
  try { const saved = JSON.parse(localStorage.getItem(resultKey) || '[]'); return Array.isArray(saved) ? saved : [] } catch { return [] }
}

const labels = {
  hy: {
    title: 'Արդյունքներ և SUS', sessions: 'Սեանսներ', average: 'Միջին տևողություն', events: 'Գրանցված իրադարձություններ',
    touch: 'Հպումներ', voice: 'Ձայն', navigation: 'Անցումներ', questionnaire: 'SUS հարցաշար', choose: 'Ընտրել ավարտված սեանսը',
    scale: '1՝ լիովին համաձայն չեմ · 5՝ լիովին համաձայն եմ', save: 'Հաշվել SUS միավորը', score: 'SUS արդյունք',
    download: 'Ներբեռնել CSV', noSessions: 'Ավարտված սեանսներ դեռ չկան։', questions: [
      'Կցանկանայի հաճախ օգտագործել այս համակարգը։', 'Համակարգն ինձ ավելորդ բարդ թվաց։', 'Համակարգը հեշտ էր օգտագործել։',
      'Համակարգն օգտագործելու համար տեխնիկական աջակցություն կպահանջվեր։', 'Համակարգի բաժինները լավ էին փոխկապակցված։', 'Համակարգում չափազանց շատ անհամապատասխանություններ կային։',
      'Կարծում եմ՝ մարդկանց մեծ մասը արագ կսովորի օգտագործել այն։', 'Համակարգն օգտագործելը անհարմար էր։', 'Օգտագործելիս վստահ էի զգում ինձ։', 'Մինչև օգտագործելը շատ բան պետք էր սովորել։',
    ],
  },
  ru: {
    title: 'Результаты и SUS', sessions: 'Сессии', average: 'Средняя длительность', events: 'Записанные события',
    touch: 'Касания', voice: 'Голос', navigation: 'Переходы', questionnaire: 'Опрос SUS', choose: 'Выберите завершённую сессию',
    scale: '1 — совершенно не согласен · 5 — полностью согласен', save: 'Рассчитать SUS', score: 'Результат SUS',
    download: 'Скачать CSV', noSessions: 'Завершённых сессий пока нет.', questions: [
      'Я хотел бы часто пользоваться этой системой.', 'Система показалась мне излишне сложной.', 'Системой было легко пользоваться.',
      'Для работы с системой мне понадобилась бы техническая помощь.', 'Разделы системы хорошо связаны между собой.', 'В системе было слишком много несогласованности.',
      'Большинство людей быстро научится пользоваться системой.', 'Пользоваться системой было неудобно.', 'Я чувствовал себя уверенно при работе с системой.', 'Перед началом работы мне пришлось бы многому научиться.',
    ],
  },
}

export function StudyInsights({ sessions, language }: { sessions: StudySession[]; language: 'hy' | 'ru' }) {
  const t = labels[language]
  const completed = sessions.filter(session => session.endedAt !== null)
  const [selected, setSelected] = useState('')
  const [responses, setResponses] = useState<number[]>(Array(10).fill(0))
  const [results, setResults] = useState<SusResult[]>(loadResults)
  const [score, setScore] = useState<number | null>(null)
  const metrics = useMemo(() => aggregateStudySessions(sessions), [sessions])
  const selectedSession = completed.find(session => `${session.code}:${session.startedAt}` === selected)

  function saveSus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedSession) return
    const result = calculateSusScore(responses)
    if (result === null) return
    const item: SusResult = { code: selectedSession.code, startedAt: selectedSession.startedAt, completedAt: Date.now(), score: result, responses }
    const next = [...results.filter(existing => existing.code !== item.code || existing.startedAt !== item.startedAt), item]
    setResults(next)
    localStorage.setItem(resultKey, JSON.stringify(next))
    setScore(result)
  }

  function downloadCsv() {
    const blob = new Blob([studyCsv(sessions, results)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'tatik-study-results.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const maxEvents = Math.max(metrics.counts.touch, metrics.counts.voice, metrics.counts.navigation, 1)
  const average = Math.round(metrics.averageDurationMs / 60000)
  return <section className="study-insights">
    <h2><Gauge aria-hidden="true" />{t.title}</h2>
    <div className="study-metric-grid"><article><strong>{metrics.sessionCount}</strong><span>{t.sessions}</span></article><article><strong>{average} min</strong><span>{t.average}</span></article></div>
    <h3>{t.events}</h3>
    {([[t.touch, metrics.counts.touch], [t.voice, metrics.counts.voice], [t.navigation, metrics.counts.navigation]] as const).map(([label, count]) => <div className="metric-bar" key={label}><div><span>{label}</span><strong>{count}</strong></div><span className="metric-track"><span style={{ width: `${(count / maxEvents) * 100}%` }} /></span></div>)}
    <form className="sus-form" onSubmit={saveSus}><h3>{t.questionnaire}</h3>
      {completed.length === 0 ? <p>{t.noSessions}</p> : <>
        <label>{t.choose}<select required value={selected} onChange={event => { setSelected(event.target.value); setScore(null) }}><option value=""></option>{completed.map(session => <option key={`${session.code}:${session.startedAt}`} value={`${session.code}:${session.startedAt}`}>{session.code} · {new Date(session.startedAt).toLocaleDateString(language === 'hy' ? 'hy-AM' : 'ru-RU')}</option>)}</select></label>
        <p>{t.scale}</p>
        {t.questions.map((question, index) => <fieldset className="sus-item" key={question}><legend>{index + 1}. {question}</legend><div>{[1, 2, 3, 4, 5].map(value => <label key={value}><input type="radio" name={`sus-${index}`} value={value} checked={responses[index] === value} onChange={() => setResponses(current => current.map((item, itemIndex) => itemIndex === index ? value : item))} required />{value}</label>)}</div></fieldset>)}
        <button className="yes-button" type="submit">{t.save}</button>
        {score !== null && <p className="care-notice" role="status">{t.score}: <strong>{score}/100</strong></p>}
      </>}
    </form>
    <button className="study-export" type="button" onClick={downloadCsv} disabled={!sessions.length}><Download aria-hidden="true" />{t.download}</button>
  </section>
}
