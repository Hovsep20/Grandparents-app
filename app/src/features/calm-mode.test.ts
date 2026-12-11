import { describe, expect, it } from 'vitest'
import { isCalmTrigger } from './CalmMode'

describe('Calm Mode voice triggers', () => {
  it.each(['Վախենում եմ', 'Վախեցա։', 'Ես անհանգիստ եմ։', 'Խուճապի մեջ եմ'])('recognizes Armenian distress: %s', phrase => {
    expect(isCalmTrigger(phrase, 'hy')).toBe(true)
  })

  it.each(['Мне страшно', 'Я боюсь!', 'Мне тревожно.', 'Я в панике'])('recognizes Russian distress: %s', phrase => {
    expect(isCalmTrigger(phrase, 'ru')).toBe(true)
  })

  it('does not open for unrelated speech or a different language', () => {
    expect(isCalmTrigger('Բարև Տատիկ', 'hy')).toBe(false)
    expect(isCalmTrigger('Мне страшно', 'hy')).toBe(false)
  })
})
