import { describe, expect, it } from 'vitest'
import { aggregateStudySessions, calculateSusScore, studyCsv } from '../../../shared/study/metrics'
import { createStudySession, appendStudyEvent, finishStudySession } from '../services/studyLogger'

describe('SUS and study exports', () => {
  it('calculates a SUS score from all ten valid answers', () => {
    expect(calculateSusScore(Array(10).fill(3))).toBe(50)
    expect(calculateSusScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 1])).toBe(100)
    expect(calculateSusScore([1, 5, 1, 5, 1, 5, 1, 5, 1, 5])).toBe(0)
  })

  it('rejects incomplete or invalid SUS responses', () => {
    expect(calculateSusScore([3, 3])).toBeNull()
    expect(calculateSusScore([...Array(9).fill(3), 6])).toBeNull()
  })

  it('aggregates session duration and coded events', () => {
    const first = finishStudySession(appendStudyEvent(createStudySession('P-2048', 1000), 'touch', 2000), 6000)
    const second = finishStudySession(appendStudyEvent(createStudySession('P-2049', 1000), 'voice', 4000), 11000)
    expect(aggregateStudySessions([first, second])).toEqual({ sessionCount: 2, averageDurationMs: 7500, counts: { touch: 1, voice: 1, navigation: 0 } })
  })

  it('exports session codes and metrics without notes or transcripts', () => {
    const session = finishStudySession(appendStudyEvent(createStudySession('P-2048', 1000), 'voice', 3000), 5000)
    const output = studyCsv([session])
    expect(output).toContain('participant_code')
    expect(output).toContain('P-2048')
    expect(output).toContain('"1"')
    expect(output.toLowerCase()).not.toContain('transcript')
  })
})
