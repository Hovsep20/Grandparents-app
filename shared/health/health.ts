/**
 * The older adult's own health notebook: illnesses, allergies, medicines with times and pills left,
 * a daily diary (feeling, blood pressure, sugar, symptoms), and suggestions that connect all of it.
 * Stored only on the device. Suggestions never change a dose; they point to the doctor, pharmacist or 103.
 */
import { reminderStatus } from '../care/reminders'
import {
  medicineById, medicinesInText, ownInteractions, redFlagIn, symptomGuides, allergies as allergyList,
  type AllergyId, type ConditionId, type HealthContext, type Language, type Text,
} from './medicines'

const t = (hy: string, ru: string): Text => ({ hy, ru })

export type Slot = 'morning' | 'afternoon' | 'evening'
export const slots: Slot[] = ['morning', 'afternoon', 'evening']
export const slotTimes: Record<Slot, string> = { morning: '09:00', afternoon: '14:00', evening: '20:00' }
export const slotNames: Record<Slot, Text> = { morning: t('Առավոտյան', 'Утром'), afternoon: t('Ցերեկը', 'Днём'), evening: t('Երեկոյան', 'Вечером') }

export type MyMedicine = { id: string; medicineId?: string; name: string; dose: string; slots: Slot[]; pillsLeft: number }
export type Profile = {
  conditions: ConditionId[]
  otherConditions: string
  allergies: AllergyId[]
  otherAllergies: string
  medicines: MyMedicine[]
  doctor: { name: string; phone: string }
  /** The person's own words about problems and how they feel in general. */
  problems: string
}

export type Feeling = 'good' | 'ok' | 'bad'
export type DiarySymptom = 'headache' | 'dizziness' | 'pain' | 'cough' | 'bad-sleep' | 'weakness' | 'chest-pain' | 'breathless'
export const diarySymptoms: { id: DiarySymptom; name: Text; urgent?: true }[] = [
  { id: 'headache', name: t('Գլխացավ', 'Головная боль') },
  { id: 'dizziness', name: t('Գլխապտույտ', 'Головокружение') },
  { id: 'pain', name: t('Հոդերի/մեջքի ցավ', 'Боль в суставах/спине') },
  { id: 'cough', name: t('Հազ, մրսածություն', 'Кашель, простуда') },
  { id: 'bad-sleep', name: t('Վատ քուն', 'Плохой сон') },
  { id: 'weakness', name: t('Թուլություն', 'Слабость') },
  { id: 'chest-pain', name: t('Կրծքի ցավ', 'Боль в груди'), urgent: true },
  { id: 'breathless', name: t('Շնչահեղձություն', 'Одышка'), urgent: true },
]
/** Words the medicine advisor understands for each diary symptom. */
const symptomQuestion: Partial<Record<DiarySymptom, Text>> = {
  headache: t('գլխացավ', 'болит голова'), dizziness: t('գլխապտույտ', 'головокружение'), pain: t('հոդերի ցավ', 'боль в суставах'),
  cough: t('հազ', 'кашель'), 'bad-sleep': t('անքնություն', 'бессонница'),
}

export type DiaryEntry = { day: string; feeling?: Feeling; sys?: number; dia?: number; pulse?: number; sugar?: number; symptoms: DiarySymptom[]; note: string; updatedAt: string }
/** Key `${day}|${slot}`. "missed" is recorded automatically; "skipped" means the person saw it and chose not to take it late. */
export type DoseLog = Record<string, 'taken' | 'missed' | 'skipped'>

export const healthStorageKey = 'tatik-health-v1'

const dayMs = 86_400_000
export const shiftDay = (day: string, days: number) => new Date(new Date(`${day}T12:00:00Z`).getTime() + days * dayMs).toISOString().slice(0, 10)

export function demoProfile(): Profile {
  return {
    conditions: ['hypertension', 'diabetes', 'joints'],
    otherConditions: '',
    allergies: ['penicillin'],
    otherAllergies: '',
    medicines: [
      { id: 'amlodipine', medicineId: 'amlodipine', name: 'Ամլոդիպին', dose: '5 մգ, 1 հաբ', slots: ['morning'], pillsLeft: 24 },
      { id: 'metformin', medicineId: 'metformin', name: 'Մետֆորմին', dose: '850 մգ, 1 հաբ', slots: ['morning', 'evening'], pillsLeft: 4 },
      { id: 'aspirin-cardio', medicineId: 'aspirin-cardio', name: 'Ասպիրին կարդիո', dose: '100 մգ, 1 հաբ', slots: ['evening'], pillsLeft: 20 },
      { id: 'atorvastatin', medicineId: 'atorvastatin', name: 'Ատորվաստատին', dose: '20 մգ, 1 հաբ', slots: ['evening'], pillsLeft: 27 },
    ],
    doctor: { name: 'Դ-ր Ս. Հակոբյան (թերապևտ)', phone: '+374 00 000 000' },
    problems: 'Ծնկներս ցավում են, մանավանդ առավոտյան։ Երբեմն գլուխս պտտվում է։',
  }
}

