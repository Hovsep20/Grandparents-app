export function isNoonCheckinDue(minutes: number, checkedInToday: boolean) {
  return minutes >= 12 * 60 && !checkedInToday
}

export function shouldSendMemoryCategory(userOptedIn: boolean, familySharingEnabled: boolean) {
  return userOptedIn && familySharingEnabled
}

export function weeklyCheckinCount(days: string[], recentDays: string[]) {
  const uniqueDays = new Set(days)
  return recentDays.filter(day => uniqueDays.has(day)).length
}
