import { expect, test } from 'vitest'
import { design, tiles } from '../../shared/design-tokens'
import { hy } from '../../shared/strings/hy'
import { ru } from '../../shared/strings/ru'

test('home keeps six translated tiles in fixed order', () => {
  expect(tiles).toEqual(['family','bills','paper','medicine','services','help'])
  expect(tiles).toHaveLength(design.maxChoices)
  for (const key of tiles) {
    expect(hy[key].trim()).not.toBe('')
    expect(ru[key].trim()).not.toBe('')
  }
})
