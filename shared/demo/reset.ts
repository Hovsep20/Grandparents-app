import { dailyBillStorageKey } from '../data/bills'

export const privateMemoryStorageKey = 'tatik-private-memory-log-v1'
export const familyResetBoundaryKey = 'tatik-demo-feed-reset-at'

export function demoResetKeys(at = new Date()) {
  return [
    dailyBillStorageKey(at),
    'tatik-medicine-reminders-v1',
    'tatik-demo-appointment-v1',
    'tatik-checkin-days-v1',
    'tatik-family-chat-v1',
    'tatik-payments-v1',
    'tatik-health-v1',
  ]
}
