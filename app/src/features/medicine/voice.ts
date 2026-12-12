import { yerevanClock } from '../../../../shared/care/reminders'
import {
  bpAdvice, healthContext, medicinesAt, slotNames, slotStatus, slotTimes, slots, sugarAdvice, displayName, type HealthCommand,
} from '../../../../shared/health/health'
import { offlineAnswer, type Language } from '../../../../shared/health/medicines'
import type { Advice } from './MedicineDiary'
import { findSentence } from './MedicineFind'
import { shortSpoken } from './MedicineAsk'
import { medicineRoutes } from './common'
import { openSlots, useHealth } from './store'

export type HealthReply = { text: string; to: string; state?: unknown }

/** Carries out a spoken health command and says what was done. Nothing here changes a dose. */
export function healthVoice(command: HealthCommand, language: Language, at = new Date()): HealthReply {
  const store = useHealth.getState()
  const { day, minutes } = yerevanClock(at)
  const hy = language === 'hy'

  if (command.kind === 'bp') {
    store.saveEntry(day, { sys: command.sys, dia: command.dia })
    const result = bpAdvice(command.sys, command.dia, language)
    const advice: Advice = { text: result.text, tone: result.level === 'crisis' ? 'urgent' : result.level === 'normal' ? 'good' : 'warn' }
    return { text: (hy ? 'Գրանցեցի օրագրում։ ' : 'Записала в дневник. ') + result.text, to: medicineRoutes.diary, state: { voiceAdvice: advice } }
  }
  if (command.kind === 'sugar') {
    store.saveEntry(day, { sugar: command.value })
    const result = sugarAdvice(command.value, language)
    const advice: Advice = { text: result.text, tone: result.level === 'low' ? 'urgent' : result.level === 'high' ? 'warn' : 'good' }
    return { text: (hy ? 'Գրանցեցի օրագրում։ ' : 'Записала в дневник. ') + result.text, to: medicineRoutes.diary, state: { voiceAdvice: advice } }
  }
  if (command.kind === 'taken') {
    const open = openSlots(store.profile, store.doses, at)
    const slot = open[open.length - 1]
    if (slot) {
      const names = medicinesAt(store.profile, slot).map(item => displayName(item, language)).join(', ')
      store.markTaken(day, slot)
      return { text: hy ? `Նշեցի․ ${slotNames[slot].hy.toLowerCase()} դեղերը ընդունված են՝ ${names}։` : `Отметила: ${slotNames[slot].ru.toLowerCase()} приняты — ${names}.`, to: medicineRoutes.today }
    }
    const next = slots.find(item => medicinesAt(store.profile, item).length && slotStatus(item, store.doses, day, minutes) === 'upcoming')
    if (next) return { text: hy ? `Հիմա դեղ խմելու ժամ չէ։ Հաջորդը՝ ${slotNames[next].hy.toLowerCase()}, ${slotTimes[next]}։` : `Сейчас не время для лекарств. Следующие — ${slotNames[next].ru.toLowerCase()}, в ${slotTimes[next]}.`, to: medicineRoutes.today }
    return { text: hy ? 'Այսօրվա դեղերը արդեն նշված են։' : 'Сегодняшние лекарства уже отмечены.', to: medicineRoutes.today }
  }
  if (command.kind === 'find') {
    return { text: findSentence(command.medicineId, language, at), to: medicineRoutes.find, state: { medicineId: command.medicineId } }
  }
  const answer = offlineAnswer(command.question, healthContext(store.profile), language)
  return { text: shortSpoken(answer.spoken, language), to: medicineRoutes.ask, state: { question: command.question } }
}