/** Four earlier days so the trend and suggestions have something to show in every presentation. */
export function demoDiary(today: string): DiaryEntry[] {
  const at = (days: number) => `${shiftDay(today, -days)}T19:00:00.000Z`
  return [
    { day: shiftDay(today, -1), feeling: 'ok', sys: 150, dia: 95, pulse: 78, sugar: 8.4, symptoms: ['dizziness'], note: '', updatedAt: at(1) },
    { day: shiftDay(today, -2), feeling: 'good', sys: 138, dia: 86, pulse: 72, sugar: 7.2, symptoms: [], note: '', updatedAt: at(2) },
    { day: shiftDay(today, -3), feeling: 'ok', sys: 152, dia: 94, pulse: 80, sugar: 8.1, symptoms: ['pain', 'headache'], note: '', updatedAt: at(3) },
    { day: shiftDay(today, -4), feeling: 'ok', sys: 148, dia: 92, pulse: 76, sugar: 7.8, symptoms: ['pain'], note: '', updatedAt: at(4) },
  ]
}

export const displayName = (medicine: MyMedicine, language: Language) => medicine.medicineId ? medicineById(medicine.medicineId)?.name[language] ?? medicine.name : medicine.name

export function healthContext(profile: Profile): HealthContext {
  return { conditions: profile.conditions, allergies: profile.allergies, medicineIds: profile.medicines.map(item => item.medicineId).filter((id): id is string => Boolean(id)) }
}

/** Days the pills will last, assuming one pill at each chosen time. */
export function daysLeft(medicine: MyMedicine) {
  return medicine.slots.length ? Math.floor(medicine.pillsLeft / medicine.slots.length) : Infinity
}

export const medicinesAt = (profile: Profile, slot: Slot) => profile.medicines.filter(item => item.slots.includes(slot))

export function slotStatus(slot: Slot, doses: DoseLog, day: string, minutes: number) {
  const logged = doses[`${day}|${slot}`]
  if (logged === 'taken') return 'taken' as const
  if (logged === 'skipped') return 'skipped' as const
  return reminderStatus(slotTimes[slot], null, logged === 'missed' ? day : null, day, minutes)
}

export type BpLevel = 'crisis' | 'high' | 'normal' | 'low'
export function bpLevel(sys: number, dia: number): BpLevel {
  if (sys >= 180 || dia >= 110) return 'crisis'
  if (sys >= 140 || dia >= 90) return 'high'
  if (sys < 90 || dia < 55) return 'low'
  return 'normal'
}

export function bpAdvice(sys: number, dia: number, language: Language) {
  const value = `${sys}/${dia}`
  const level = bpLevel(sys, dia)
  const text = {
    crisis: t(`Ճնշումը շատ բարձր է՝ ${value}։ Նստեք 5 րոպե և նորից չափեք։ Եթե նույնն է, կամ գլխացավ, կրծքի ցավ ունեք՝ զանգեք 103։`,
      `Давление очень высокое: ${value}. Посидите 5 минут и измерьте снова. Если так же или есть головная боль, боль в груди — звоните 103.`),
    high: t(`Ճնշումը բարձր է՝ ${value}։ Հանգստացեք։ Եթե մի քանի օր այդպես է՝ զանգեք բժշկին։ Դեղի չափը ինքնուրույն մի փոխեք։`,
      `Давление повышено: ${value}. Отдохните. Если так несколько дней — позвоните врачу. Дозу сами не меняйте.`),
    low: t(`Ճնշումը ցածր է՝ ${value}։ Նստեք կամ պառկեք, խմեք ջուր։ Եթե գլուխը պտտվում է՝ զանգեք բժշկին։`,
      `Давление низкое: ${value}. Сядьте или лягте, выпейте воды. Если кружится голова — позвоните врачу.`),
    normal: t(`Ճնշումը նորմալ է՝ ${value}։ Ապրեք։`, `Давление в норме: ${value}. Молодцы.`),
  }[level]
  return { level, text: text[language] }
}

