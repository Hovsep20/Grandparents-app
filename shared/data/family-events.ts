export const familyEventTypes = [
  'payment', 'payment-approval', 'voice-message', 'scam-alert', 'calm-mode', 'calm-release',
  'missed-medicine', 'sos', 'document', 'check-in', 'memory-log', 'call',
  'sharing-started', 'sharing-paused',
] as const

export type FamilyEventType = typeof familyEventTypes[number]
export type FamilyEvent = { id: string; type: FamilyEventType; createdAt: string }

export function isFamilyEventType(value: unknown): value is FamilyEventType {
  return typeof value === 'string' && familyEventTypes.includes(value as FamilyEventType)
}
