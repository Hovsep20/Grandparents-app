import { useMemo } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { yerevanClock } from '../../../../shared/care/reminders'
import { checkinStorageKey, withCheckinDay } from '../../../../shared/chat/family-tools'
import {
  demoDiary, demoProfile, healthStorageKey, medicinesAt, slotStatus, slots,
  type DiaryEntry, type DoseLog, type Profile, type Slot,
} from '../../../../shared/health/health'

export type Reservation = {
  id: string
  pharmacyId: string
  medicineId: string
  code: string
  kind: 'pickup' | 'delivery'
  createdAt: string
}

type HealthState = {
  profile: Profile
  diary: DiaryEntry[]
  doses: DoseLog
  reservations: Reservation[]
  updateProfile: (change: (profile: Profile) => Profile) => void
  saveEntry: (day: string, patch: Partial<Omit<DiaryEntry, 'day' | 'updatedAt'>>) => DiaryEntry
  markTaken: (day: string, slot: Slot) => void
  /** Undo "taken" or "skipped"; restoreMissed puts back the automatic "missed" mark so the family is not told twice. */
  undoTaken: (day: string, slot: Slot, restoreMissed: boolean) => void
  markMissed: (day: string, slot: Slot) => void
  skip: (day: string, slot: Slot) => void
  reserve: (reservation: Reservation) => void
  cancelReservation: (id: string) => void
  reset: () => void
}

const fresh = () => ({ profile: demoProfile(), diary: demoDiary(yerevanClock().day), doses: {} as DoseLog, reservations: [] as Reservation[] })
const changePills = (profile: Profile, slot: Slot, by: number): Profile => ({
  ...profile,
  medicines: profile.medicines.map(item => item.slots.includes(slot) ? { ...item, pillsLeft: Math.max(0, item.pillsLeft + by) } : item),
})

export const useHealth = create<HealthState>()(persist((set, get) => ({
  ...fresh(),
  updateProfile: (change) => set(({ profile }) => ({ profile: change(profile) })),
  saveEntry: (day, patch) => {
    const current = get().diary.find(item => item.day === day) ?? { day, symptoms: [], note: '', updatedAt: '' }
    const entry: DiaryEntry = { ...current, ...patch, day, updatedAt: new Date().toISOString() }
    set(({ diary }) => ({ diary: [entry, ...diary.filter(item => item.day !== day)].sort((a, b) => b.day.localeCompare(a.day)).slice(0, 60) }))
    return entry
  },
  markTaken: (day, slot) => {
    if (get().doses[`${day}|${slot}`] === 'taken') return
    set(({ doses, profile }) => ({ doses: { ...doses, [`${day}|${slot}`]: 'taken' }, profile: changePills(profile, slot, -1) }))
  },
  undoTaken: (day, slot, restoreMissed) => {
    const logged = get().doses[`${day}|${slot}`]
    if (logged !== 'taken' && logged !== 'skipped') return
    set(({ doses, profile }) => {
      const next: DoseLog = { ...doses }
      if (restoreMissed) next[`${day}|${slot}`] = 'missed'
      else delete next[`${day}|${slot}`]
      return { doses: next, profile: logged === 'taken' ? changePills(profile, slot, 1) : profile }
    })
  },
  markMissed: (day, slot) => set(({ doses }) => doses[`${day}|${slot}`] ? {} : { doses: { ...doses, [`${day}|${slot}`]: 'missed' } }),
  skip: (day, slot) => set(({ doses }) => doses[`${day}|${slot}`] === 'taken' ? {} : { doses: { ...doses, [`${day}|${slot}`]: 'skipped' } }),
  reserve: (reservation) => set(({ reservations }) => ({ reservations: [reservation, ...reservations].slice(0, 10) })),
  cancelReservation: (id) => set(({ reservations }) => ({ reservations: reservations.filter(item => item.id !== id) })),
  reset: () => set(fresh()),
}), { name: healthStorageKey }))
if (typeof window !== 'undefined') window.addEventListener('tatik-demo-reset', () => useHealth.getState().reset())

/** The daily check-in shared with the Wellbeing card and the family dashboard. */
export function recordCheckinDay(day: string) {
  try {
    const saved = JSON.parse(localStorage.getItem(checkinStorageKey) || '[]') as unknown
    const days = Array.isArray(saved) ? saved.filter((item): item is string => typeof item === 'string') : []
    localStorage.setItem(checkinStorageKey, JSON.stringify(withCheckinDay(days, day)))
  } catch { /* storage full or blocked: the diary entry is still saved */ }
}

/** Times of day with medicines that are due or missed and not yet taken, for the home tile badge and voice. */
export function openSlots(profile: Profile, doses: DoseLog, at = new Date()) {
  const { day, minutes } = yerevanClock(at)
  return slots.filter(slot => medicinesAt(profile, slot).length > 0 && ['due', 'missed'].includes(slotStatus(slot, doses, day, minutes)))
}

export function useMedicineDue(now: Date) {
  const profile = useHealth(state => state.profile)
  const doses = useHealth(state => state.doses)
  return useMemo(() => openSlots(profile, doses, now).length, [profile, doses, now])
}
