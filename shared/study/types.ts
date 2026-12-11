export type StudyEventType = 'touch' | 'voice' | 'navigation'
export type StudyEvent = { type: StudyEventType; elapsedMs: number }
export type StudySession = {
  code: string; startedAt: number; activeElapsedMs: number; runningSince: number | null;
  endedAt: number | null; events: StudyEvent[]
}
