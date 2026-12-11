import { describe, expect, it } from 'vitest'
import { appendStudyEvent, canStartStudySession, createStudySession, elapsedStudyMs, finishStudySession, isValidParticipantCode, pauseStudySession, resumeStudySession } from '../services/studyLogger'

describe('consented coded study sessions', () => {
  it('accepts only short non-name coded identifiers', () => {
    expect(isValidParticipantCode('P-2048')).toBe(true)
    expect(isValidParticipantCode('Joe Smith')).toBe(false)
    expect(isValidParticipantCode('abc')).toBe(false)
  })

  it('requires both consent and a valid code before starting', () => {
    expect(canStartStudySession('P-2048', false)).toBe(false)
    expect(canStartStudySession('abc', true)).toBe(false)
    expect(canStartStudySession('P-2048', true)).toBe(true)
  })

  it('counts active time while excluding a pause', () => {
    const started = createStudySession('P-2048', 1000)
    const paused = pauseStudySession(started, 6000)
    expect(elapsedStudyMs(paused, 9000)).toBe(5000)
    const resumed = resumeStudySession(paused, 9000)
    expect(elapsedStudyMs(resumed, 12000)).toBe(8000)
  })

  it('stores only event categories and elapsed time, not transcripts', () => {
    const session = appendStudyEvent(createStudySession('P-2048', 1000), 'voice', 4000)
    expect(session.events).toEqual([{ type: 'voice', elapsedMs: 3000 }])
    expect(JSON.stringify(session)).not.toContain('transcript')
  })

  it('stops accepting events after a session is finished', () => {
    const finished = finishStudySession(createStudySession('P-2048', 1000), 5000)
    expect(appendStudyEvent(finished, 'touch', 6000).events).toHaveLength(0)
  })
})
