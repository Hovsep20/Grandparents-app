import { describe, expect, it } from 'vitest'
import {
  checkMedicine, interactionsBetween, medicineById, medicines, medicinesInText, offlineAnswer, ownInteractions, redFlagIn, searchMedicines,
  type HealthContext,
} from '../../../shared/health/medicines'
import { cheapest, demoHome, findMedicine, isOpen, pharmacies, reservationCode, stock, walkingMinutes } from '../../../shared/health/pharmacies'
import {
  bpLevel, daysLeft, demoDiary, demoProfile, healthContext, parseHealthCommand, readMeasures, shiftDay, slotStatus, sugarLevel, suggestions,
  type DoseLog, type Profile,
} from '../../../shared/health/health'
import { parsePaymentCommand } from '../../../shared/payments/payments'
import { parseWriteCommand } from '../../../shared/chat/family-tools'
import { demoResetKeys } from '../../../shared/demo/reset'

const med = (id: string) => medicineById(id)!
const demo: HealthContext = healthContext(demoProfile())
const today = '2026-12-12'
const yerevan = (time: string) => new Date(`${today}T${time}:00+04:00`)

describe('medicine catalogue and search', () => {
  it('finds medicines by Armenian, Russian, brand names and with small spelling mistakes', () => {
    expect(searchMedicines('պարացետ')[0]?.id).toBe('paracetamol')
    expect(searchMedicines('нурофен')[0]?.id).toBe('ibuprofen')
    expect(searchMedicines('paracetomol')[0]?.id).toBe('paracetamol')
    expect(searchMedicines('Մետֆորմին')[0]?.id).toBe('metformin')
    expect(searchMedicines('x')).toEqual([])
  })

  it('notices medicines named inside a sentence', () => {
    expect(medicinesInText('Կարո՞ղ եմ իբուպրոֆեն խմել ասպիրինի հետ').map(item => item.id)).toEqual(expect.arrayContaining(['ibuprofen', 'aspirin-cardio']))
    expect(medicinesInText('Как дела у внуков?')).toEqual([])
  })

  it('gives every medicine both languages, a use and a demo price', () => {
    for (const item of medicines) {
      expect(item.name.hy && item.name.ru && item.use.hy && item.use.ru).toBeTruthy()
      expect(item.priceAmd).toBeGreaterThan(0)
    }
  })
})

describe('personal safety checks', () => {
  it('warns about ibuprofen for a person on aspirin with high blood pressure', () => {
    const warnings = checkMedicine(med('ibuprofen'), demo).map(item => item.text.hy).join(' ')
    expect(warnings).toContain('Ասպիրին')
    expect(warnings).toContain('ճնշ')
  })

  it('marks the most dangerous combinations as high', () => {
    expect(interactionsBetween(med('warfarin'), med('ibuprofen'))[0]?.level).toBe('high')
    expect(interactionsBetween(med('paracetamol'), med('theraflu'))[0]?.level).toBe('high')
    expect(interactionsBetween(med('amlodipine'), med('atorvastatin'))).toEqual([])
  })

  it('checks allergies, including related medicines', () => {
    const allergic: HealthContext = { conditions: [], allergies: ['nsaid'], medicineIds: [] }
    expect(checkMedicine(med('diclofenac'), allergic)[0]?.level).toBe('high')
    expect(checkMedicine(med('paracetamol'), allergic)).toEqual([])
  })

  it('finds no risky pair among the demo medicines that the doctor prescribed together', () => {
    expect(ownInteractions(demo)).toEqual([])
  })
})

