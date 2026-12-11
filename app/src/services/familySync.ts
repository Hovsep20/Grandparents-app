import type { FamilyEvent, FamilyEventType } from '../../../shared/data/family-events'

const channelName = 'tatik-family-events'
const channel = typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel(channelName)

function id() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export async function publishFamilyEvent(type: FamilyEventType, sharingEnabled: boolean) {
  const privacyState = type === 'sharing-started' || type === 'sharing-paused'
  if (!sharingEnabled && !privacyState) return
  const draft: FamilyEvent = { id: id(), type, createdAt: new Date().toISOString() }
  channel?.postMessage(draft)
  try {
    const response = await fetch('/api/family/events', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: draft.id, type }),
    })
    if (response.ok) channel?.postMessage(await response.json() as FamilyEvent)
  } catch { /* Same-device BroadcastChannel remains available without the server. */ }
}

export function subscribeFamilyEvents(onEvent: (event: FamilyEvent) => void) {
  const handler = (event: MessageEvent<FamilyEvent>) => {
    if (event.data?.id && event.data?.type) onEvent(event.data)
  }
  if (channel) channel.addEventListener('message', handler)
  let stopped = false
  const poll = async () => {
    try {
      const response = await fetch('/api/family/events')
      if (!response.ok) return
      const events = await response.json() as FamilyEvent[]
      if (!stopped && Array.isArray(events)) events.forEach(onEvent)
    } catch { /* Keep the dashboard responsive when the demo server is offline. */ }
  }
  void poll()
  const timer = window.setInterval(() => void poll(), 5000)
  return () => {
    stopped = true
    window.clearInterval(timer)
    if (channel) channel.removeEventListener('message', handler)
  }
}