const number = (value: string) => value.trim() ? Number(value.replace(',', '.')) : undefined

/** Checks numbers typed in the diary ("6,5" is accepted). Returns an error or the values to save; empty fields stay undefined. */
export function readMeasures(input: { sys: string; dia: string; pulse: string; sugar: string }) {
  const sys = number(input.sys), dia = number(input.dia), pulse = number(input.pulse), sugar = number(input.sugar)
  const bad = [sys, dia, pulse, sugar].some(value => value !== undefined && !Number.isFinite(value))
  if (bad || (sys === undefined) !== (dia === undefined)) return { error: 'badNumbers' as const }
  if (sys !== undefined && dia !== undefined && (sys <= dia || sys < 60 || sys > 260 || dia < 30 || dia > 160)) return { error: 'badNumbers' as const }
  if (pulse !== undefined && (pulse < 30 || pulse > 220)) return { error: 'badNumbers' as const }
  if (sugar !== undefined && (sugar < 1.5 || sugar > 35)) return { error: 'badNumbers' as const }
  return { sys, dia, pulse, sugar }
}

export type SugarLevel = 'low' | 'high' | 'normal'
export const sugarLevel = (value: number): SugarLevel => value < 4 ? 'low' : value >= 13 ? 'high' : 'normal'
export function sugarAdvice(value: number, language: Language) {
  const shown = String(value).replace('.', language === 'hy' ? '.' : ',')
  const level = sugarLevel(value)
  const text = {
    low: t(`Շաքարը ցածր է՝ ${shown}։ Անմիջապես խմեք քաղցր հյութ կամ կերեք 3–4 կտոր շաքար և 15 րոպեից նորից չափեք։ Ասեք ընտանիքին։`,
      `Сахар низкий: ${shown}. Сразу выпейте сладкий сок или съешьте 3–4 кусочка сахара и через 15 минут измерьте снова. Скажите семье.`),
    high: t(`Շաքարը բարձր է՝ ${shown}։ Խմեք ջուր և զանգեք բժշկին, եթե մնում է բարձր։`, `Сахар высокий: ${shown}. Пейте воду и позвоните врачу, если он не снижается.`),
    normal: t(`Շաքարը՝ ${shown}։ Գրանցված է։`, `Сахар: ${shown}. Записано.`),
  }[level]
  return { level, text: text[language] }
}

export type SuggestionAction =
  | { kind: 'help' } | { kind: 'doctor' } | { kind: 'family' } | { kind: 'diary' } | { kind: 'profile' }
  | { kind: 'find'; medicineId: string } | { kind: 'ask'; question: string }
export type Suggestion = { id: string; level: 'urgent' | 'attention' | 'tip' | 'good'; text: Text; action?: SuggestionAction }

const order: Record<Suggestion['level'], number> = { urgent: 0, attention: 1, tip: 2, good: 3 }