describe('built-in advisor', () => {
  it('puts emergencies first and never suggests a medicine for chest pain', () => {
    expect(redFlagIn('Կրծքիս ցավ ունեմ')).toBeTruthy()
    expect(redFlagIn('Болит в груди')).toBeTruthy()
    const answer = offlineAnswer('Սիրտս ցավում է', demo, 'hy')
    expect(answer.cards[0]?.tone).toBe('urgent')
    expect(answer.spoken).toContain('103')
  })

  it('answers about a medicine with personal warnings in amber', () => {
    const answer = offlineAnswer('Можно ли мне ибупрофен?', demo, 'ru')
    expect(answer.cards[0]?.title).toBe('Ибупрофен')
    expect(answer.cards[0]?.tone).toBe('warn')
  })

  it('lists the person\'s own medicines on request', () => {
    const titles = offlineAnswer('Իմ դեղերը', demo, 'hy').cards.map(card => card.title)
    expect(titles).toEqual(expect.arrayContaining(['Ամլոդիպին', 'Մետֆորմին']))
  })

  it('says plainly when it does not know, and points to a pharmacist', () => {
    const answer = offlineAnswer('Ի՞նչ եղանակ է', demo, 'hy')
    expect(answer.understood).toBe(false)
    expect(answer.spoken).toContain('դեղագործ')
  })
})

describe('pharmacy search (simulated)', () => {
  it('stocks every medicine in at least two pharmacies, with a fixed demo price', () => {
    for (const item of medicines) expect(pharmacies.filter(place => stock(place, item.id)!.inStock).length).toBeGreaterThanOrEqual(2)
    expect(stock(pharmacies[0]!, 'paracetamol')).toEqual(stock(pharmacies[0]!, 'paracetamol'))
  })

  it('shows pharmacies that have the medicine and are open first, then the nearest', () => {
    const results = findMedicine('metformin', demoHome, yerevan('12:00'))
    expect(results[0]?.inStock && results[0]?.open).toBe(true)
    expect(results.find(item => item.pharmacy.id === 'arogj-or')?.inStock).toBe(false)
    const open = results.filter(item => item.inStock && item.open)
    expect(open.map(item => item.km)).toEqual([...open.map(item => item.km)].sort((a, b) => a - b))
  })

  it('knows opening hours in Yerevan time, including 24-hour pharmacies', () => {
    const daytime = pharmacies.find(item => item.id === 'arogj-or')!
    const allDay = pharmacies.find(item => item.id === 'arev')!
    expect(isOpen(daytime, yerevan('12:00'))).toBe(true)
    expect(isOpen(daytime, yerevan('03:00'))).toBe(false)
    expect(isOpen(allDay, yerevan('03:00'))).toBe(true)
  })

  it('finds the cheapest, walking time and a pickup code', () => {
    const results = findMedicine('paracetamol', demoHome, yerevan('12:00'))
    const best = cheapest(results)!
    expect(results.filter(item => item.inStock).every(item => item.priceAmd >= best.priceAmd)).toBe(true)
    expect(walkingMinutes(1)).toBe(22)
    expect(reservationCode('arev', 'paracetamol', yerevan('12:00'))).toMatch(/^R-\d{4}$/)
  })
})

