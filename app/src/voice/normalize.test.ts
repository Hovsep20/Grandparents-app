import { expect, test } from 'vitest'
import { isTimeQuestion, normalizeUtterance } from '../../../shared/voice/normalize'

test.each([
  [' ԲԱՐԵՎ, ՛  եւ  հա։ ', 'բարեւ եւ հա'],
  ['zangi aramin', 'զանգի արամին'],
  ['vcharir luysi varcy', 'վճարիր լույսի վարձը'],
  ['Позвони Արամին, свет եւ газ', 'զանգիր արամին լույս եւ գազ'],
  ['հինգ հազար', '5000'],
  ['տասներկու հազար չորս հարյուր', '12400'],
  ['двенадцать тысяч четыреста', '12400'],
  ['քսանհինգ', '25'],
])('normalizes %s', (input, expected) => {
  expect(normalizeUtterance(input)).toBe(expected)
})

test('recognizes the time question across input styles', () => {
  for (const input of ['Ժամը քանի՞սն է', 'Zhamy qanisn e', 'Сколько времени?']) {
    expect(isTimeQuestion(input)).toBe(true)
  }
  expect(isTimeQuestion('Զանգիր Արամին')).toBe(false)
})
