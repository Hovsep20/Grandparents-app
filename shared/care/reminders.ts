export type ReminderStatus = 'upcoming' | 'due' | 'missed' | 'taken'

export function reminderStatus(time: string, takenDay: string | null, missedDay: string | null, today: string, nowMinutes: number): ReminderStatus {
  if (takenDay === today) return 'taken'
  if (missedDay === today) return 'missed'
  const [hours, minutes] = time.split(':').map(Number)
  const target = hours * 60 + minutes
  if (nowMinutes >= target + 15) return 'missed'
  if (nowMinutes >= target) return 'due'
  return 'upcoming'
}

export function yerevanClock(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Yerevan', hour: '2-digit', minute: '2-digit', year: 'numeric', month: '2-digit', day: '2-digit', hourCycle: 'h23',
  }).formatToParts(date)
  const get = (type: string) => parts.find(part => part.type === type)?.value || '00'
  return { day: `${get('year')}-${get('month')}-${get('day')}`, minutes: Number(get('hour')) * 60 + Number(get('minute')) }
}
