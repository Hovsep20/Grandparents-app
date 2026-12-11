import type { StudySession } from './types'

export type SusResult = { code: string; startedAt: number; completedAt: number; score: number; responses: number[] }

export function calculateSusScore(responses: number[]) {
  if (responses.length !== 10 || responses.some(value => !Number.isInteger(value) || value < 1 || value > 5)) return null
  const points = responses.reduce((total, value, index) => total + (index % 2 === 0 ? value - 1 : 5 - value), 0)
  return points * 2.5
}

export function aggregateStudySessions(sessions: StudySession[]) {
  const durations = sessions.map(session => session.activeElapsedMs).filter(duration => duration >= 0)
  const counts = sessions.flatMap(session => session.events).reduce((total, event) => ({ ...total, [event.type]: total[event.type] + 1 }), { touch: 0, voice: 0, navigation: 0 })
  return { sessionCount: sessions.length, averageDurationMs: durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : 0, counts }
}

function csv(value: string | number) {
  const text = String(value)
  return `"${text.replace(/"/g, '""')}"`
}

export function studyCsv(sessions: StudySession[], susResults: SusResult[] = []) {
  const header = ['participant_code', 'started_at', 'ended_at', 'duration_seconds', 'touch_events', 'voice_events', 'navigation_events', 'sus_score', 'sus_responses']
  const rows = sessions.map(session => {
    const events = session.events.reduce((counts, event) => ({ ...counts, [event.type]: counts[event.type] + 1 }), { touch: 0, voice: 0, navigation: 0 })
    const score = susResults.find(result => result.code === session.code && result.startedAt === session.startedAt)
    return [session.code, new Date(session.startedAt).toISOString(), session.endedAt ? new Date(session.endedAt).toISOString() : '', Math.round(session.activeElapsedMs / 1000), events.touch, events.voice, events.navigation, score?.score ?? '', score?.responses.join(';') ?? '']
  })
  return [header, ...rows].map(row => row.map(csv).join(',')).join('\r\n')
}