describe('health notebook and connected suggestions', () => {
  const base = { profile: demoProfile(), diary: demoDiary(today), doses: {} as DoseLog, today }

  it('connects the diary, pills and doses into suggestions, most urgent first', () => {
    const ids = suggestions({ ...base, minutes: 10 * 60 + 30 }).map(item => item.id)
    expect(ids).toEqual(expect.arrayContaining(['bp-trend', 'missed', 'low-metformin', 'diary', 'water']))
    expect(ids.indexOf('bp-trend')).toBeLessThan(ids.indexOf('diary'))
    const low = suggestions({ ...base, minutes: 600 }).find(item => item.id === 'low-metformin')
    expect(low?.action).toEqual({ kind: 'find', medicineId: 'metformin' })
  })

  it('turns a dangerous reading or symptom into an urgent "call 103" suggestion', () => {
    const diary = [{ day: today, sys: 190, dia: 115, symptoms: [], note: '', updatedAt: `${today}T08:00:00Z` }, ...base.diary]
    const first = suggestions({ ...base, diary, minutes: 600 })[0]!
    expect(first).toMatchObject({ id: 'bp-crisis', level: 'urgent', action: { kind: 'help' } })
    const chest = [{ day: today, symptoms: ['chest-pain' as const], note: '', updatedAt: `${today}T08:00:00Z` }, ...base.diary]
    expect(suggestions({ ...base, diary: chest, minutes: 600 })[0]?.id).toBe('red-flag')
  })

  it('warns when a listed medicine clashes with an allergy', () => {
    const profile: Profile = { ...base.profile, allergies: ['nsaid'] }
    expect(suggestions({ ...base, profile, minutes: 600 }).some(item => item.id === 'allergy-aspirin-cardio' && item.level === 'urgent')).toBe(true)
  })

  it('praises when today\'s medicines are taken', () => {
    const doses: DoseLog = { [`${today}|morning`]: 'taken' }
    const ids = suggestions({ ...base, doses, minutes: 600 }).map(item => item.id)
    expect(ids).toContain('all-taken')
    expect(ids).not.toContain('missed')
  })

  it('tracks dose status, including a dose the person chose to skip', () => {
    expect(slotStatus('morning', {}, today, 8 * 60)).toBe('upcoming')
    expect(slotStatus('morning', {}, today, 9 * 60 + 5)).toBe('due')
    expect(slotStatus('morning', {}, today, 10 * 60)).toBe('missed')
    expect(slotStatus('morning', { [`${today}|morning`]: 'skipped' }, today, 10 * 60)).toBe('skipped')
    expect(daysLeft({ id: 'x', name: 'x', dose: '', slots: ['morning', 'evening'], pillsLeft: 9 })).toBe(4)
  })

  it('reads blood pressure and sugar levels', () => {
    expect(bpLevel(185, 100)).toBe('crisis')
    expect(bpLevel(145, 85)).toBe('high')
    expect(bpLevel(120, 80)).toBe('normal')
    expect(bpLevel(85, 50)).toBe('low')
    expect(sugarLevel(3.2)).toBe('low')
    expect(sugarLevel(14)).toBe('high')
    expect(shiftDay('2026-12-01', -1)).toBe('2026-11-30')
  })

  it('checks numbers typed in the diary', () => {
    expect(readMeasures({ sys: '150', dia: '90', pulse: '', sugar: '6,5' })).toEqual({ sys: 150, dia: 90, pulse: undefined, sugar: 6.5 })
    expect(readMeasures({ sys: '90', dia: '150', pulse: '', sugar: '' })).toHaveProperty('error')
    expect(readMeasures({ sys: '150', dia: '', pulse: '', sugar: '' })).toHaveProperty('error')
    expect(readMeasures({ sys: '', dia: '', pulse: '', sugar: '80' })).toHaveProperty('error')
  })
})

describe('health voice commands', () => {
  it('understands readings, "I took my medicine", where to buy, and questions', () => {
    expect(parseHealthCommand('Ճնշումս 150 90 է')).toEqual({ kind: 'bp', sys: 150, dia: 90 })
    expect(parseHealthCommand('давление 140 на 85')).toEqual({ kind: 'bp', sys: 140, dia: 85 })
    expect(parseHealthCommand('Շաքարս 7,5 է')).toEqual({ kind: 'sugar', value: 7.5 })
    expect(parseHealthCommand('Ընդունեցի դեղերս')).toEqual({ kind: 'taken' })
    expect(parseHealthCommand('Я выпила таблетки')).toEqual({ kind: 'taken' })
    expect(parseHealthCommand('Որտեղ գտնեմ մետֆորմին')).toEqual({ kind: 'find', medicineId: 'metformin' })
    expect(parseHealthCommand('Где купить нурофен')).toEqual({ kind: 'find', medicineId: 'ibuprofen' })
    expect(parseHealthCommand('Գլուխս ցավում է')).toEqual({ kind: 'ask', question: 'Գլուխս ցավում է' })
  })

  it('leaves time, payment and family-message phrases to their own commands', () => {
    expect(parseHealthCommand('Ժամը քանիսն է')).toBeUndefined()
    expect(parseHealthCommand('Զանգիր Արամին')).toBeUndefined()
    expect(parsePaymentCommand('Ճնշումս 150 90 է')).toBeFalsy()
    expect(parseWriteCommand('Ճնշումս 150 90 է')).toBeFalsy()
  })

  it('clears the health notebook on demo reset', () => {
    expect(demoResetKeys(new Date('2026-12-11T08:00:00Z'))).toContain('tatik-health-v1')
  })
})