/** Everything the app notices from the profile, diary, doses and pills, most urgent first. */
export function suggestions(input: { profile: Profile; diary: DiaryEntry[]; doses: DoseLog; today: string; minutes: number }): Suggestion[] {
  const { profile, diary, doses, today, minutes } = input
  const list: Suggestion[] = []
  const entry = diary.find(item => item.day === today)
  const recent = diary.filter(item => item.day >= shiftDay(today, -1)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

  if (entry?.symptoms.some(id => id === 'chest-pain' || id === 'breathless')) {
    list.push({ id: 'red-flag', level: 'urgent', action: { kind: 'help' },
      text: t('Դուք նշել եք կրծքի ցավ կամ շնչահեղձություն։ Սա կարող է վտանգավոր լինել․ անմիջապես զանգեք 103։', 'Вы отметили боль в груди или одышку. Это может быть опасно — сразу звоните 103.') })
  }
  const lastBp = recent.find(item => item.sys && item.dia)
  if (lastBp && bpLevel(lastBp.sys!, lastBp.dia!) === 'crisis') {
    list.push({ id: 'bp-crisis', level: 'urgent', action: { kind: 'help' }, text: t(bpAdvice(lastBp.sys!, lastBp.dia!, 'hy').text, bpAdvice(lastBp.sys!, lastBp.dia!, 'ru').text) })
  }
  const lastSugar = recent.find(item => item.sugar !== undefined)
  if (lastSugar && sugarLevel(lastSugar.sugar!) === 'low') {
    list.push({ id: 'sugar-low', level: 'urgent', action: { kind: 'family' }, text: t(sugarAdvice(lastSugar.sugar!, 'hy').text, sugarAdvice(lastSugar.sugar!, 'ru').text) })
  } else if (lastSugar && sugarLevel(lastSugar.sugar!) === 'high') {
    list.push({ id: 'sugar-high', level: 'attention', action: { kind: 'doctor' }, text: t(sugarAdvice(lastSugar.sugar!, 'hy').text, sugarAdvice(lastSugar.sugar!, 'ru').text) })
  }

  const measured = [...diary].sort((a, b) => b.day.localeCompare(a.day)).filter(item => item.sys && item.dia).slice(0, 5)
  const highDays = measured.filter(item => bpLevel(item.sys!, item.dia!) !== 'normal' && bpLevel(item.sys!, item.dia!) !== 'low').length
  if (highDays >= 3 && !list.some(item => item.id === 'bp-crisis')) {
    list.push({ id: 'bp-trend', level: 'attention', action: { kind: 'doctor' },
      text: t(`Վերջին ${measured.length} չափումից ${highDays}-ում ճնշումը բարձր է եղել։ Զանգեք բժշկին․ գուցե պետք է փոխել բուժումը։ Դեղի չափը ինքնուրույն մի փոխեք։`,
        `В ${highDays} из последних ${measured.length} измерений давление было высоким. Позвоните врачу — возможно, нужно изменить лечение. Дозу сами не меняйте.`) })
  }
  if (lastBp && bpLevel(lastBp.sys!, lastBp.dia!) === 'low') {
    list.push({ id: 'bp-low', level: 'attention', action: { kind: 'doctor' }, text: t(bpAdvice(lastBp.sys!, lastBp.dia!, 'hy').text, bpAdvice(lastBp.sys!, lastBp.dia!, 'ru').text) })
  }

  const missed = slots.filter(slot => medicinesAt(profile, slot).length && slotStatus(slot, doses, today, minutes) === 'missed')
  if (missed.length) {
    list.push({ id: 'missed', level: 'attention',
      text: t(`Բաց եք թողել ${missed.map(slot => slotNames[slot].hy.toLowerCase()).join(' և ')} դեղերը։ Կրկնակի չափ մի խմեք։ Եթե չգիտեք՝ ինչ անել, հարցրեք բժշկին կամ դեղագործին։`,
        `Вы пропустили лекарства (${missed.map(slot => slotNames[slot].ru.toLowerCase()).join(' и ')}). Не пейте двойную дозу. Если не знаете, что делать, спросите врача или фармацевта.`) })
  }

  for (const medicine of profile.medicines) {
    const left = daysLeft(medicine)
    if (left > 5 || !medicine.medicineId) continue
    const name = (language: Language) => displayName(medicine, language)
    list.push({ id: `low-${medicine.id}`, level: 'attention', action: { kind: 'find', medicineId: medicine.medicineId },
      text: t(`${name('hy')}՝ մնացել է ${medicine.pillsLeft} հաբ (${left} օրվա)։ Գնեք մոտակա դեղատնից։`,
        `«${name('ru')}»: осталось ${medicine.pillsLeft} табл. (на ${left} дн.). Купите в ближайшей аптеке.`) })
  }

  for (const pair of ownInteractions(healthContext(profile))) {
    list.push({ id: `pair-${pair.a.id}-${pair.b.id}`, level: 'attention', action: { kind: 'ask', question: `${pair.a.name.hy} ${pair.b.name.hy} միասին` },
      text: t(`${pair.a.name.hy} և ${pair.b.name.hy}․ ${pair.warning.text.hy} Հարցրեք բժշկին։`, `${pair.a.name.ru} и ${pair.b.name.ru}: ${pair.warning.text.ru} Спросите врача.`) })
  }
  for (const allergyId of profile.allergies) {
    const allergy = allergyList.find(item => item.id === allergyId)
    const clash = profile.medicines.find(item => item.medicineId && medicineById(item.medicineId)?.groups.some(group => allergy?.groups.includes(group)))
    if (allergy && clash) {
      list.push({ id: `allergy-${clash.id}`, level: 'urgent', action: { kind: 'doctor' },
        text: t(`Ձեր ցուցակում ${displayName(clash, 'hy')} կա, բայց ալերգիա ունեք՝ ${allergy.name.hy}։ Անմիջապես հարցրեք բժշկին։`,
          `В вашем списке есть «${displayName(clash, 'ru')}», а у вас аллергия: ${allergy.name.ru}. Срочно спросите врача.`) })
    }
  }

  if (!entry) {
    list.push({ id: 'diary', level: 'tip', action: { kind: 'diary' }, text: t('Գրեք՝ ինչպես եք այսօր, և չափեք ճնշումը։', 'Запишите, как вы сегодня, и измерьте давление.') })
  } else {
    if (entry.feeling === 'bad') {
      list.push({ id: 'feeling-bad', level: 'tip', action: { kind: 'family' }, text: t('Այսօր վատ եք զգում։ Զանգե՞լ ընտանիքին։ Եթե վատանում է՝ զանգեք բժշկին։', 'Сегодня вам плохо. Позвонить семье? Если станет хуже — позвоните врачу.') })
    }
    for (const symptom of entry.symptoms) {
      const question = symptomQuestion[symptom]
      if (!question) continue
      const guide = symptomGuides.find(item => item.words.test(question.hy))
      list.push({ id: `symptom-${symptom}`, level: 'tip', action: { kind: 'ask', question: question.hy },
        text: t(`${guide?.name.hy ?? question.hy}․ տեսեք՝ ինչ անել և ինչից զգուշանալ ձեր դեղերի հետ։`, `${guide?.name.ru ?? question.ru}: что делать и чего остерегаться с вашими лекарствами.`) })
    }
  }

  const dueSlots = slots.filter(slot => medicinesAt(profile, slot).length && slotTimes[slot] <= `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`)
  if (dueSlots.length && dueSlots.every(slot => slotStatus(slot, doses, today, minutes) === 'taken')) {
    list.push({ id: 'all-taken', level: 'good', text: t('Այսօրվա դեղերը ժամանակին ընդունված են։ Ապրեք։', 'Сегодняшние лекарства приняты вовремя. Молодцы.') })
  }
  if (entry?.feeling === 'good' && (!lastBp || bpLevel(lastBp.sys!, lastBp.dia!) === 'normal')) {
    list.push({ id: 'walk', level: 'good', text: t('Լավ օր է զբոսանքի համար՝ 20–30 րոպե հանգիստ քայլք։', 'Хороший день для прогулки: 20–30 минут спокойным шагом.') })
  }
  list.push({ id: 'water', level: 'good', text: t('Օրվա ընթացքում խմեք 6–8 բաժակ ջուր, եթե բժիշկը այլ բան չի ասել։', 'Выпивайте 6–8 стаканов воды в день, если врач не сказал иначе.') })

  return list.sort((a, b) => order[a.level] - order[b.level])
}

export type HealthCommand =
  | { kind: 'bp'; sys: number; dia: number } | { kind: 'sugar'; value: number } | { kind: 'taken' }
  | { kind: 'find'; medicineId: string } | { kind: 'ask'; question: string }

/** "Ճնշումս 150 90 է", "сахар 7,5", "Ընդունեցի դեղերս", "Որտեղ գտնեմ մետֆորմին", "Կարո՞ղ եմ իբուպրոֆեն խմել". */
export function parseHealthCommand(phrase: string): HealthCommand | undefined {
  const text = phrase.toLowerCase()
  const numbers = [...text.matchAll(/\d+(?:[.,]\d+)?/g)].map(match => Number(match[0].replace(',', '.')))
  if (/ճնշ|давлен/iu.test(text) && numbers.length >= 2) {
    const [sys, dia] = numbers as [number, number]
    if (sys >= 60 && sys <= 260 && dia >= 30 && dia <= 160 && sys > dia) return { kind: 'bp', sys, dia }
  }
  if (/շաքար|сахар/iu.test(text) && numbers.length >= 1 && numbers[0]! >= 1.5 && numbers[0]! <= 35) return { kind: 'sugar', value: numbers[0]! }
  if (/ընդունեցի|խմեցի|принял|приняла|выпил|выпила/iu.test(text) && /դեղ|հաբ|лекарств|таблет/iu.test(text)) return { kind: 'taken' }
  const named = medicinesInText(phrase)
  if (named.length && /գտ(իր|նեմ)|որտեղ|գնել|գնեմ|դեղատ|найди|найти|где|купить|аптек/iu.test(text)) return { kind: 'find', medicineId: named[0]!.id }
  if (redFlagIn(phrase) || named.length || symptomGuides.some(guide => guide.words.test(phrase)) || /դեղ|лекарств|таблет/iu.test(text)) return { kind: 'ask', question: phrase.trim() }
  return undefined
}
