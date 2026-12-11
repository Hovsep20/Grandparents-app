import type { StudyEventType, StudySession } from '../../../shared/study/types'
export type { StudyEventType, StudySession } from '../../../shared/study/types'

export const studySessionKey = 'tatik-study-session-v1'
export const studyHistoryKey = 'tatik-study-session-history-v1'

export function isValidParticipantCode(code: string) {
  return /^P-[a-zA-Z0-9]{2,14}$/.test(code.trim())
}

export function canStartStudySession(code: string, consent: boolean) {
  return consent && isValidParticipantCode(code)
}

export function createStudySession(code: string, now = Date.now()): StudySession {
  return { code: code.trim(), startedAt: now, activeElapsedMs: 0, runningSince: now, endedAt: null, events: [] }
}

export function elapsedStudyMs(session: StudySession, now = Date.now()) {
  return session.activeElapsedMs + (session.runningSince === null ? 0 : Math.max(0, now - session.runningSince))
}

export function pauseStudySession(session: StudySession, now = Date.now()): StudySession {
  if (session.runningSince === null || session.endedAt !== null) return session
  return { ...session, activeElapsedMs: elapsedStudyMs(session, now), runningSince: null }
}

export function resumeStudySession(session: StudySession, now = Date.now()): StudySession {
  if (session.runningSince !== null || session.endedAt !== null) return session
  return { ...session, runningSince: now }
}

export function finishStudySession(session: StudySession, now = Date.now()): StudySession {
  if (session.endedAt !== null) return session
  const elapsed = elapsedStudyMs(session, now)
  return { ...session, activeElapsedMs: elapsed, runningSince: null, endedAt: now }
}

export function appendStudyEvent(session: StudySession, type: StudyEventType, now = Date.now()): StudySession {
  if (session.runningSince === null || session.endedAt !== null) return session
  return { ...session, events: [...session.events, { type, elapsedMs: elapsedStudyMs(session, now) }] }
}

export function readStudySession(): StudySession | null {
  try {
    const saved = localStorage.getItem(studySessionKey)
    if (!saved) return null
    const session = JSON.parse(saved) as StudySession
    return session && isValidParticipantCode(session.code) && Array.isArray(session.events) ? session : null
  } catch { return null }
}

export function readStudyHistory(): StudySession[] {
  try {
    const saved = localStorage.getItem(studyHistoryKey)
    if (!saved) return []
    const history = JSON.parse(saved) as StudySession[]
    return Array.isArray(history) ? history.filter(session => session && isValidParticipantCode(session.code) && Array.isArray(session.events)) : []
  } catch { return [] }
}

function store(session: StudySession) {
  try {
    localStorage.setItem(studySessionKey, JSON.stringify(session))
    const history = readStudyHistory()
    const existing = history.findIndex(item => item.code === session.code && item.startedAt === session.startedAt)
    if (existing >= 0) history[existing] = session
    else history.push(session)
    localStorage.setItem(studyHistoryKey, JSON.stringify(history.slice(-200)))
  } catch { /* Study logging stays local and optional. */ }
}

export function beginStudySession(code: string) {
  const session = createStudySession(code)
  store(session)
  return session
}

export function updateStudySession(update: (session: StudySession) => StudySession) {
  const session = readStudySession()
  if (!session) return null
  const next = update(session)
  store(next)
  return next
}

export function recordStudyEvent(type: StudyEventType) {
  return updateStudySession(session => appendStudyEvent(session, type))
}
